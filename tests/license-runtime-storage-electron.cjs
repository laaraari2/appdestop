const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { app, safeStorage } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const {
  activateSignedLicense,
  applySignedRenewal,
  createEmptyLicenseLedger,
  createLegacyGraceRecord,
  getLicenseStatus,
} = require('../electron/licenseRuntime.cjs');
const {
  createLicensePayload,
  createRenewalPayload,
  signEnvelope,
} = require('../electron/licenseProtocol.cjs');

const userData = process.env.MOUAIN_TEST_USER_DATA;
if (!userData) throw new Error('MOUAIN_TEST_USER_DATA must be set by the Electron test runner.');
app.setName('MouainLicenseRuntimeTest');
app.setPath('userData', userData);

function persistRuntime(runtimePath, value) {
  const record = {
    format: 'mouain-license-runtime-dpapi-v1',
    encryptedData: safeStorage.encryptString(JSON.stringify({ version: 1, ...value })).toString('base64'),
  };
  fs.writeFileSync(runtimePath, JSON.stringify(record), 'utf8');
}

function readRuntime(runtimePath) {
  const record = JSON.parse(fs.readFileSync(runtimePath, 'utf8'));
  return JSON.parse(
    safeStorage.decryptString(Buffer.from(record.encryptedData, 'base64'))
  );
}

app.whenReady().then(() => {
  try {
    assert.equal(safeStorage.isEncryptionAvailable(), true);
    const pair = crypto.generateKeyPairSync('ed25519', {
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    const deviceId = 'WIN-REAL-DPAPI-TEST-DEVICE';
    const issuedAt = '2026-01-01T00:00:00.000Z';
    const license = createLicensePayload({
      customerId: crypto.randomUUID(),
      institution: 'DPAPI sentinel institution',
      deviceId,
      plan: 'annual',
      maxDevices: 1,
      issuedAt,
      startsAt: issuedAt,
    });
    const licenseFile = signEnvelope('LICENSE', license, pair.privateKey);
    let ledger = activateSignedLicense(
      createEmptyLicenseLedger(),
      licenseFile,
      pair.publicKey,
      deviceId,
      new Date(issuedAt)
    );
    const grace = createLegacyGraceRecord(
      {
        hwid: 'legacy-device',
        plan: 'one_year',
        issuedAt,
        expiresAt: '2027-01-01T00:00:00.000Z',
        licenseCode: 'not-validated',
      },
      new Date(issuedAt)
    );
    const runtimePath = path.join(userData, 'license-runtime.dpapi.json');
    persistRuntime(runtimePath, { ledger, graceRecord: grace });
    const onDisk = fs.readFileSync(runtimePath, 'utf8');
    assert.equal(onDisk.includes('DPAPI sentinel institution'), false);
    assert.equal(onDisk.includes(deviceId), false);

    let restored = readRuntime(runtimePath);
    let result = getLicenseStatus(
      restored.ledger,
      restored.graceRecord,
      deviceId,
      pair.publicKey,
      new Date('2026-02-01T00:00:00.000Z')
    );
    assert.equal(result.state.status, 'active');
    assert.equal(result.state.licenseId, license.licenseId);

    const renewal = createRenewalPayload(
      {
        licenseId: license.licenseId,
        deviceId,
        plan: 'annual',
        expiresAt: ledger.current.expiresAt,
        renewalSequence: 0,
        chainHeadHash: ledger.current.chainHeadHash,
      },
      '2026-02-02T00:00:00.000Z',
      { unit: 'year', amount: 1 }
    );
    const renewalFile = signEnvelope('RENEWAL', renewal, pair.privateKey);
    ledger = applySignedRenewal(
      ledger,
      renewalFile,
      pair.publicKey,
      deviceId,
      new Date('2026-02-02T00:00:00.000Z')
    );
    persistRuntime(runtimePath, { ledger, graceRecord: grace });
    restored = readRuntime(runtimePath);
    result = getLicenseStatus(
      restored.ledger,
      restored.graceRecord,
      deviceId,
      pair.publicKey,
      new Date('2026-02-03T00:00:00.000Z')
    );
    assert.equal(result.state.renewalSequence, 1);
    assert.equal(result.state.expiresAt, renewal.expiresAt);
    console.log('Passed: Windows DPAPI persistence and restore of client activation, renewal, and transition state.');
    process.exitCode = 0;
  } catch (error) {
    console.error('Failed: client license DPAPI persistence test.', error);
    process.exitCode = 1;
  } finally {
    app.quit();
  }
});

