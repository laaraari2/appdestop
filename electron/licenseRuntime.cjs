const crypto = require('node:crypto');
const {
  activateLicense,
  applyRenewal,
  verifyEnvelope,
} = require('./licenseProtocol.cjs');

const LEGACY_PLANS = new Set(['trial_once', 'two_months', 'one_year']);
const GRACE_DURATION_MS = 90 * 24 * 60 * 60 * 1000;
const TRIAL_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days automatic trial
const CLOCK_ROLLBACK_TOLERANCE_MS = 5 * 60 * 1000;

function createTrialRecord(now = new Date()) {
  const startedAt = now instanceof Date ? now : new Date(now);
  if (!Number.isFinite(startedAt.getTime())) throw new Error('Invalid trial start time.');
  return {
    version: 1,
    startedAt: startedAt.toISOString(),
    expiresAt: new Date(startedAt.getTime() + TRIAL_DURATION_MS).toISOString(),
    lastTrustedAt: startedAt.toISOString(),
  };
}

function createEmptyLicenseLedger() {
  return { version: 1, trialUsedOnDevice: false, current: null };
}

function createLegacyGraceRecord(legacyRecord, now = new Date()) {
  if (
    !legacyRecord ||
    typeof legacyRecord !== 'object' ||
    !LEGACY_PLANS.has(legacyRecord.plan) ||
    typeof legacyRecord.hwid !== 'string' ||
    typeof legacyRecord.issuedAt !== 'string' ||
    typeof legacyRecord.expiresAt !== 'string' ||
    typeof legacyRecord.licenseCode !== 'string'
  ) {
    return null;
  }
  const startedAt = now instanceof Date ? now : new Date(now);
  if (!Number.isFinite(startedAt.getTime())) throw new Error('Invalid transition start time.');
  return {
    version: 1,
    startedAt: startedAt.toISOString(),
    expiresAt: new Date(startedAt.getTime() + GRACE_DURATION_MS).toISOString(),
    lastTrustedAt: startedAt.toISOString(),
    legacyRecordHash: crypto
      .createHash('sha256')
      .update(JSON.stringify(legacyRecord))
      .digest('hex'),
  };
}

function readEnvelope(value) {
  if (!value || typeof value !== 'object') throw new Error('Stored license record is invalid.');
  const envelope = value.licenseEnvelope;
  const serialized = typeof envelope === 'string' ? envelope : JSON.stringify(envelope);
  const parsed = JSON.parse(serialized);
  if (parsed.type !== 'LICENSE') throw new Error('Stored activation file is not a LICENSE.');
  return { envelope: parsed, serialized };
}

function getLicenseStatus(ledger, graceRecord, deviceId, publicKeyPem, now = new Date(), trialRecord = null) {
  const currentTime = now instanceof Date ? now : new Date(now);
  if (!Number.isFinite(currentTime.getTime())) throw new Error('Invalid current time.');
  const nowIso = currentTime.toISOString();

  if (ledger?.current) {
    // ── Handle activation code license ──
    if (ledger.current.activationCode) {
      const { verifyProductKey } = require('./activationCode.cjs');
      const verified = verifyProductKey(ledger.current.activationCode);
      if (!verified.valid) {
        return {
          ledger,
          graceRecord,
          state: {
            status: 'invalid',
            deviceId,
            licenseId: ledger.current.licenseId ?? null,
            institution: ledger.current.institution ?? null,
            plan: ledger.current.plan ?? null,
            issuedAt: ledger.current.issuedAt ?? null,
            startsAt: ledger.current.startsAt ?? null,
            expiresAt: ledger.current.expiresAt ?? null,
            renewalSequence: 0,
            maxDevices: 1,
            signatureValid: false,
            clockTampered: false,
            graceExpiresAt: null,
            message: 'كود التفعيل غير صالح.',
          },
        };
      }

      // Hardware Lock check:
      if (ledger.current.deviceId && ledger.current.deviceId !== deviceId) {
        return {
          ledger,
          graceRecord,
          state: {
            status: 'device_mismatch',
            deviceId,
            licenseId: ledger.current.licenseId ?? null,
            institution: ledger.current.institution ?? null,
            plan: ledger.current.plan ?? null,
            issuedAt: ledger.current.issuedAt ?? null,
            startsAt: ledger.current.startsAt ?? null,
            expiresAt: ledger.current.expiresAt ?? null,
            renewalSequence: 0,
            maxDevices: 1,
            signatureValid: false,
            clockTampered: false,
            graceExpiresAt: null,
            message: 'هذا الكود تم تفعيله مسبقاً على جهاز آخر ولا يمكن استخدامه على هذا الحاسوب.',
          },
        };
      }

      // Clock rollback check:
      const lastTrustedTime = new Date(ledger.current.lastSeenAt || ledger.current.startsAt).getTime();
      const clockTampered =
        Number.isFinite(lastTrustedTime) &&
        currentTime.getTime() + CLOCK_ROLLBACK_TOLERANCE_MS < lastTrustedTime;

      // Single-use check:
      const isSingleUseExpired = Boolean(ledger.current.singleUse && ledger.current.singleUseExpired);

      // Expiry check:
      const isExpired =
        isSingleUseExpired ||
        (ledger.current.expiresAt !== null &&
          currentTime.getTime() >= new Date(ledger.current.expiresAt).getTime());

      const status = clockTampered
        ? 'clock_tampered'
        : isExpired
        ? 'expired'
        : 'active';

      const updatedLedger = clockTampered
        ? ledger
        : {
            ...ledger,
            current: { ...ledger.current, lastSeenAt: nowIso },
          };

      const daysLeft = ledger.current.expiresAt
        ? Math.max(0, Math.ceil((new Date(ledger.current.expiresAt).getTime() - currentTime.getTime()) / (24 * 60 * 60 * 1000)))
        : null;

      let msg = '';
      if (clockTampered) {
        msg = 'تم رصد تلاعب في تاريخ أو ساعة النظام؛ تم إيقاف التفعيل لحماية البرنامج.';
      } else if (isSingleUseExpired) {
        msg = 'انتهت جلسة التجربة (استخدام لمرة واحدة) وتم قفل الكود نهائياً؛ يرجى إدخال كود جديد لتشغيل البرنامج.';
      } else if (isExpired) {
        msg = 'انتهت صلاحية كود التفعيل الحالي. يرجى إدخال كود جديد لتمديد الاشتراك.';
      } else if (ledger.current.plan === 'lifetime') {
        msg = 'الترخيص دائم مدى الحياة ونشط بالكامل.';
      } else {
        msg = 'الترخيص نشط ومفعّل على هذا الجهاز بالكامل.';
      }

      return {
        ledger: updatedLedger,
        graceRecord,
        state: {
          status,
          deviceId,
          licenseId: ledger.current.licenseId ?? null,
          institution: ledger.current.institution ?? 'المؤسسة التعليمية',
          plan: ledger.current.plan ?? verified.plan.plan,
          issuedAt: ledger.current.issuedAt ?? null,
          startsAt: ledger.current.startsAt ?? null,
          expiresAt: ledger.current.expiresAt ?? null,
          renewalSequence: ledger.current.renewalSequence ?? 0,
          maxDevices: 1,
          signatureValid: !clockTampered && !isExpired,
          clockTampered,
          graceExpiresAt: null,
          message: msg,
        },
      };
    }

    if (typeof publicKeyPem !== 'string' || !publicKeyPem.includes('BEGIN PUBLIC KEY')) {
      return {
        ledger,
        graceRecord,
        state: {
          status: 'unconfigured',
          deviceId,
          licenseId: ledger.current.licenseId ?? null,
          institution: ledger.current.institution ?? null,
          plan: ledger.current.plan ?? null,
          issuedAt: ledger.current.issuedAt ?? null,
          startsAt: ledger.current.startsAt ?? null,
          expiresAt: ledger.current.expiresAt ?? null,
          renewalSequence: ledger.current.renewalSequence ?? 0,
          maxDevices: ledger.current.maxDevices ?? 1,
          signatureValid: false,
          clockTampered: false,
          graceExpiresAt: null,
          message: 'مفتاح التحقق العام غير مهيأ في نسخة التطبيق.',
        },
      };
    }

    try {
      const { envelope, serialized } = readEnvelope(ledger.current);
      const verified = verifyEnvelope(serialized, publicKeyPem, 'LICENSE');
      if (!verified.valid || verified.fileHash !== ledger.current.licenseFileHash) {
        throw new Error(verified.reason || 'Stored license fingerprint does not match.');
      }
      const payload = envelope.payload;
      if (
        ledger.current.licenseId !== payload.licenseId ||
        ledger.current.deviceId !== payload.deviceId ||
        ledger.current.plan !== payload.plan
      ) {
        throw new Error('Stored license metadata does not match its signed payload.');
      }
      if (payload.deviceId !== deviceId) {
        return {
          ledger,
          graceRecord,
          state: publicState(payload, ledger.current, deviceId, 'device_mismatch', false, false),
        };
      }

      const lastTrustedTime = new Date(ledger.current.lastSeenAt).getTime();
      const clockTampered =
        Number.isFinite(lastTrustedTime) &&
        currentTime.getTime() + CLOCK_ROLLBACK_TOLERANCE_MS < lastTrustedTime;
      const updatedLedger = clockTampered
        ? ledger
        : {
            ...ledger,
            current: { ...ledger.current, lastSeenAt: nowIso },
          };
      const status = clockTampered
        ? 'clock_tampered'
        : currentTime.getTime() < new Date(payload.startsAt).getTime()
          ? 'not_started'
          : payload.expiresAt !== null && currentTime.getTime() >= new Date(ledger.current.expiresAt).getTime()
            ? 'expired'
            : 'active';
      return {
        ledger: updatedLedger,
        graceRecord,
        state: publicState(payload, ledger.current, deviceId, status, true, clockTampered),
      };
    } catch (error) {
      return {
        ledger,
        graceRecord,
        state: {
          status: 'invalid',
          deviceId,
          licenseId: ledger.current.licenseId ?? null,
          institution: ledger.current.institution ?? null,
          plan: ledger.current.plan ?? null,
          issuedAt: ledger.current.issuedAt ?? null,
          startsAt: ledger.current.startsAt ?? null,
          expiresAt: ledger.current.expiresAt ?? null,
          renewalSequence: ledger.current.renewalSequence ?? 0,
          maxDevices: ledger.current.maxDevices ?? 1,
          signatureValid: false,
          clockTampered: false,
          graceExpiresAt: null,
          message: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }

  // If a trial record was explicitly initialized
  if (trialRecord) {
    const trialExpiresAt = new Date(trialRecord.expiresAt).getTime();
    const trialLastTrustedTime = new Date(trialRecord.lastTrustedAt).getTime();
    const trialClockTampered =
      Number.isFinite(trialLastTrustedTime) &&
      currentTime.getTime() + CLOCK_ROLLBACK_TOLERANCE_MS < trialLastTrustedTime;

    const updatedTrial =
      trialClockTampered || !Number.isFinite(trialExpiresAt)
        ? trialRecord
        : { ...trialRecord, lastTrustedAt: nowIso };

    const isTrialExpired = currentTime.getTime() >= trialExpiresAt;
    const trialStatus = trialClockTampered ? 'clock_tampered' : isTrialExpired ? 'expired' : 'trial';
    const daysLeft = Math.max(0, Math.ceil((trialExpiresAt - currentTime.getTime()) / (24 * 60 * 60 * 1000)));

    return {
      ledger: ledger ?? createEmptyLicenseLedger(),
      graceRecord: null,
      trialRecord: updatedTrial,
      state: {
        status: trialStatus,
        deviceId,
        licenseId: null,
        institution: null,
        plan: 'trial',
        issuedAt: trialRecord.startedAt,
        startsAt: trialRecord.startedAt,
        expiresAt: trialRecord.expiresAt,
        renewalSequence: 0,
        maxDevices: 1,
        signatureValid: !trialClockTampered && !isTrialExpired,
        clockTampered: trialClockTampered,
        graceExpiresAt: null,
        message: trialClockTampered
          ? 'تم رصد تراجع في ساعة النظام؛ تم إيقاف النسخة التجريبية لحماية الترخيص.'
          : isTrialExpired
          ? 'انتهت الفترة التجريبية. يرجى إدخال كود التفعيل لتشغيل البرنامج.'
          : `نسخة تجريبية تعمل بكامل الصلاحيات — متبقي ${daysLeft} ${daysLeft === 1 ? 'يوم' : daysLeft === 2 ? 'يومان' : 'أيام'}.`,
      },
    };
  }

  // Initial clean installation: prompt for activation code
  return {
    ledger: ledger ?? createEmptyLicenseLedger(),
    graceRecord: null,
    trialRecord: null,
    state: {
      status: 'unactivated',
      deviceId,
      licenseId: null,
      institution: null,
      plan: null,
      issuedAt: null,
      startsAt: null,
      expiresAt: null,
      renewalSequence: 0,
      maxDevices: 1,
      signatureValid: false,
      clockTampered: false,
      graceExpiresAt: null,
      message: 'البرنامج غير مفعّل. يرجى إدخال كود التفعيل لتشغيل البرنامج.',
    },
  };
}

function publicState(payload, stored, deviceId, status, signatureValid, clockTampered) {
  return {
    status,
    deviceId,
    licenseId: payload.licenseId,
    institution: payload.institution,
    plan: payload.plan,
    issuedAt: payload.issuedAt,
    startsAt: payload.startsAt,
    expiresAt: stored.expiresAt,
    renewalSequence: stored.renewalSequence,
    maxDevices: payload.maxDevices,
    signatureValid,
    clockTampered,
    graceExpiresAt: null,
    message: clockTampered
      ? 'تم رصد تراجع في ساعة النظام؛ لم يتم تحديث آخر وقت موثوق.'
      : status === 'device_mismatch'
        ? 'معرف الجهاز الحالي لا يطابق الجهاز المرتبط بالترخيص؛ اطلب إعادة ربط إدارية.'
        : status === 'expired'
          ? 'انتهت صلاحية الترخيص؛ استورد ملف تجديد موقعاً.'
          : status === 'not_started'
            ? 'لم يحن تاريخ بداية الترخيص بعد.'
            : '',
  };
}

function activateSignedLicense(ledger, fileContent, publicKeyPem, deviceId, now = new Date()) {
  const currentLedger = ledger ?? createEmptyLicenseLedger();
  const activation = activateLicense(fileContent, publicKeyPem, deviceId, now);
  if (!activation.valid) throw new Error(activation.reason || 'License activation failed.');
  const payload = activation.state;
  const verified = verifyEnvelope(fileContent, publicKeyPem, 'LICENSE');

  if (payload.plan === 'trial' && currentLedger.trialUsedOnDevice) {
    const currentLicenseId = currentLedger.current?.licenseId;
    if (currentLicenseId !== payload.licenseId) {
      throw new Error('A trial license has already been used on this device.');
    }
  }

  if (currentLedger.current) {
    const current = currentLedger.current;
    const differentLicense = current.licenseId !== payload.licenseId;
    const priorExpiry = current.expiresAt === null ? Number.POSITIVE_INFINITY : new Date(current.expiresAt).getTime();
    const currentTime = now instanceof Date ? now.getTime() : new Date(now).getTime();
    const currentStillValid =
      current.deviceId === deviceId &&
      (current.expiresAt === null || (Number.isFinite(priorExpiry) && currentTime < priorExpiry));
    if (differentLicense && currentStillValid) {
      throw new Error('An active license is already installed; use its signed renewal file.');
    }
    if (
      !differentLicense &&
      current.expiresAt !== null &&
      payload.expiresAt !== null &&
      new Date(payload.expiresAt).getTime() < new Date(current.expiresAt).getTime()
    ) {
      throw new Error('This activation file would shorten the installed license.');
    }
  }

  return {
    ...currentLedger,
    current: {
      ...activation.state,
      licenseEnvelope: verified.envelope,
      licenseFileHash: verified.fileHash,
    },
    trialUsedOnDevice: currentLedger.trialUsedOnDevice || payload.plan === 'trial',
  };
}

function applySignedRenewal(ledger, fileContent, publicKeyPem, deviceId, now = new Date()) {
  if (!ledger?.current) throw new Error('No signed license is installed.');
  const { envelope, serialized } = readEnvelope(ledger.current);
  const verifiedLicense = verifyEnvelope(serialized, publicKeyPem, 'LICENSE');
  if (!verifiedLicense.valid || verifiedLicense.fileHash !== ledger.current.licenseFileHash) {
    throw new Error(verifiedLicense.reason || 'Installed license record is invalid.');
  }
  if (ledger.current.plan === 'trial' || ledger.current.plan === 'lifetime') {
    throw new Error('This license plan cannot be renewed.');
  }
  const currentTime = now instanceof Date ? now : new Date(now);
  const lastTrustedTime = new Date(ledger.current.lastSeenAt).getTime();
  if (
    Number.isFinite(lastTrustedTime) &&
    currentTime.getTime() + CLOCK_ROLLBACK_TOLERANCE_MS < lastTrustedTime
  ) {
    throw new Error('System clock rollback detected; renewal import is blocked.');
  }
  const currentState = {
    ...envelope.payload,
    expiresAt: ledger.current.expiresAt,
    renewalSequence: ledger.current.renewalSequence,
    chainHeadHash: ledger.current.chainHeadHash,
    lastSeenAt: ledger.current.lastSeenAt,
  };
  const renewal = applyRenewal(currentState, fileContent, publicKeyPem, deviceId, currentTime);
  if (!renewal.valid) throw new Error(renewal.reason || 'Renewal failed.');
  const verifiedRenewal = verifyEnvelope(fileContent, publicKeyPem, 'RENEWAL');
  return {
    ...ledger,
    current: {
      ...ledger.current,
      expiresAt: renewal.state.expiresAt,
      renewalSequence: renewal.state.renewalSequence,
      chainHeadHash: verifiedRenewal.fileHash,
      lastRenewalAt: renewal.state.lastRenewalAt,
      lastSeenAt: renewal.state.lastSeenAt,
    },
  };
}

module.exports = {
  activateSignedLicense,
  applySignedRenewal,
  createEmptyLicenseLedger,
  createLegacyGraceRecord,
  createTrialRecord,
  getLicenseStatus,
};
