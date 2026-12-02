const crypto = require('node:crypto');

const FILE_FORMAT = 'mouain-license';
const FILE_VERSION = 1;
const TRIAL_DURATIONS = new Set([1, 3, 7, 15]);
const PLANS = new Set(['trial', 'monthly', 'annual', 'lifetime']);
const HASH_PATTERN = /^[a-f0-9]{64}$/;
const LICENSE_FIELDS = [
  'licenseId',
  'customerId',
  'institution',
  'deviceId',
  'plan',
  'issuedAt',
  'startsAt',
  'expiresAt',
  'maxDevices',
];
const RENEWAL_FIELDS = [
  'licenseId',
  'deviceId',
  'sequence',
  'previousFileHash',
  'previousExpiresAt',
  'issuedAt',
  'extension',
  'expiresAt',
];

function canonicalize(value) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') {
    return JSON.stringify(value);
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonicalize).join(',')}]`;
  }
  if (typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalize(value[key])}`)
      .join(',')}}`;
  }
  throw new Error('Unsupported value in signed data');
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function hasExactFields(value, fields) {
  return isRecord(value) &&
    Object.keys(value).length === fields.length &&
    fields.every((field) => Object.hasOwn(value, field));
}

function parseIsoDate(value, field) {
  if (typeof value !== 'string') throw new Error(`${field} must be an ISO timestamp`);
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString() !== value) {
    throw new Error(`${field} must be a canonical UTC timestamp`);
  }
  return parsed;
}

function addUtcDays(timestamp, days) {
  return new Date(timestamp.getTime() + days * 24 * 60 * 60 * 1000);
}

function addUtcMonths(timestamp, months) {
  const targetMonthIndex = timestamp.getUTCMonth() + months;
  const targetYear = timestamp.getUTCFullYear() + Math.floor(targetMonthIndex / 12);
  const targetMonth = targetMonthIndex % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  return new Date(
    Date.UTC(
      targetYear,
      targetMonth,
      Math.min(timestamp.getUTCDate(), lastDay),
      timestamp.getUTCHours(),
      timestamp.getUTCMinutes(),
      timestamp.getUTCSeconds(),
      timestamp.getUTCMilliseconds()
    )
  );
}

function validateExtension(extension) {
  if (!hasExactFields(extension, ['unit', 'amount'])) {
    throw new Error('extension must contain only unit and amount');
  }
  const bounds = { day: 3650, month: 120, year: 50 };
  if (
    !Object.hasOwn(bounds, extension.unit) ||
    !Number.isInteger(extension.amount) ||
    extension.amount < 1 ||
    extension.amount > bounds[extension.unit]
  ) {
    throw new Error('Unsupported renewal extension');
  }
}

function calculateRenewalExpiry(previousExpiresAt, issuedAt, extension) {
  const previous = parseIsoDate(previousExpiresAt, 'previousExpiresAt');
  const issued = parseIsoDate(issuedAt, 'issuedAt');
  validateExtension(extension);
  const base = previous.getTime() > issued.getTime() ? previous : issued;
  if (extension.unit === 'day') return addUtcDays(base, extension.amount).toISOString();
  const months = extension.unit === 'year' ? extension.amount * 12 : extension.amount;
  return addUtcMonths(base, months).toISOString();
}

function validateLicensePayload(payload) {
  const expectedFields =
    isRecord(payload) && payload.plan === 'trial'
      ? [...LICENSE_FIELDS, 'durationDays']
      : LICENSE_FIELDS;
  if (!hasExactFields(payload, expectedFields)) {
    throw new Error('License payload has missing or unknown fields');
  }
  if (
    typeof payload.licenseId !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(payload.licenseId)
  ) {
    throw new Error('Invalid licenseId');
  }
  for (const [field, maxLength] of [
    ['customerId', 128],
    ['institution', 256],
    ['deviceId', 256],
  ]) {
    if (typeof payload[field] !== 'string' || payload[field].trim().length === 0 || payload[field].length > maxLength) {
      throw new Error(`Invalid ${field}`);
    }
  }
  if (!PLANS.has(payload.plan)) throw new Error('Unsupported license plan');
  if (!Number.isInteger(payload.maxDevices) || payload.maxDevices < 1 || payload.maxDevices > 1000) {
    throw new Error('maxDevices must be between 1 and 1000');
  }

  parseIsoDate(payload.issuedAt, 'issuedAt');
  const startsAt = parseIsoDate(payload.startsAt, 'startsAt');

  if (payload.plan === 'lifetime') {
    if (payload.expiresAt !== null) throw new Error('Lifetime licenses must not expire');
    return;
  }

  const expiresAt = parseIsoDate(payload.expiresAt, 'expiresAt');
  if (expiresAt.getTime() <= startsAt.getTime()) throw new Error('expiresAt must follow startsAt');

  let expectedExpiry;
  if (payload.plan === 'trial') {
    if (!TRIAL_DURATIONS.has(payload.durationDays)) {
      throw new Error('Trial duration must be 1, 3, 7, or 15 days');
    }
    expectedExpiry = addUtcDays(startsAt, payload.durationDays);
  } else {
    if (Object.hasOwn(payload, 'durationDays')) throw new Error('durationDays is only valid for trials');
    expectedExpiry = addUtcMonths(startsAt, payload.plan === 'annual' ? 12 : 1);
  }
  if (expiresAt.getTime() !== expectedExpiry.getTime()) {
    throw new Error('expiresAt does not match the signed license term');
  }
}

function validateRenewalPayload(payload) {
  if (!hasExactFields(payload, RENEWAL_FIELDS)) {
    throw new Error('Renewal payload has missing or unknown fields');
  }
  if (typeof payload.licenseId !== 'string' || payload.licenseId.length === 0) {
    throw new Error('Invalid renewal licenseId');
  }
  if (typeof payload.deviceId !== 'string' || payload.deviceId.length === 0) {
    throw new Error('Invalid renewal deviceId');
  }
  if (!Number.isSafeInteger(payload.sequence) || payload.sequence < 1) {
    throw new Error('Renewal sequence must be a positive integer');
  }
  if (typeof payload.previousFileHash !== 'string' || !HASH_PATTERN.test(payload.previousFileHash)) {
    throw new Error('Invalid previousFileHash');
  }
  parseIsoDate(payload.previousExpiresAt, 'previousExpiresAt');
  parseIsoDate(payload.issuedAt, 'issuedAt');
  validateExtension(payload.extension);

  const expiresAt = parseIsoDate(payload.expiresAt, 'expiresAt');
  const expectedExpiry = calculateRenewalExpiry(
    payload.previousExpiresAt,
    payload.issuedAt,
    payload.extension
  );
  if (expiresAt.toISOString() !== expectedExpiry) {
    throw new Error('Renewal expiration does not match its signed extension');
  }
  if (expiresAt.getTime() <= new Date(payload.previousExpiresAt).getTime()) {
    throw new Error('Renewal must not shorten the subscription');
  }
}

function createLicensePayload(options) {
  const issuedAt = options.issuedAt || new Date().toISOString();
  const startsAt = options.startsAt || issuedAt;
  const payload = {
    licenseId: options.licenseId || crypto.randomUUID(),
    customerId: options.customerId,
    institution: options.institution,
    deviceId: options.deviceId,
    plan: options.plan,
    issuedAt,
    startsAt,
    expiresAt: null,
    maxDevices: options.maxDevices,
  };

  if (payload.plan === 'trial') {
    payload.durationDays = options.durationDays;
    payload.expiresAt = addUtcDays(
      parseIsoDate(startsAt, 'startsAt'),
      options.durationDays
    ).toISOString();
  } else if (payload.plan === 'monthly') {
    payload.expiresAt = addUtcMonths(parseIsoDate(startsAt, 'startsAt'), 1).toISOString();
  } else if (payload.plan === 'annual') {
    payload.expiresAt = addUtcMonths(parseIsoDate(startsAt, 'startsAt'), 12).toISOString();
  }

  validateLicensePayload(payload);
  return payload;
}

function createRenewalPayload(state, issuedAt, extension) {
  const payload = {
    licenseId: state.licenseId,
    deviceId: state.deviceId,
    sequence: state.renewalSequence + 1,
    previousFileHash: state.chainHeadHash,
    previousExpiresAt: state.expiresAt,
    issuedAt,
    extension: { unit: extension.unit, amount: extension.amount },
    expiresAt: calculateRenewalExpiry(state.expiresAt, issuedAt, extension),
  };
  validateRenewalPayload(payload);
  return payload;
}

function signEnvelope(type, payload, privateKey) {
  if (type === 'LICENSE') validateLicensePayload(payload);
  else if (type === 'RENEWAL') validateRenewalPayload(payload);
  else throw new Error('Unsupported signed file type');

  const body = { format: FILE_FORMAT, version: FILE_VERSION, type, payload };
  const signature = crypto
    .sign(null, Buffer.from(canonicalize(body)), privateKey)
    .toString('base64url');
  return `${JSON.stringify({ ...body, signature }, null, 2)}\n`;
}

function hashEnvelope(envelope) {
  return crypto.createHash('sha256').update(canonicalize(envelope)).digest('hex');
}

function verifyEnvelope(fileContent, publicKey, expectedType) {
  try {
    const envelope = Buffer.isBuffer(fileContent)
      ? JSON.parse(fileContent.toString('utf8'))
      : typeof fileContent === 'string'
        ? JSON.parse(fileContent)
        : fileContent;
    const expectedFields = ['format', 'version', 'type', 'payload', 'signature'];
    if (!hasExactFields(envelope, expectedFields)) throw new Error('Invalid signed file structure');
    if (envelope.format !== FILE_FORMAT || envelope.version !== FILE_VERSION) {
      throw new Error('Unsupported signed file format');
    }
    if (!['LICENSE', 'RENEWAL'].includes(envelope.type)) {
      throw new Error('Unsupported signed file type');
    }
    if (expectedType && envelope.type !== expectedType) throw new Error('Unexpected signed file type');
    if (typeof envelope.signature !== 'string' || !/^[A-Za-z0-9_-]+$/.test(envelope.signature)) {
      throw new Error('Invalid signature encoding');
    }

    if (envelope.type === 'LICENSE') validateLicensePayload(envelope.payload);
    else validateRenewalPayload(envelope.payload);

    const signature = Buffer.from(envelope.signature, 'base64url');
    if (signature.length !== 64 || signature.toString('base64url') !== envelope.signature) {
      throw new Error('Invalid Ed25519 signature length or encoding');
    }
    const { signature: _signature, ...body } = envelope;
    if (!crypto.verify(null, Buffer.from(canonicalize(body)), publicKey, signature)) {
      throw new Error('Digital signature verification failed');
    }
    return { valid: true, envelope, fileHash: hashEnvelope(envelope) };
  } catch (error) {
    return {
      valid: false,
      reason: error instanceof Error ? error.message : 'Invalid signed file',
    };
  }
}

function activateLicense(fileContent, publicKey, expectedDeviceId, now = new Date()) {
  const verified = verifyEnvelope(fileContent, publicKey, 'LICENSE');
  if (!verified.valid) return verified;
  const payload = verified.envelope.payload;
  if (payload.deviceId !== expectedDeviceId) {
    return { valid: false, reason: 'License belongs to a different device' };
  }
  const currentTime = now instanceof Date ? now : new Date(now);
  if (!Number.isFinite(currentTime.getTime())) {
    return { valid: false, reason: 'Invalid current time' };
  }
  return {
    valid: true,
    state: {
      ...payload,
      renewalSequence: 0,
      chainHeadHash: verified.fileHash,
      lastRenewalAt: null,
      lastSeenAt: currentTime.toISOString(),
    },
  };
}

function applyRenewal(state, fileContent, publicKey, expectedDeviceId, now = new Date()) {
  const verified = verifyEnvelope(fileContent, publicKey, 'RENEWAL');
  if (!verified.valid) return verified;
  const payload = verified.envelope.payload;
  if (state.deviceId !== expectedDeviceId || payload.deviceId !== expectedDeviceId) {
    return { valid: false, reason: 'Renewal belongs to a different device' };
  }
  if (state.licenseId !== payload.licenseId) {
    return { valid: false, reason: 'Renewal belongs to a different license' };
  }
  if (state.plan === 'lifetime') {
    return { valid: false, reason: 'Lifetime licenses cannot be renewed' };
  }
  if (payload.sequence !== state.renewalSequence + 1) {
    return { valid: false, reason: 'Renewal sequence is not the next expected sequence' };
  }
  if (payload.previousFileHash !== state.chainHeadHash) {
    return { valid: false, reason: 'Renewal chain does not match the installed license history' };
  }
  if (payload.previousExpiresAt !== state.expiresAt) {
    return { valid: false, reason: 'Renewal was issued for a different expiration date' };
  }
  const currentTime = now instanceof Date ? now : new Date(now);
  if (!Number.isFinite(currentTime.getTime())) {
    return { valid: false, reason: 'Invalid current time' };
  }

  return {
    valid: true,
    state: {
      ...state,
      expiresAt: payload.expiresAt,
      renewalSequence: payload.sequence,
      chainHeadHash: verified.fileHash,
      lastRenewalAt: payload.issuedAt,
      lastSeenAt: currentTime.toISOString(),
    },
  };
}

function isLicenseActive(state, now = new Date()) {
  const currentTime = now instanceof Date ? now.getTime() : new Date(now).getTime();
  if (!Number.isFinite(currentTime)) return false;
  const startsAt = new Date(state.startsAt).getTime();
  if (!Number.isFinite(startsAt) || currentTime < startsAt) return false;
  if (state.plan === 'lifetime') return state.expiresAt === null;
  const expiresAt = new Date(state.expiresAt).getTime();
  return Number.isFinite(expiresAt) && currentTime < expiresAt;
}

module.exports = {
  FILE_FORMAT,
  FILE_VERSION,
  activateLicense,
  applyRenewal,
  calculateRenewalExpiry,
  createLicensePayload,
  createRenewalPayload,
  isLicenseActive,
  signEnvelope,
  verifyEnvelope,
};
