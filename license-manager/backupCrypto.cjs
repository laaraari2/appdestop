const crypto = require('node:crypto');

const SCRYPT_OPTIONS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function encryptPortableBackup(format, payload, passphrase) {
  if (typeof passphrase !== 'string' || passphrase.length < 12) {
    throw new Error('Backup passphrase must contain at least 12 characters.');
  }
  const salt = crypto.randomBytes(16);
  const iv = crypto.randomBytes(12);
  const key = crypto.scryptSync(passphrase, salt, 32, SCRYPT_OPTIONS);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([
    cipher.update(Buffer.from(JSON.stringify(payload))),
    cipher.final(),
  ]);
  return `${JSON.stringify(
    {
      format,
      version: 1,
      kdf: 'scrypt-32768-8-1',
      cipher: 'aes-256-gcm',
      salt: salt.toString('base64'),
      iv: iv.toString('base64'),
      tag: cipher.getAuthTag().toString('base64'),
      ciphertext: ciphertext.toString('base64'),
    },
    null,
    2
  )}\n`;
}

function decryptPortableBackup(fileContent, expectedFormat, passphrase) {
  if (typeof passphrase !== 'string' || passphrase.length < 12) {
    throw new Error('Backup passphrase must contain at least 12 characters.');
  }
  const backup = JSON.parse(
    Buffer.isBuffer(fileContent) ? fileContent.toString('utf8') : fileContent
  );
  if (
    backup.format !== expectedFormat ||
    backup.version !== 1 ||
    backup.kdf !== 'scrypt-32768-8-1' ||
    backup.cipher !== 'aes-256-gcm'
  ) {
    throw new Error('Unsupported or unexpected encrypted backup format.');
  }
  const salt = Buffer.from(backup.salt, 'base64');
  const iv = Buffer.from(backup.iv, 'base64');
  const tag = Buffer.from(backup.tag, 'base64');
  const ciphertext = Buffer.from(backup.ciphertext, 'base64');
  if (salt.length !== 16 || iv.length !== 12 || tag.length !== 16) {
    throw new Error('Encrypted backup metadata is invalid.');
  }
  const key = crypto.scryptSync(passphrase, salt, 32, SCRYPT_OPTIONS);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return JSON.parse(plaintext.toString('utf8'));
}

module.exports = { decryptPortableBackup, encryptPortableBackup };
