/**
 * A function that very securely transfers files from one place to another.
 * It uses checksums to ensure the file transferred successfully,
 * and compares local files with destination ones before trashing.
 * It is designed to be idempotent and interruptible.
 * It is intended to be generic but will start as locked on Google Drive.
 *
 * Options:
 * - deleteLocalFiles (default true): when false, local files are kept and
 *   confirmed uploads are recorded in .folderSyncLog so they are skipped
 *   on subsequent runs.
 */

const crypto = require('crypto');
const fs = require('fs');
const fsPromises = fs.promises;
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

const {
  ArgsWarden,
  askQuestion,
  logDeep,
  Processor,
  valueProvided,
} = require('../utils');
const { credsValidator } = require('../validators');
const { googledriveFilesGet } = require('../google/googledriveFilesGet');
const { googledriveFileDelete } = require('../google/googledriveFileDelete');
const { googledriveFileUpload } = require('../google/googledriveFileUpload');

// When validating destinationPayload, be strict about which keys are being provided - no ambivalence
const destinationPayloadValidator = (destinationPayload) => {
  if (!destinationPayload) {
    return false;
  }

  const {
    googledriveCredsPayload,
    googledriveFolderId,
    destinationFolderPath,
  } = destinationPayload;

  const keysLength = Object.keys(destinationPayload).length;

  if (
    credsValidator(googledriveCredsPayload) 
    && valueProvided(googledriveFolderId)
    && keysLength === 2
  ) {
    return true;
  }

  if (
    valueProvided(destinationFolderPath)
    && keysLength === 1
  ) {
    return true;
  }

  return false;
};

const argsWarden = new ArgsWarden([
  ['folderPath'],
  ['destinationPayload', destinationPayloadValidator],
]);

const fileMd5 = (filePath) => {
  console.log(`making checksum of ${ filePath }`);
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('md5');
    const stream = fs.createReadStream(filePath);

    stream.on('data', (chunk) => {
      hash.update(chunk);
    });
    stream.on('end', () => {
      resolve(hash.digest('hex'));
    });
    stream.on('error', reject);
  });
};

const FOLDER_SYNC_LOG_NAME = '.folderSyncLog';

const trashLocalFile = async (filePath) => {
  await execFileAsync('osascript', [
    '-e', 'on run argv',
    '-e', 'set theFile to POSIX file (item 1 of argv)',
    '-e', 'tell application "Finder" to delete theFile',
    '-e', 'end run',
    filePath,
  ]);
  console.log('trashed local file', filePath);
};

const folderSyncLogPath = (folderPath) => `${ folderPath }/${ FOLDER_SYNC_LOG_NAME }`;

const readFolderSyncLog = async (folderPath) => {
  try {
    const content = await fsPromises.readFile(folderSyncLogPath(folderPath), 'utf8');
    return new Set(
      content
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    );
  } catch (error) {
    if (error.code === 'ENOENT') {
      return new Set();
    }
    throw error;
  }
};

const createFolderSyncLogAppender = (folderPath) => {
  let appendLock = Promise.resolve();

  return (fileName) => {
    const doAppend = async () => {
      await fsPromises.appendFile(
        folderSyncLogPath(folderPath),
        `${ fileName }\n`,
      );
      console.log('logged confirmed upload', fileName);
    };
    appendLock = appendLock.then(doAppend, doAppend);
    return appendLock;
  };
};

const compareChecksums = async (filePath, remoteMd5) => {
  const localMd5 = await fileMd5(filePath);
  const checksumsMatch = Boolean(
    localMd5
    && remoteMd5
    && localMd5 === remoteMd5,
  );
  logDeep({ localMd5, remoteMd5, checksumsMatch });
  return {
    localMd5,
    remoteMd5,
    checksumsMatch,
  };
};

const folderSync = async (
  folderPath,
  destinationPayload,
  options = {},
) => {

  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    folderPath,
    destinationPayload,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  const {
    deleteLocalFiles = true,
  } = options;

  const {
    googledriveCredsPayload,
    googledriveFolderId,
    destinationFolderPath,
  } = destinationPayload;

  if (destinationFolderPath) {
    return {
      ok: false,
      error: {
        code: 'NOT_IMPLEMENTED',
        message: 'Local destinationFolderPath sync is not implemented yet',
      },
    };
  }

  /**
   * 1. For each file in the local folder,
   * Check if a file with the same name exists in the destination.
   * 3. If it does, compare the checksums.
   *   a. If the checksums are the same, settle local (trash, or log if deleteLocalFiles is false).
   *   b. If the checksums are different, delete destination file.
   * 4. If the file does not exist in the destination, or the checksums were different, upload it.
   * 5. Once the file is uploaded, compare the checksums. If they match, settle the local file.
   */

  const googledriveFilesGetResponse = await googledriveFilesGet(
    googledriveCredsPayload,
    { folderId: googledriveFolderId },
  );
  if (!googledriveFilesGetResponse.ok) {
    return googledriveFilesGetResponse;
  }

  const googledriveFilesByName = {};
  for (const googledriveFile of googledriveFilesGetResponse.data) {
    if (googledriveFilesByName[googledriveFile.name]) {
      return {
        ok: false,
        error: {
          code: 'DUPLICATE_DRIVE_NAMES',
          message: `Drive folder has multiple files named ${ googledriveFile.name }`,
          details: {
            name: googledriveFile.name,
            ids: [
              googledriveFilesByName[googledriveFile.name].id,
              googledriveFile.id,
            ],
          },
        },
      };
    }
    googledriveFilesByName[googledriveFile.name] = googledriveFile;
  }

  logDeep({ googledriveFilesByName });

  const dirents = await fsPromises.readdir(folderPath, { withFileTypes: true });
  const files = dirents.filter((dirent) => (
    dirent.isFile()
    && dirent.name !== FOLDER_SYNC_LOG_NAME
  ));

  const confirmedFileNames = deleteLocalFiles
    ? new Set()
    : await readFolderSyncLog(folderPath);
  const appendFolderSyncLog = deleteLocalFiles
    ? null
    : createFolderSyncLogAppender(folderPath);

  const settleLocalFile = async (filePath, fileName) => {
    if (deleteLocalFiles) {
      await trashLocalFile(filePath);
      return {
        trashed: true,
        logged: false,
      };
    }

    await appendFolderSyncLog(fileName);
    confirmedFileNames.add(fileName);
    return {
      trashed: false,
      logged: true,
    };
  };

  const uploadPile = [];
  const skipped = [];
  const alreadyConfirmed = [];
  const settledExisting = [];

  const uploadProcessor = new Processor(
    uploadPile,
    async (pile) => {
      const {
        filePath,
        fileName,
      } = pile.shift();

      const googledriveFileUploadResponse = await googledriveFileUpload(
        googledriveCredsPayload,
        { filePath },
        { folderId: googledriveFolderId },
      );
      if (!googledriveFileUploadResponse.ok) {
        return {
          ok: false,
          fileName,
          error: googledriveFileUploadResponse.error,
        };
      }

      const uploadedGoogledriveFile = googledriveFileUploadResponse.data;
      logDeep({ uploadedGoogledriveFile });

      const uploadedMd5 = uploadedGoogledriveFile.md5Checksum || null;
      if (!uploadedMd5) {
        console.log(
          'no md5Checksum after upload, skipping settle',
          fileName,
          uploadedGoogledriveFile.id,
        );
        return {
          ok: false,
          fileName,
          error: {
            code: 'UPLOAD_MISSING_CHECKSUM',
            message: `Uploaded file missing md5Checksum for ${ fileName }`,
            details: {
              uploadedFileId: uploadedGoogledriveFile.id,
            },
          },
        };
      }

      const {
        localMd5,
        checksumsMatch,
      } = await compareChecksums(filePath, uploadedMd5);

      if (!checksumsMatch) {
        return {
          ok: false,
          fileName,
          error: {
            code: 'UPLOAD_CHECKSUM_MISMATCH',
            message: `Uploaded checksum mismatch for ${ fileName }`,
            details: {
              localMd5,
              uploadedMd5,
              uploadedFileId: uploadedGoogledriveFile.id,
            },
          },
        };
      }

      const settleResult = await settleLocalFile(filePath, fileName);
      return {
        ok: true,
        fileName,
        ...settleResult,
        uploadedFileId: uploadedGoogledriveFile.id,
      };
    },
    {
      canFinish: false,
      logFlavourText: 'folderSyncUpload',
    },
  );

  const uploadRunPromise = uploadProcessor.run();

  for (const file of files) {
    logDeep({ file });

    if (!deleteLocalFiles && confirmedFileNames.has(file.name)) {
      alreadyConfirmed.push(file.name);
      continue;
    }

    const filePath = `${ folderPath }/${ file.name }`;
    const googledriveFile = googledriveFilesByName[file.name] || null;
    logDeep({ googledriveFile });

    if (googledriveFile) {
      const googledriveMd5 = googledriveFile.md5Checksum || null;
      if (!googledriveMd5) {
        console.log('no md5Checksum, skipping', file.name, googledriveFile.id);
        skipped.push({
          fileName: file.name,
          reason: 'MISSING_REMOTE_CHECKSUM',
          googledriveFileId: googledriveFile.id,
        });
        continue;
      }

      const { checksumsMatch } = await compareChecksums(filePath, googledriveMd5);

      if (checksumsMatch) {
        await settleLocalFile(filePath, file.name);
        settledExisting.push(file.name);
        continue;
      }

      const googledriveFileDeleteResponse = await googledriveFileDelete(
        googledriveCredsPayload,
        googledriveFile.id,
      );
      if (!googledriveFileDeleteResponse.ok) {
        uploadProcessor.canFinish = true;
        await uploadRunPromise;
        return googledriveFileDeleteResponse;
      }

      delete googledriveFilesByName[file.name];
      console.log('deleted googledrive file', googledriveFile.id, file.name);

      await askQuestion('?');
    }

    uploadPile.push({
      filePath,
      fileName: file.name,
    });
  }

  uploadProcessor.canFinish = true;
  const uploadResults = await uploadRunPromise;

  const uploadFailures = uploadResults.filter((result) => result && !result.ok);
  const settledUploads = uploadResults.filter((result) => (
    result?.ok
    && (deleteLocalFiles ? result?.trashed : result?.logged)
  ));

  const settledCount = (
    alreadyConfirmed.length
    + settledExisting.length
    + settledUploads.length
  );

  const allFilesHandled = (
    skipped.length === 0
    && uploadFailures.length === 0
    && settledCount === files.length
  );

  if (!allFilesHandled) {
    return {
      ok: false,
      error: {
        code: 'FOLDER_SYNC_INCOMPLETE',
        message: deleteLocalFiles
          ? 'Not all files were uploaded and trashed'
          : 'Not all files were uploaded and confirmed',
        details: {
          fileCount: files.length,
          deleteLocalFiles,
          alreadyConfirmedCount: alreadyConfirmed.length,
          settledExistingCount: settledExisting.length,
          settledUploadCount: settledUploads.length,
          skipped,
          uploadFailures,
        },
      },
    };
  }

  return {
    ok: true,
    data: {
      fileCount: files.length,
      deleteLocalFiles,
      alreadyConfirmedCount: alreadyConfirmed.length,
      settledExistingCount: settledExisting.length,
      settledUploadCount: settledUploads.length,
    },
  };
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  folderSync,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/folderSync" \
  -H "Content-Type: application/json" \
  -d '{
    "folderPath": "/cool_stuff/freezing_cold",
    "destinationPayload": {
      "googledriveCredsPayload": { "credsPath": "google" },
      "googledriveFolderId": "123XYZ"
    },
    "options": {
      "deleteLocalFiles": true
    }
  }'
*/
