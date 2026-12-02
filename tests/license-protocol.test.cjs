const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const test = require('node:test');
const {
  activateLicense,
  applyRenewal,
  createLicensePayload,
  createRenewalPayload,
  isLicenseActive,
  signEnvelope,
  verifyEnvelope,
} = require('../electron/licenseProtocol.cjs');

const keyPair = crypto.generateKeyPairSync('ed25519');
const privateKey = keyPair.privateKey;
const publicKey = keyPair.publicKey;
const deviceId = 'MA-TEST-DEVICE-001';
const issuedAt = '2027-01-01T00:00:00.000Z';

function issueLicense(plan, overrides = {}) {
  const payload = createLicensePayload({
    customerId: 'customer-1',
    institution: 'Test school',
    deviceId,
    plan,
    maxDevices: 1,
    issuedAt,
    ...overrides,
  });
  return signEnvelope('LICENSE', payload, privateKey);
}

test('creates signed trial licenses with each supported trial duration', () => {
  for (const durationDays of [1, 3, 7, 15]) {
    const file = issueLicense('trial', { durationDays });
    const activated = activateLicense(file, publicKey, deviceId, new Date(issuedAt));
    assert.equal(activated.valid, true);
    assert.equal(activated.state.durationDays, durationDays);
    assert.equal(
      activated.state.expiresAt,
      new Date(Date.parse(issuedAt) + durationDays * 86400000).toISOString()
    );
  }
});

test('creates monthly and annual licenses using calendar terms', () => {
  const monthly = activateLicense(
    issueLicense('monthly', { startsAt: '2027-01-31T12:00:00.000Z' }),
    publicKey,
    deviceId,
    new Date(issuedAt)
  );
  const annual = activateLicense(
    issueLicense('annual', { startsAt: '2028-02-29T12:00:00.000Z' }),
    publicKey,
    deviceId,
    new Date(issuedAt)
  );
  assert.equal(monthly.valid, true);
  assert.equal(monthly.state.expiresAt, '2027-02-28T12:00:00.000Z');
  assert.equal(annual.valid, true);
  assert.equal(annual.state.expiresAt, '2029-02-28T12:00:00.000Z');
});

test('lifetime license has no expiration and remains active', () => {
  const activated = activateLicense(
    issueLicense('lifetime'),
    publicKey,
    deviceId,
    new Date('2050-01-01T00:00:00.000Z')
  );
  assert.equal(activated.valid, true);
  assert.equal(activated.state.expiresAt, null);
  assert.equal(isLicenseActive(activated.state, new Date('2050-01-01T00:00:00.000Z')), true);
});

test('rejects a license bound to another device', () => {
  const result = activateLicense(issueLicense('annual'), publicKey, 'MA-OTHER-DEVICE');
  assert.equal(result.valid, false);
  assert.match(result.reason, /different device/i);
});

test('rejects forged or modified license data', () => {
  const envelope = JSON.parse(issueLicense('annual'));
  envelope.payload.institution = 'Tampered school';
  const result = verifyEnvelope(JSON.stringify(envelope), publicKey, 'LICENSE');
  assert.equal(result.valid, false);
  assert.match(result.reason, /signature/i);
});

test('rejects unsupported trial durations and mismatched expiration dates', () => {
  assert.throws(
    () => createLicensePayload({
      customerId: 'customer-1',
      institution: 'Test school',
      deviceId,
      plan: 'trial',
      maxDevices: 1,
      issuedAt,
      durationDays: 2,
    }),
    /1, 3, 7, or 15/
  );

  const payload = createLicensePayload({
    customerId: 'customer-1',
    institution: 'Test school',
    deviceId,
    plan: 'monthly',
    maxDevices: 1,
    issuedAt,
  });
  payload.expiresAt = '2027-01-02T00:00:00.000Z';
  assert.throws(() => signEnvelope('LICENSE', payload, privateKey), /does not match/);
});

test('early one-day renewal extends from the existing expiration without shortening', () => {
  const license = activateLicense(
    issueLicense('annual', { startsAt: '2027-01-01T00:00:00.000Z' }),
    publicKey,
    deviceId,
    new Date('2027-01-01T00:00:00.000Z')
  );
  const renewalPayload = createRenewalPayload(
    license.state,
    '2027-12-31T00:00:00.000Z',
    { unit: 'day', amount: 1 }
  );
  const renewalFile = signEnvelope('RENEWAL', renewalPayload, privateKey);
  const renewed = applyRenewal(
    license.state,
    renewalFile,
    publicKey,
    deviceId,
    new Date('2027-12-31T00:00:00.000Z')
  );
  assert.equal(renewed.valid, true);
  assert.equal(renewed.state.expiresAt, '2028-01-02T00:00:00.000Z');
});

test('late renewal starts from issuance time when the old license has expired', () => {
  const license = activateLicense(
    issueLicense('monthly', { startsAt: '2027-01-01T00:00:00.000Z' }),
    publicKey,
    deviceId,
    new Date('2027-01-01T00:00:00.000Z')
  );
  const renewalPayload = createRenewalPayload(
    license.state,
    '2027-03-15T00:00:00.000Z',
    { unit: 'month', amount: 1 }
  );
  const renewed = applyRenewal(
    license.state,
    signEnvelope('RENEWAL', renewalPayload, privateKey),
    publicKey,
    deviceId,
    new Date('2027-03-15T00:00:00.000Z')
  );
  assert.equal(renewed.valid, true);
  assert.equal(renewed.state.expiresAt, '2027-04-15T00:00:00.000Z');
});

test('rejects renewal replay, sequence gaps, and a different renewal chain', () => {
  const license = activateLicense(issueLicense('annual'), publicKey, deviceId, new Date(issuedAt));
  const payload = createRenewalPayload(
    license.state,
    '2027-06-01T00:00:00.000Z',
    { unit: 'day', amount: 1 }
  );
  const file = signEnvelope('RENEWAL', payload, privateKey);
  const applied = applyRenewal(license.state, file, publicKey, deviceId);
  assert.equal(applied.valid, true);
  const replay = applyRenewal(applied.state, file, publicKey, deviceId);
  assert.equal(replay.valid, false);

  const sequenceGap = signEnvelope(
    'RENEWAL',
    { ...payload, sequence: 2 },
    privateKey
  );
  assert.equal(applyRenewal(license.state, sequenceGap, publicKey, deviceId).valid, false);

  const wrongChain = signEnvelope(
    'RENEWAL',
    { ...payload, previousFileHash: '0'.repeat(64) },
    privateKey
  );
  assert.equal(applyRenewal(license.state, wrongChain, publicKey, deviceId).valid, false);
});

test('rejects a renewal for another device or license', () => {
  const license = activateLicense(issueLicense('annual'), publicKey, deviceId, new Date(issuedAt));
  const payload = createRenewalPayload(
    license.state,
    '2027-06-01T00:00:00.000Z',
    { unit: 'month', amount: 1 }
  );
  const otherDevice = signEnvelope(
    'RENEWAL',
    { ...payload, deviceId: 'MA-OTHER-DEVICE' },
    privateKey
  );
  const otherLicense = signEnvelope(
    'RENEWAL',
    { ...payload, licenseId: crypto.randomUUID() },
    privateKey
  );
  assert.equal(applyRenewal(license.state, otherDevice, publicKey, deviceId).valid, false);
  assert.equal(applyRenewal(license.state, otherLicense, publicKey, deviceId).valid, false);
});

test('evaluates license start and expiration boundaries', () => {
  const license = activateLicense(
    issueLicense('monthly', { startsAt: '2027-02-01T00:00:00.000Z' }),
    publicKey,
    deviceId,
    new Date(issuedAt)
  );
  assert.equal(isLicenseActive(license.state, new Date('2027-01-31T23:59:59.999Z')), false);
  assert.equal(isLicenseActive(license.state, new Date('2027-02-01T00:00:00.000Z')), true);
  assert.equal(isLicenseActive(license.state, new Date('2027-03-01T00:00:00.000Z')), false);
});
