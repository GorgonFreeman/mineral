const crypto = require('crypto');
const fs = require('fs');
const yaml = require('yaml');

const { HOSTED } = require('./constants');
const { askQuestion } = require('./utils');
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

const valueAt = (node, path) => {
  let current = node;

  for (const key of path) {
    if (!isPlainObject(current) || !(key in current)) {
      return undefined;
    }

    current = current[key];
  }

  return current;
};

const ciphertextFor = (value, previousValue, passphrase) => {
  if (typeof previousValue === 'string' && previousValue.startsWith(`${ PREFIX }:`)) {
    try {
      if (sameValue(decryptValue(previousValue, passphrase), value)) {
        return previousValue;
      }
    } catch (error) {
      // Replace a ciphertext this key cannot read.
    }
  }

  return encryptValue(value, passphrase);
};

const encryptNode = (node, previous, passphrase) => {
  if (!isPlainObject(node)) {
    return node;
  }

  const encrypted = {};

  for (const [key, value] of Object.entries(node)) {
    if (isSecretKey(key)) {
      encrypted[key] = ciphertextFor(value, previous?.[key], passphrase);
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

const encryptText = (plainText, plainCreds, previousCreds, passphrase) => {
  const stack = [];
  const lines = plainText.split('\n');

  const nextLines = lines.map((line) => {
    const match = line.match(/^(\s*)([^:#\s][^:]*?)(:\s*)(.*)$/);

    if (!match) {
      return line;
    }

    const [, indent, key, separator, rest] = match;
    const indentLength = indent.length;

    while (stack.length && stack[stack.length - 1].indent >= indentLength) {
      stack.pop();
    }

    if (!isSecretKey(key)) {
      stack.push({
        indent: indentLength,
        key,
      });
      return line;
    }

    const path = stack.map((entry) => entry.key).concat(key);
    const commentIndex = rest.indexOf(' #');
    const comment = commentIndex === -1 ? '' : rest.slice(commentIndex);
    const ciphertext = ciphertextFor(
      valueAt(plainCreds, path),
      valueAt(previousCreds, path),
      passphrase,
    );

    return `${ indent }${ key }${ separator }${ ciphertext }${ comment }`;
  });

  return nextLines.join('\n');
};

const writeTextIfChanged = (filePath, nextText) => {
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
  const plainText = fs.existsSync(plainPath) ? fs.readFileSync(plainPath, 'utf8') : null;
  const plainCreds = readCredsYaml(plainPath);

  if (!passphrase || plainText == null || plainCreds == null) {
    return;
  }

  const previous = readCredsYaml(encryptedPath);
  const encryptedText = encryptText(plainText, plainCreds, previous, passphrase);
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
  const encryptedCreds = readCredsYaml(encryptedPath);

  if (!passphrase || encryptedCreds == null) {
    return;
  }

  const decrypted = decryptNode(encryptedCreds, passphrase);
  const current = readCredsYaml(plainPath);

  if (current && sameValue(current, decrypted)) {
    return;
  }

  if (current && !HOSTED) {
    await askQuestion('Decrypted creds differ from your local .creds.encrypt.yml - press Enter when you\'re ready to overwrite.');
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
  decryptNode,
  encryptNode,
  encryptPlainFile,
};

if (require.main === module) {
  const { setWorkspace, loadWorkspaceEnv } = require('./workspace');
  setWorkspace(process.argv[2] || process.cwd());
  loadWorkspaceEnv();
  syncSharedCreds();
}
