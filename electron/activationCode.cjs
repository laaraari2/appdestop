const crypto = require('crypto');

// Master HMAC Secret Key for offline activation code generation & validation
const MASTER_SECRET = 'MOUAIN_EDU_SECRET_KEY_v2_OFFLINE_ACTIVATION_2026';

const PLANS = {
  '1': { code: '1', plan: 'trial_once', nameAr: 'تجربة مرة واحدة (جلسة واحدة)', nameFr: 'Essai session unique', durationDays: 1, singleUse: true },
  '3': { code: '3', plan: 'trial_3d', nameAr: 'تجربة 3 أيام', nameFr: 'Essai 3 jours', durationDays: 3, singleUse: false },
  '7': { code: '7', plan: 'trial_7d', nameAr: 'تجربة 7 أيام', nameFr: 'Essai 7 jours', durationDays: 7, singleUse: false },
  'M': { code: 'M', plan: 'monthly', nameAr: 'اشتراك شهري (30 يوماً)', nameFr: 'Abonnement mensuel (30 jours)', durationDays: 30, singleUse: false },
  'Y': { code: 'Y', plan: 'annual', nameAr: 'الموسم الدراسي 2026/2027 (ينتهي في 30 يونيو 2027)', nameFr: 'Année scolaire 2026/2027 (Jusqu\'au 30 Juin 2027)', fixedExpiry: '2027-06-30T23:59:59.999Z', durationDays: 365, singleUse: false },
  'S': { code: 'S', plan: 'annual', nameAr: 'الموسم الدراسي 2026/2027 (ينتهي في 30 يونيو 2027)', nameFr: 'Année scolaire 2026/2027 (Jusqu\'au 30 Juin 2027)', fixedExpiry: '2027-06-30T23:59:59.999Z', singleUse: false },
  'L': { code: 'L', plan: 'lifetime', nameAr: 'ترخيص دائم مدى الحياة', nameFr: 'Licence à vie (Illimitée)', durationDays: 36500, singleUse: false },
};

// Crockford Base32 alphabet: excludes I, L, O, U to avoid user typing errors
const BASE32_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function bytesToBase32(buf) {
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < buf.length; i++) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function base32ToBytes(str) {
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(str[i]);
    if (idx === -1) throw new Error('رمز غير صالح في الكود');
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/**
 * Generate a cryptographically signed product key
 * @param {string} planCode - '1' | '3' | '7' | 'M' | 'Y' | 'L'
 * @returns {string} Formatted code like EDU-M-XXXX-XXXX-XXXX-XXXX
 */
function generateProductKey(planCode) {
  const meta = PLANS[planCode];
  if (!meta) throw new Error(`خطة ترخيص غير معروفة: ${planCode}`);

  const nonce = crypto.randomBytes(4); // 32-bit random entropy
  const nowDays = Math.floor(Date.now() / (24 * 60 * 60 * 1000));
  const dateBuf = Buffer.alloc(2);
  dateBuf.writeUInt16BE(nowDays & 0xFFFF, 0);

  // 1 byte plan + 4 bytes nonce + 2 bytes date = 7 bytes payload
  const payload = Buffer.concat([Buffer.from([planCode.charCodeAt(0)]), nonce, dateBuf]);

  // HMAC-SHA256 signature, take first 8 bytes (64 bits)
  const hmac = crypto.createHmac('sha256', MASTER_SECRET).update(payload).digest();
  const signature = hmac.subarray(0, 8);

  // Total 15 bytes = exactly 24 Base32 characters
  const rawBytes = Buffer.concat([payload, signature]);
  const b32 = bytesToBase32(rawBytes);

  // Format as: EDU-[Plan]-XXXX-XXXX-XXXX-XXXX-XXXX
  return `EDU-${planCode}-${b32.slice(0, 4)}-${b32.slice(4, 8)}-${b32.slice(8, 12)}-${b32.slice(12, 16)}-${b32.slice(16, 20)}-${b32.slice(20, 24)}`;
}

/**
 * Verify and parse a product key
 * @param {string} code - Activation code string entered by user
 * @returns {{ valid: boolean, plan?: object, error?: string, rawCode?: string }}
 */
function verifyProductKey(code) {
  if (!code || typeof code !== 'string') {
    return { valid: false, error: 'يرجى إدخال كود التفعيل.' };
  }

  // Normalize: remove dashes, spaces, and make uppercase
  const cleaned = code.trim().replace(/[-\s]/g, '').toUpperCase();
  if (!cleaned.startsWith('EDU')) {
    return { valid: false, error: 'صيغة كود التفعيل غير صحيحة (يجب أن يبدأ بـ EDU).' };
  }

  const rest = cleaned.slice(3); // after 'EDU'
  if (rest.length !== 25) { // 1 char plan + 24 chars b32 = 25
    return { valid: false, error: 'طول كود التفعيل غير صحيح.' };
  }

  const planCode = rest[0];
  const meta = PLANS[planCode];
  if (!meta) {
    return { valid: false, error: 'رمز نوع الاشتراك في الكود غير معروف.' };
  }

  const b32Payload = rest.slice(1);
  let rawBytes;
  try {
    rawBytes = base32ToBytes(b32Payload);
  } catch (e) {
    return { valid: false, error: 'كود التفعيل يحتوي على رموز غير صالحة.' };
  }

  if (rawBytes.length !== 15) {
    return { valid: false, error: 'بيانات الكود غير مكتملة.' };
  }

  const payload = rawBytes.subarray(0, 7);
  const signature = rawBytes.subarray(7, 15);

  const expectedHmac = crypto.createHmac('sha256', MASTER_SECRET).update(payload).digest().subarray(0, 8);

  if (!crypto.timingSafeEqual(signature, expectedHmac)) {
    return { valid: false, error: 'كود التفعيل غير صحيح أو تم تعديله.' };
  }

  return {
    valid: true,
    plan: meta,
    rawCode: code.trim(),
  };
}

module.exports = {
  PLANS,
  generateProductKey,
  verifyProductKey,
};
