const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { decryptPortableBackup, encryptPortableBackup } = require('./backupCrypto.cjs');

const KEY_BACKUP_FORMAT = 'mouain-key-backup';

function atomicWrite(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.${crypto.randomUUID()}.tmp`;
  try {
    fs.writeFileSync(temporaryPath, content, { mode: 0o600 });
    fs.renameSync(temporaryPath, filePath);
  } catch (error) {
    try {
      fs.unlinkSync(temporaryPath);
    } catch {}
    throw error;
  }
}

function validateKeyPair(privateKeyPem, publicKeyPem, purpose) {
  if (!['license', 'update'].includes(purpose)) throw new Error('Unsupported signing key purpose');
  const privateKey = crypto.createPrivateKey(privateKeyPem);
  if (privateKey.asymmetricKeyType !== 'ed25519') throw new Error('Private key is not Ed25519');
  const derivedPublicKey = crypto.createPublicKey(privateKey).export({
    type: 'spki',
    format: 'pem',
  });
  if (derivedPublicKey.toString() !== publicKeyPem) {
    throw new Error('Private and public keys do not match');
  }
  return { privateKeyPem, publicKeyPem, purpose };
}

function createKeyPair(purpose) {
  const pair = crypto.generateKeyPairSync('ed25519', {
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  return {
    ...validateKeyPair(pair.privateKey, pair.publicKey, purpose),
    createdAt: new Date().toISOString(),
  };
}

function saveDpapiKey(filePath, keyPair, safeStorage) {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Windows DPAPI encryption is unavailable; refusing to save a private key.');
  }
  const validated = validateKeyPair(keyPair.privateKeyPem, keyPair.publicKeyPem, keyPair.purpose);
  const record = {
    version: 1,
    purpose: validated.purpose,
    publicKeyPem: validated.publicKeyPem,
    encryptedPrivateKey: safeStorage.encryptString(validated.privateKeyPem).toString('base64'),
    createdAt: keyPair.createdAt,
  };
  atomicWrite(filePath, `${JSON.stringify(record, null, 2)}\n`);
}

function loadDpapiKey(filePath, purpose, safeStorage) {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Windows DPAPI encryption is unavailable; refusing to load a private key.');
  }
  const record = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (
    record.version !== 1 ||
    record.purpose !== purpose ||
    typeof record.publicKeyPem !== 'string' ||
    typeof record.encryptedPrivateKey !== 'string'
  ) {
    throw new Error('Stored signing key record is invalid; it was not replaced.');
  }
  const privateKeyPem = safeStorage.decryptString(Buffer.from(record.encryptedPrivateKey, 'base64'));
  return {
    ...validateKeyPair(privateKeyPem, record.publicKeyPem, purpose),
    createdAt: record.createdAt,
  };
}

function loadOrCreateDpapiKey(filePath, purpose, safeStorage) {
  if (fs.existsSync(filePath)) return loadDpapiKey(filePath, purpose, safeStorage);
  const pair = createKeyPair(purpose);
  saveDpapiKey(filePath, pair, safeStorage);
  return pair;
}

function exportEncryptedKeyBackup(keyPair, passphrase) {
  return encryptPortableBackup(
    KEY_BACKUP_FORMAT,
    {
      purpose: keyPair.purpose,
      privateKeyPem: keyPair.privateKeyPem,
      publicKeyPem: keyPair.publicKeyPem,
      createdAt: keyPair.createdAt,
    },
    passphrase
  );
}

function importEncryptedKeyBackup(fileContent, passphrase, expectedPurpose) {
  const keyData = decryptPortableBackup(fileContent, KEY_BACKUP_FORMAT, passphrase);
  if (expectedPurpose && keyData.purpose !== expectedPurpose) {
    throw new Error('This backup belongs to a different signing-key purpose.');
  }
  return {
    ...validateKeyPair(keyData.privateKeyPem, keyData.publicKeyPem, keyData.purpose),
    createdAt: keyData.createdAt,
  };
}

function restoreDpapiKey(
  filePath,
  fileContent,
  passphrase,
  purpose,
  safeStorage,
  allowReplacement = false
) {
  const backupPair = importEncryptedKeyBackup(fileContent, passphrase, purpose);
  if (fs.existsSync(filePath)) {
    let currentPair;
    try {
      currentPair = loadDpapiKey(filePath, purpose, safeStorage);
    } catch (error) {
      if (!allowReplacement) throw error;
    }
    if (
      currentPair &&
      currentPair.publicKeyPem !== backupPair.publicKeyPem &&
      !allowReplacement
    ) {
      throw new Error('A different signing key already exists. Key replacement is blocked.');
    }
  }
  saveDpapiKey(filePath, backupPair, safeStorage);
  return backupPair;
}

module.exports = {
  createKeyPair,
  exportEncryptedKeyBackup,
  importEncryptedKeyBackup,
  loadDpapiKey,
  loadOrCreateDpapiKey,
  restoreDpapiKey,
  saveDpapiKey,
};
