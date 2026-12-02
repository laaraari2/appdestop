/**
 * Application Build Edition Configuration:
 * - 'basic': الباقة الأولى (الأساسية) - بدون سجل اتصال، الأنشطة بدون تعديل، التتبع بدون طباعة/تصدير/حذف، السلوك إجراءات وطباعة غير مفعلة، بدون واتساب.
 * - 'pro': الباقة الثانية (الاحترافية الشاملة) - تفعيل كامل لكافة الميزات والواتساب الصامت ومشغل الصوت.
 */
export type AppEditionTier = 'basic' | 'pro';

// Active build tier (switch between 'basic' and 'pro' per build):
export const CURRENT_TIER: AppEditionTier = ('pro' as AppEditionTier);

export const FEATURES = {
  // 1. Parent Contact Register (سجل الاتصال بالآباء)
  parentContact: CURRENT_TIER === 'pro',

  // 2. School Activities (الأنشطة المدرسية)
  activitiesEdit: CURRENT_TIER === 'pro', // basic: view only, no edit/add
  activitiesPrintExport: CURRENT_TIER === 'pro', // basic: no print register, no single report print, no excel export

  // 3. Student Tracking (التتبع التربوي للتلميذ)
  trackingPrint: CURRENT_TIER === 'pro',  // basic: no print
  trackingExport: CURRENT_TIER === 'pro', // basic: no excel export
  trackingDelete: CURRENT_TIER === 'pro', // basic: no delete
  trackingEdit: CURRENT_TIER === 'pro',   // basic: view only, no edit marks/support/add subjects

  // 4. Behavior Register (سجل السلوك والمواظبة)
  behaviorActions: CURRENT_TIER === 'pro', // basic: procedures/actions disabled
  behaviorPrint: CURRENT_TIER === 'pro',   // basic: print disabled

  // 5. School Councils (مجالس المؤسسة)
  councilsEdit: CURRENT_TIER === 'pro', // basic: view only, no add/edit/delete meetings or members
  councilsPrintExport: CURRENT_TIER === 'pro', // basic: no PV print, no excel export

  // 6. WhatsApp Background Automation & Voice Notes (الواتساب التلقائي والأوديو)
  whatsappAutomation: CURRENT_TIER === 'pro',
};

export const EXCEL_PROTECTION_ENABLED = true;
export const EXCEL_PROTECTION_PASSWORD = '1234';
export const EXCEL_PROTECTION_PASSWORD_HASH = 'CC3D';
