const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const {
  exportEncryptedKeyBackup,
  importEncryptedKeyBackup,
  loadDpapiKey,
  loadOrCreateDpapiKey,
  restoreDpapiKey,
} = require('../keyStore.cjs');
const { decryptPortableBackup, encryptPortableBackup } = require('../backupCrypto.cjs');

const fakeSafeStorage = {
  isEncryptionAvailable: () => true,
  encryptString: (value) => Buffer.from(`test-encrypted:${value}`, 'utf8'),
  decryptString: (value) => {
    const text = value.toString('utf8');
    if (!text.startsWith('test-encrypted:')) throw new Error('test decryption failed');
    return text.slice('test-encrypted:'.length);
  },
};

test('stores private keys only in the safeStorage envelope and restores matching backups', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'mouain-key-store-unit-'));
  try {
    const keyPath = path.join(root, 'keys', 'license.dpapi.json');
    const keyPair = loadOrCreateDpapiKey(keyPath, 'license', fakeSafeStorage);
    const record = fs.readFileSync(keyPath, 'utf8');
    assert.equal(record.includes(keyPair.privateKeyPem), false);
    assert.equal(loadDpapiKey(keyPath, 'license', fakeSafeStorage).publicKeyPem, keyPair.publicKeyPem);

    const backup = exportEncryptedKeyBackup(keyPair, 'correct horse battery');
    const imported = importEncryptedKeyBackup(backup, 'correct horse battery', 'license');
    assert.equal(imported.privateKeyPem, keyPair.privateKeyPem);
    assert.throws(
      () => importEncryptedKeyBackup(backup, 'incorrect passphrase', 'license'),
      /authenticate|Unsupported|backup/i
    );

    const restoredPath = path.join(root, 'restored', 'license.dpapi.json');
    const restored = restoreDpapiKey(
      restoredPath,
      backup,
      'correct horse battery',
      'license',
      fakeSafeStorage
    );
    assert.equal(restored.publicKeyPem, keyPair.publicKeyPem);
    assert.equal(loadDpapiKey(restoredPath, 'license', fakeSafeStorage).privateKeyPem, keyPair.privateKeyPem);

    const differentKey = require('../keyStore.cjs').createKeyPair('license');
    const differentBackup = exportEncryptedKeyBackup(differentKey, 'correct horse battery');
    assert.throws(
      () => restoreDpapiKey(
        keyPath,
        differentBackup,
        'correct horse battery',
        'license',
        fakeSafeStorage
      ),
      /different signing key/i
    );
    const replaced = restoreDpapiKey(
      keyPath,
      differentBackup,
      'correct horse battery',
      'license',
      fakeSafeStorage,
      true
    );
    assert.equal(replaced.publicKeyPem, differentKey.publicKeyPem);
    assert.equal(loadDpapiKey(keyPath, 'license', fakeSafeStorage).publicKeyPem, differentKey.publicKeyPem);

    fs.writeFileSync(keyPath, '{invalid key record');
    assert.throws(
      () => restoreDpapiKey(
        keyPath,
        backup,
        'correct horse battery',
        'license',
        fakeSafeStorage
      ),
      /JSON|Unexpected|invalid/i
    );
    assert.equal(fs.readFileSync(keyPath, 'utf8'), '{invalid key record');
    const recovered = restoreDpapiKey(
      keyPath,
      backup,
      'correct horse battery',
      'license',
      fakeSafeStorage,
      true
    );
    assert.equal(recovered.publicKeyPem, keyPair.publicKeyPem);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('portable encrypted backups are authenticated and purpose-bound', () => {
  const payload = { data: crypto.randomBytes(24).toString('base64') };
  const backup = encryptPortableBackup('test-backup', payload, 'a strong passphrase');
  assert.deepEqual(decryptPortableBackup(backup, 'test-backup', 'a strong passphrase'), payload);
  assert.throws(
    () => decryptPortableBackup(backup, 'test-backup', 'wrong passphrase'),
    /authenticate/i
  );
  assert.throws(
    () => decryptPortableBackup(backup, 'other-format', 'a strong passphrase'),
    /format/i
  );
});
