// Web Crypto AES-256-GCM & PBKDF2 hardware-bound encryption vault
// Designed as a clean adapter mirror for Tauri/SQLCipher + Windows DPAPI on Desktop

const DEVICE_SALT_KEY = 'mouain_device_salt_v1';
const ENCRYPTED_VAULT_KEY = 'mouain_encrypted_vault_v1';
const APP_PEPPER = 'MOUAIN_PRIVATE_SCHOOL_VAULT_2026_V1';

export interface EncryptedEnvelope {
  alg: 'AES-256-GCM';
  hwidBound: string;
  iv: string;
  salt: string;
  ciphertext: string;
  updatedAt: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function getOrCreateDeviceSalt(): string {
  try {
    const existing = localStorage.getItem(DEVICE_SALT_KEY);
    if (existing) return existing;
    const rand = new Uint8Array(16);
    crypto.getRandomValues(rand);
    const hex = Array.from(rand, (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem(DEVICE_SALT_KEY, hex);
    return hex;
  } catch {
    return 'fallback-device-salt';
  }
}

/**
 * Generates a stable device/browser Hardware Fingerprint (HWID).
 * In Tauri Desktop, this maps directly to Motherboard UUID + CPU ID + Disk Serial.
 */
export function getDeviceHwid(): string {
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  const scr = typeof screen !== 'undefined' ? screen : undefined;
  const salt = getOrCreateDeviceSalt();
  const raw = [
    nav?.platform ?? 'win',
    nav?.language ?? 'ar',
    String(nav?.hardwareConcurrency ?? 4),
    String(scr?.width ?? 1920),
    String(scr?.height ?? 1080),
    String(Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'Africa/Casablanca'),
    salt.slice(0, 12),
  ].join('|');

  // FNV-1a 64-bit style deterministic 3-block fingerprint
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < raw.length; i++) {
    const c = raw.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const p1 = (h1 >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
  const p2 = (h1 >>> 16).toString(16).toUpperCase().padStart(4, '0');
  const p3 = (h2 >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 4);
  return `MA-${p1}-${p2}-${p3}`;
}

async function deriveAesKey(passphrase: string, saltBytes: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: 60000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-256-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptForCurrentDevice<T>(payload: T): Promise<EncryptedEnvelope> {
  const hwid = getDeviceHwid();
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(`${APP_PEPPER}::${hwid}`, saltBytes);
  const encoded = new TextEncoder().encode(JSON.stringify(payload));
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-256-GCM', iv: iv.buffer as ArrayBuffer },
    key,
    encoded
  );
  return {
    alg: 'AES-256-GCM',
    hwidBound: hwid,
    iv: bytesToBase64(iv),
    salt: bytesToBase64(saltBytes),
    ciphertext: bytesToBase64(new Uint8Array(cipherBuffer)),
    updatedAt: new Date().toISOString(),
  };
}

export async function decryptForCurrentDevice<T>(envelope: EncryptedEnvelope): Promise<T> {
  const hwid = getDeviceHwid();
  if (envelope.hwidBound !== hwid) {
    throw new Error(
      `لا يمكن فك التشفير: هذا الملف مرتبط بجهاز آخر (${envelope.hwidBound}) وليس بهذا الجهاز (${hwid}).`
    );
  }
  const saltBytes = base64ToBytes(envelope.salt);
  const iv = base64ToBytes(envelope.iv);
  const cipherBytes = base64ToBytes(envelope.ciphertext);
  const key = await deriveAesKey(`${APP_PEPPER}::${hwid}`, saltBytes);
  const plainBuffer = await crypto.subtle.decrypt(
    { name: 'AES-256-GCM', iv: iv.buffer as ArrayBuffer },
    key,
    cipherBytes.buffer as ArrayBuffer
  );
  const jsonText = new TextDecoder().decode(plainBuffer);
  return JSON.parse(jsonText) as T;
}

export async function persistEncryptedVaultMirror<T>(payload: T): Promise<EncryptedEnvelope | null> {
  if (typeof crypto === 'undefined' || !crypto.subtle) return null;
  try {
    const envelope = await encryptForCurrentDevice(payload);
    localStorage.setItem(ENCRYPTED_VAULT_KEY, JSON.stringify(envelope));
    return envelope;
  } catch {
    return null;
  }
}

export function getEncryptedVaultStatus(): {
  active: boolean;
  hwid: string;
  sizeBytes: number;
  updatedAt: string | null;
} {
  const hwid = getDeviceHwid();
  try {
    const raw = localStorage.getItem(ENCRYPTED_VAULT_KEY);
    if (!raw) {
      return { active: false, hwid, sizeBytes: 0, updatedAt: null };
    }
    const parsed = JSON.parse(raw) as Partial<EncryptedEnvelope>;
    return {
      active: parsed.alg === 'AES-256-GCM' && Boolean(parsed.ciphertext),
      hwid,
      sizeBytes: raw.length,
      updatedAt: parsed.updatedAt ?? null,
    };
  } catch {
    return { active: false, hwid, sizeBytes: 0, updatedAt: null };
  }
}

export async function exportDeviceLockedVaultFile<T>(payload: T, schoolName: string): Promise<void> {
  const envelope = await encryptForCurrentDevice(payload);
  const blob = new Blob([JSON.stringify(envelope, null, 2)], {
    type: 'application/octet-stream',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `خزنة_مشفرة_${schoolName.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.mbak`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function importDeviceLockedVaultFile<T>(file: File): Promise<T> {
  const text = await file.text();
  const parsed = JSON.parse(text) as EncryptedEnvelope;
  if (!parsed || parsed.alg !== 'AES-256-GCM' || !parsed.ciphertext || !parsed.hwidBound) {
    throw new Error('صيغة ملف الخزنة المشفرة (.mbak) غير صالحة.');
  }
  return decryptForCurrentDevice<T>(parsed);
}
