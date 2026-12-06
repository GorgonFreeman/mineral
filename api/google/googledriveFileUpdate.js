// https://developers.google.com/workspace/drive/api/reference/rest/v3/files/update

const { ArgsWarden, actionSingleOrMultiple, objHasAny } = require('../utils');
const { credsValidator } = require('../validators');
const { getGoogleDrive, googleApiCall } = require('../google/google.utils');

const defaultFields = 'id, name, mimeType, size, md5Checksum, webViewLink';

const fileUpdateValidator = (fileUpdate) => {
  return objHasAny(fileUpdate, ['name']);
};

const argsWarden = new ArgsWarden([
  ['credsPayload', credsValidator],
  ['fileId'],
  ['fileUpdate', fileUpdateValidator],
]);

const googledriveFileUpdateSingle = async (
  credsPayload,
  fileId,
  fileUpdate,
  {
    fields = defaultFields,
  } = {},
) => {
  const { client, error } = await getGoogleDrive(credsPayload);

  if (error) {
    return error;
  }

  const {
    name,
  } = fileUpdate;

  return googleApiCall(() => client.files.update({
    supportsAllDrives: true,
    fileId,
    requestBody: {
      ...(name !== undefined && { name }),
    },
    fields,
  }));
};

const googledriveFileUpdate = async (
  credsPayload,
  fileId,
  fileUpdate,
  {
    fields = defaultFields,
    queueRunOptions,
  } = {},
) => {
  const rejectResponse = await argsWarden.responseIfRejectingArgs({
    credsPayload,
    fileId,
    fileUpdate,
  });
  if (rejectResponse) {
    return rejectResponse;
  }

  return actionSingleOrMultiple(
    fileId,
    googledriveFileUpdateSingle,
    (fileIdItem) => ({
      args: [
        credsPayload,
        fileIdItem,
        fileUpdate,
        { fields },
      ],
    }),
    {
      ...(queueRunOptions ? { queueRunOptions } : {}),
    },
  );
};

const funcApiConfig = {
  argsWarden,
};

module.exports = {
  googledriveFileUpdate,
  funcApiConfig,
};

/*
curl -X POST "http://localhost:8000/googledriveFileUpdate" \
  -H "Content-Type: application/json" \
  -d '{
    "credsPayload": { "credsPath": "google" },
    "fileId": "REPLACE_FILE_ID",
    "fileUpdate": { "name": "2026-10-24_06h58m18s.mp4" }
  }'
*/
