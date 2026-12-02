const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const test = require('node:test');
const {
  activateLicense,
  createLicensePayload,
  createRenewalPayload,
  signEnvelope,
} = require('../electron/licenseProtocol.cjs');
const {
  activateSignedLicense,
  applySignedRenewal,
  createEmptyLicenseLedger,
  createLegacyGraceRecord,
  getLicenseStatus,
} = require('../electron/licenseRuntime.cjs');

function createSigningPair() {
  const pair = crypto.generateKeyPairSync('ed25519', {
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  return pair;
}

function signedLicense(pair, options = {}) {
  const payload = createLicensePayload({
    customerId: crypto.randomUUID(),
    institution: 'Test institution',
    deviceId: 'WIN-TEST-DEVICE-001',
    plan: 'annual',
    maxDevices: 1,
    issuedAt: '2026-01-01T00:00:00.000Z',
    startsAt: '2026-01-01T00:00:00.000Z',
    ...options,
  });
  return signEnvelope('LICENSE', payload, pair.privateKey);
}

test('only an existing-shaped legacy Electron record receives a 90-day transition, without validating its token', () => {
  const now = new Date('2026-01-01T12:00:00.000Z');
  const legacyRecord = {
    hwid: 'old-device-id',
    plan: 'one_year',
    issuedAt: '2024-01-01T00:00:00.000Z',
    expiresAt: '2025-01-01T00:00:00.000Z',
    licenseCode: 'NOT-A-VALID-SIGNATURE',
  };
  const grace = createLegacyGraceRecord(legacyRecord, now);
  const status = getLicenseStatus(createEmptyLicenseLedger(), grace, 'WIN-TEST-DEVICE-001', '', now);
  assert.equal(status.state.status, 'legacy_grace');
  assert.equal(
    new Date(status.state.graceExpiresAt).getTime() - now.getTime(),
    90 * 24 * 60 * 60 * 1000
  );
  assert.equal(status.state.signatureValid, false);
  assert.equal(createLegacyGraceRecord(null, now), null);
});

test('activates only a signed file for the expected device and enforces one trial per ledger', () => {
  const pair = createSigningPair();
  const issuedAt = '2026-01-01T00:00:00.000Z';
  const trial = createLicensePayload({
    customerId: crypto.randomUUID(),
    institution: 'Trial institution',
    deviceId: 'WIN-TEST-DEVICE-001',
    plan: 'trial',
    durationDays: 7,
    maxDevices: 1,
    issuedAt,
    startsAt: issuedAt,
  });
  const signedTrial = signEnvelope('LICENSE', trial, pair.privateKey);
  const ledger = activateSignedLicense(
    createEmptyLicenseLedger(),
    signedTrial,
    pair.publicKey,
    trial.deviceId,
    new Date(issuedAt)
  );
  assert.equal(ledger.trialUsedOnDevice, true);

  assert.throws(
    () =>
      activateSignedLicense(
        createEmptyLicenseLedger(),
        signedTrial,
        pair.publicKey,
        'WIN-OTHER-DEVICE-002',
        new Date(issuedAt)
      ),
    /different device/i
  );
  const anotherTrial = signEnvelope(
    'LICENSE',
    { ...trial, licenseId: crypto.randomUUID() },
    pair.privateKey
  );
  assert.throws(
    () =>
      activateSignedLicense(
        ledger,
        anotherTrial,
        pair.publicKey,
        trial.deviceId,
        new Date(issuedAt)
      ),
    /already been used/i
  );
});

test('applies signed renewals in order and rejects replay or a different device', () => {
  const pair = createSigningPair();
  const licenseText = signedLicense(pair);
  const initial = activateLicense(
    licenseText,
    pair.publicKey,
    'WIN-TEST-DEVICE-001',
    new Date('2026-01-01T00:00:00.000Z')
  );
  assert.equal(initial.valid, true);
  const ledger = activateSignedLicense(
    createEmptyLicenseLedger(),
    licenseText,
    pair.publicKey,
    'WIN-TEST-DEVICE-001',
    new Date('2026-01-01T00:00:00.000Z')
  );
  const payload = createRenewalPayload(
    {
      licenseId: initial.state.licenseId,
      deviceId: initial.state.deviceId,
      plan: initial.state.plan,
      expiresAt: initial.state.expiresAt,
      renewalSequence: initial.state.renewalSequence,
      chainHeadHash: initial.state.chainHeadHash,
    },
    '2026-03-01T00:00:00.000Z',
    { unit: 'year', amount: 1 }
  );
  const renewalFile = signEnvelope('RENEWAL', payload, pair.privateKey);
  const renewed = applySignedRenewal(
    ledger,
    renewalFile,
    pair.publicKey,
    'WIN-TEST-DEVICE-001',
    new Date('2026-03-02T00:00:00.000Z')
  );
  assert.equal(renewed.current.renewalSequence, 1);
  assert.equal(renewed.current.expiresAt, payload.expiresAt);
  assert.throws(
    () =>
      applySignedRenewal(
        renewed,
        renewalFile,
        pair.publicKey,
        'WIN-TEST-DEVICE-001',
        new Date('2026-03-02T00:00:00.000Z')
      ),
    /sequence/i
  );
  assert.throws(
    () =>
      applySignedRenewal(
        ledger,
        renewalFile,
        pair.publicKey,
        'WIN-OTHER-DEVICE-002',
        new Date('2026-03-02T00:00:00.000Z')
      ),
    /different device/i
  );
});

test('detects local clock rollback and prevents a license downgrade', () => {
  const pair = createSigningPair();
  const licenseText = signedLicense(pair);
  const ledger = activateSignedLicense(
    createEmptyLicenseLedger(),
    licenseText,
    pair.publicKey,
    'WIN-TEST-DEVICE-001',
    new Date('2026-06-01T00:00:00.000Z')
  );
  const rolledBack = getLicenseStatus(
    ledger,
    null,
    'WIN-TEST-DEVICE-001',
    pair.publicKey,
    new Date('2026-05-01T00:00:00.000Z')
  );
  assert.equal(rolledBack.state.status, 'clock_tampered');
  assert.equal(rolledBack.ledger.current.lastSeenAt, '2026-06-01T00:00:00.000Z');

  const shorter = signedLicense(pair, {
    licenseId: JSON.parse(licenseText).payload.licenseId,
    startsAt: '2026-01-01T00:00:00.000Z',
    issuedAt: '2026-01-01T00:00:00.000Z',
    plan: 'monthly',
  });
  assert.throws(
    () =>
      activateSignedLicense(
        ledger,
        shorter,
        pair.publicKey,
        'WIN-TEST-DEVICE-001',
        new Date('2026-06-01T00:00:00.000Z')
      ),
    /shorten/i
  );
});
