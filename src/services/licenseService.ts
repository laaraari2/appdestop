import type { LicensePlan, LicenseState } from '../types/school';

export const PLAN_LABELS: Record<LicensePlan, string> = {
  trial: 'نسخة تجريبية',
  trial_once: 'تجربة مرة واحدة',
  trial_3d: 'تجربة 3 أيام',
  trial_7d: 'تجربة 7 أيام',
  monthly: 'اشتراك شهري',
  annual: 'اشتراك سنوي',
  lifetime: 'ترخيص دائم',
  legacy_grace: 'فترة انتقالية',
};

export function createUnactivatedLicenseState(): LicenseState {
  return {
    deviceId: '',
    licenseId: null,
    institution: null,
    plan: null,
    status: 'unactivated',
    maxDevices: 1,
    issuedAt: null,
    startsAt: null,
    expiresAt: null,
    renewalSequence: 0,
    clockTampered: false,
    signatureValid: false,
    graceExpiresAt: null,
    message: 'جارٍ تحميل حالة الترخيص...',
  };
}

export function getDaysRemaining(license: LicenseState): number {
  if (!license.expiresAt) return 0;
  const diff = new Date(license.expiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (24 * 60 * 60 * 1000)));
}
