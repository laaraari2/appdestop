const assert = require('node:assert/strict');
const { app, safeStorage } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const {
  openLicenseDatabase,
  readRows,
  validateBackup,
  withTransaction,
} = require('../license-manager/database.cjs');
const {
  exportEncryptedKeyBackup,
  loadOrCreateDpapiKey,
  restoreDpapiKey,
} = require('../license-manager/keyStore.cjs');
const { decryptPortableBackup, encryptPortableBackup } = require('../license-manager/backupCrypto.cjs');

const testUserData = process.env.MOUAIN_TEST_USER_DATA;
if (!testUserData) throw new Error('MOUAIN_TEST_USER_DATA must be set by the Electron test runner.');
app.setName('MouainManagerStorageTest');
app.setPath('userData', testUserData);

app.whenReady().then(async () => {
  try {
    assert.equal(safeStorage.isEncryptionAvailable(), true);
    const keyPath = path.join(testUserData, 'keys', 'license.dpapi.json');
    const keyPair = loadOrCreateDpapiKey(keyPath, 'license', safeStorage);
    const persistedKey = fs.readFileSync(keyPath, 'utf8');
    assert.equal(persistedKey.includes(keyPair.privateKeyPem), false);
    assert.equal(
      loadOrCreateDpapiKey(keyPath, 'license', safeStorage).publicKeyPem,
      keyPair.publicKeyPem
    );

    const keyBackup = exportEncryptedKeyBackup(keyPair, 'correct horse battery');
    const restoredKeyPath = path.join(testUserData, 'recovered-keys', 'license.dpapi.json');
    const restoredKey = restoreDpapiKey(
      restoredKeyPath,
      keyBackup,
      'correct horse battery',
      'license',
      safeStorage
    );
    assert.equal(restoredKey.publicKeyPem, keyPair.publicKeyPem);

    const databasePath = path.join(testUserData, 'license-manager.dpapi');
    const database = await openLicenseDatabase(databasePath, safeStorage);
    withTransaction(database, databasePath, safeStorage, () => {
      database.run(
        `INSERT INTO customers
          (customer_id, institution, responsible, contact, created_at, source, migration_reason)
         VALUES (?, ?, ?, ?, ?, 'legacy', ?)`,
        [
          'customer-sentinel',
          'Confidential school sentinel',
          'Test responsible',
          '',
          new Date().toISOString(),
          'Approved migration test',
        ]
      );
    });

    const encryptedDatabase = fs.readFileSync(databasePath, 'utf8');
    assert.equal(encryptedDatabase.includes('Confidential school sentinel'), false);
    const rawDatabaseBytes = Buffer.from(
      safeStorage.decryptString(Buffer.from(JSON.parse(encryptedDatabase).encryptedData, 'base64')),
      'base64'
    );
    assert.equal(await validateBackup(rawDatabaseBytes), true);

    const portableBackup = encryptPortableBackup(
      'mouain-license-manager-db-backup',
      { database: rawDatabaseBytes.toString('base64') },
      'portable backup passphrase'
    );
    const portablePayload = decryptPortableBackup(
      portableBackup,
      'mouain-license-manager-db-backup',
      'portable backup passphrase'
    );
    const restoredDatabasePath = path.join(testUserData, 'restored-license-manager.dpapi');
    const restoredBytes = Buffer.from(portablePayload.database, 'base64');
    const { encodeDatabase, atomicWrite } = require('../license-manager/database.cjs');
    atomicWrite(restoredDatabasePath, encodeDatabase(restoredBytes, safeStorage));
    const restoredDatabase = await openLicenseDatabase(restoredDatabasePath, safeStorage);
    assert.equal(
      readRows(restoredDatabase, 'SELECT institution FROM customers WHERE customer_id = ?', [
        'customer-sentinel',
      ])[0].institution,
      'Confidential school sentinel'
    );

    database.close();
    restoredDatabase.close();
    console.log('Passed: Windows DPAPI key/database storage and portable encrypted restore.');
    process.exitCode = 0;
  } catch (error) {
    console.error('Failed: Windows DPAPI storage/restore test.', error);
    process.exitCode = 1;
  } finally {
    app.quit();
  }
});
