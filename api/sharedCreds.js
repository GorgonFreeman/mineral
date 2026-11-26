const crypto = require('crypto');
const fs = require('fs');

const { HOSTED } = require('./constants');
const { askQuestion } = require('./utils');
const { getWorkspace } = require('./workspace');

const PLAIN_FILE = '.creds.encrypt.yml';
const ENCRYPTED_FILE = '.creds.encrypted.yml';
const PREFIX = 'enc1';

let watchStarted = false;
let suppressWatch = false;
let watchTimer = null;

const keyFromPassphrase = (passphrase) => {
  return crypto.createHash('sha256').update(String(passphrase)).digest();
};

const encryptText = (text, passphrase) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', keyFromPassphrase(passphrase), iv);
  const ciphertext = Buffer.concat([
    cipher.update(Buffer.from(text, 'utf8')),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [
    PREFIX,
    iv.toString('base64url'),
    tag.toString('base64url'),
    ciphertext.toString('base64url'),
  ].join(':');
};

const decryptText = (payload, passphrase) => {
  const parts = String(payload).trim().split(':');

  if (parts[0] !== PREFIX || parts.length !== 4) {
    throw new Error('Malformed encrypted creds file');
  }

  const iv = Buffer.from(parts[1], 'base64url');
  const tag = Buffer.from(parts[2], 'base64url');
  const ciphertext = Buffer.from(parts[3], 'base64url');
  const decipher = crypto.createDecipheriv('aes-256-gcm', keyFromPassphrase(passphrase), iv);
  decipher.setAuthTag(tag);

  return Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]).toString('utf8');
};

const encryptedTextFor = (plainText, previousEncryptedText, passphrase) => {
  if (previousEncryptedText) {
    try {
      if (decryptText(previousEncryptedText, passphrase) === plainText) {
        return previousEncryptedText;
      }
    } catch (error) {
      // Replace a ciphertext this key cannot read.
    }
  }

  return encryptText(plainText, passphrase);
};

const credsPath = (dir, fileName) => {
  return `${ dir.replace(/\/$/, '') }/${ fileName }`;
};

const readTextIfExists = (filePath) => {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null;
};

const writeTextIfChanged = (filePath, nextText) => {
  const currentText = readTextIfExists(filePath);

  if (currentText === nextText) {
    return false;
  }

  fs.writeFileSync(filePath, nextText);
  return true;
};

const encryptPlainFile = () => {
  const passphrase = process.env.ENCRYPTED_CREDS_KEY;
  const dir = getWorkspace();
  const plainPath = credsPath(dir, PLAIN_FILE);
  const encryptedPath = credsPath(dir, ENCRYPTED_FILE);
  const plainText = readTextIfExists(plainPath);

  if (!passphrase || plainText == null) {
    return;
  }

  const previousText = readTextIfExists(encryptedPath);
  const encryptedText = `${ encryptedTextFor(plainText, previousText ? previousText.trim() : null, passphrase) }\n`;
  const wrote = writeTextIfChanged(encryptedPath, encryptedText);

  if (wrote) {
    console.log('sharedCreds', 'encrypted', encryptedPath);
  }
};

const decryptEncryptedFile = async () => {
  const passphrase = process.env.ENCRYPTED_CREDS_KEY;
  const dir = getWorkspace();
  const plainPath = credsPath(dir, PLAIN_FILE);
  const encryptedPath = credsPath(dir, ENCRYPTED_FILE);
  const encryptedText = readTextIfExists(encryptedPath);

  if (!passphrase || encryptedText == null) {
    return;
  }

  const decrypted = decryptText(encryptedText, passphrase);
  const current = readTextIfExists(plainPath);

  if (current === decrypted) {
    return;
  }

  if (current != null && !HOSTED) {
    await askQuestion('Decrypted creds differ from your local .creds.encrypt.yml - press Enter when you\'re ready to overwrite.');
  }

  suppressWatch = true;
  try {
    writeTextIfChanged(plainPath, decrypted);
    console.log('sharedCreds', 'decrypted', plainPath);
  } finally {
    setTimeout(() => {
      suppressWatch = false;
    }, 200);
  }
};

const watchPlainFile = () => {
  if (watchStarted) {
    return;
  }

  const dir = getWorkspace().replace(/\/$/, '');
  const plainPath = credsPath(dir, PLAIN_FILE);

  if (!fs.existsSync(plainPath)) {
    return;
  }

  watchStarted = true;
  console.log('sharedCreds', 'watching', plainPath);
  fs.watch(dir, (eventType, filename) => {
    const changedName = filename ? filename.split('/').pop() : '';

    if (changedName && changedName !== PLAIN_FILE) {
      return;
    }

    if (suppressWatch) {
      return;
    }

    clearTimeout(watchTimer);
    watchTimer = setTimeout(() => {
      try {
        encryptPlainFile();
      } catch (error) {
        console.error('sharedCreds encrypt failed', error);
      }
    }, 200);
  });
};

const syncSharedCreds = async () => {
  const passphrase = process.env.ENCRYPTED_CREDS_KEY;

  if (!passphrase) {
    return;
  }

  const dir = getWorkspace();
  const plainPath = credsPath(dir, PLAIN_FILE);
  const encryptedPath = credsPath(dir, ENCRYPTED_FILE);
  const hasPlain = fs.existsSync(plainPath);
  const hasEncrypted = fs.existsSync(encryptedPath);

  if (!hasPlain && !hasEncrypted) {
    return;
  }

  if (hasEncrypted) {
    try {
      await decryptEncryptedFile();
    } catch (error) {
      console.error('sharedCreds decrypt failed', error.message);
    }
  } else {
    encryptPlainFile();
  }

  watchPlainFile();
};

module.exports = {
  syncSharedCreds,
  encryptPlainFile,
};

if (require.main === module) {
  const { setWorkspace, loadWorkspaceEnv } = require('./workspace');
  setWorkspace(process.argv[2] || process.cwd());
  loadWorkspaceEnv();
  syncSharedCreds();
}
