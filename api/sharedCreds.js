const crypto = require('crypto');
const fs = require('fs');
const yaml = require('yaml');

const { getWorkspace } = require('./workspace');

const PLAIN_FILE = '.creds.encrypt.yml';
const ENCRYPTED_FILE = '.creds.encrypted.yml';
const PREFIX = 'enc1';

let watchStarted = false;
let suppressWatch = false;
let watchTimer = null;

const isPlainObject = (value) => {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
};

const isSecretKey = (key) => {
  return /^[A-Z]/.test(key);
};

const keyFromPassphrase = (passphrase) => {
  return crypto.createHash('sha256').update(String(passphrase)).digest();
};

const encryptValue = (value, passphrase) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', keyFromPassphrase(passphrase), iv);
  const ciphertext = Buffer.concat([
    cipher.update(Buffer.from(JSON.stringify(value), 'utf8')),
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

const decryptValue = (payload, passphrase) => {
  const parts = String(payload).split(':');

  if (parts[0] !== PREFIX || parts.length !== 4) {
    throw new Error('Malformed encrypted creds value');
  }

  const iv = Buffer.from(parts[1], 'base64url');
  const tag = Buffer.from(parts[2], 'base64url');
  const ciphertext = Buffer.from(parts[3], 'base64url');
  const decipher = crypto.createDecipheriv('aes-256-gcm', keyFromPassphrase(passphrase), iv);
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return JSON.parse(plaintext.toString('utf8'));
};

const sameValue = (left, right) => {
  return JSON.stringify(left) === JSON.stringify(right);
};

const encryptNode = (node, previous, passphrase) => {
  if (!isPlainObject(node)) {
    return node;
  }

  const encrypted = {};

  for (const [key, value] of Object.entries(node)) {
    if (isSecretKey(key)) {
      const previousValue = previous?.[key];

      if (typeof previousValue === 'string' && previousValue.startsWith(`${ PREFIX }:`)) {
        try {
          if (sameValue(decryptValue(previousValue, passphrase), value)) {
            encrypted[key] = previousValue;
            continue;
          }
        } catch (error) {
          // Replace a ciphertext this key cannot read.
        }
      }

      encrypted[key] = encryptValue(value, passphrase);
      continue;
    }

    if (isPlainObject(value)) {
      encrypted[key] = encryptNode(value, isPlainObject(previous) ? previous[key] : undefined, passphrase);
      continue;
    }

    encrypted[key] = value;
  }

  return encrypted;
};

const decryptNode = (node, passphrase) => {
  if (!isPlainObject(node)) {
    return node;
  }

  const decrypted = {};

  for (const [key, value] of Object.entries(node)) {
    if (isSecretKey(key)) {
      if (typeof value !== 'string' || !value.startsWith(`${ PREFIX }:`)) {
        throw new Error(`Expected encrypted value for ${ key }`);
      }

      decrypted[key] = decryptValue(value, passphrase);
      continue;
    }

    if (isPlainObject(value)) {
      decrypted[key] = decryptNode(value, passphrase);
      continue;
    }

    decrypted[key] = value;
  }

  return decrypted;
};

const credsPath = (dir, fileName) => {
  return `${ dir.replace(/\/$/, '') }/${ fileName }`;
};

const readCredsYaml = (filePath) => {
  if (!fs.existsSync(filePath)) {
    return null;
  }

  const credsText = fs.readFileSync(filePath, 'utf8');

  if (!credsText.trim()) {
    return {};
  }

  const parsed = yaml.parse(credsText);

  if (parsed == null) {
    return {};
  }

  if (!isPlainObject(parsed)) {
    throw new Error(`Creds file must be a YAML object: ${ filePath }`);
  }

  return parsed;
};

const writeCredsYaml = (filePath, value) => {
  const nextText = yaml.stringify(value, {
    lineWidth: 0,
  });
  const currentText = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null;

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
  const plainCreds = readCredsYaml(plainPath);

  if (!passphrase || plainCreds == null) {
    return;
  }

  const previous = readCredsYaml(encryptedPath);
  const encrypted = encryptNode(plainCreds, previous, passphrase);
  const wrote = writeCredsYaml(encryptedPath, encrypted);

  if (wrote) {
    console.log('sharedCreds', 'encrypted', encryptedPath);
  }
};

const decryptEncryptedFile = () => {
  const passphrase = process.env.ENCRYPTED_CREDS_KEY;
  const dir = getWorkspace();
  const plainPath = credsPath(dir, PLAIN_FILE);
  const encryptedPath = credsPath(dir, ENCRYPTED_FILE);
  const encryptedCreds = readCredsYaml(encryptedPath);

  if (!passphrase || encryptedCreds == null) {
    return;
  }

  const decrypted = decryptNode(encryptedCreds, passphrase);
  const current = readCredsYaml(plainPath);

  if (current && sameValue(current, decrypted)) {
    return;
  }

  suppressWatch = true;
  try {
    writeCredsYaml(plainPath, decrypted);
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

  const plainPath = credsPath(getWorkspace(), PLAIN_FILE);

  if (!fs.existsSync(plainPath)) {
    return;
  }

  watchStarted = true;
  fs.watch(plainPath, () => {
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
    }, 100);
  });
};

const syncSharedCreds = () => {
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
    decryptEncryptedFile();
  } else {
    encryptPlainFile();
  }

  watchPlainFile();
};

module.exports = {
  syncSharedCreds,
  decryptNode,
  encryptNode,
};
