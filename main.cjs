const { app, BrowserWindow, ipcMain, shell, dialog, clipboard, safeStorage } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const {
  activateSignedLicense,
  applySignedRenewal,
  createEmptyLicenseLedger,
  createLegacyGraceRecord,
  getLicenseStatus,
} = require('./licenseRuntime.cjs');
const { verifyProductKey, PLANS } = require('./activationCode.cjs');
const dbManager = require('./database.cjs');

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

// Portable Mode Detection:
// 1. electron-builder portable sets process.env.PORTABLE_EXECUTABLE_DIR
// 2. Or a 'data' folder exists next to the executable
// 3. Or a 'portable.flag' file exists next to the executable
const portableExeDir = process.env.PORTABLE_EXECUTABLE_DIR || '';
const currentExeDir = path.dirname(process.execPath);
const hasLocalDataFolder = !isDev && fs.existsSync(path.join(currentExeDir, 'data'));
const hasPortableFlag = !isDev && fs.existsSync(path.join(currentExeDir, 'portable.flag'));
const isPortableMode = Boolean(portableExeDir || hasLocalDataFolder || hasPortableFlag);
const portableBaseDir = portableExeDir || currentExeDir;

// Set standard application name for AppData path: %APPDATA%/الإدارة التربوية
if (app.setName) {
  app.setName('الإدارة التربوية');
} else {
  app.name = 'الإدارة التربوية';
}

let mainWindow = null;

// Determine independent user data and database paths after app is ready
let userDataPath = '';
let databaseDir = '';
let backupsDir = '';
let storeFilePath = '';
let storeFilePathAr = '';
let storeFilePathFr = '';
let currentLanguage = 'ar';
let licenseRuntimeFilePath = '';
let licenseTransitionMarkerPath = '';
let licenseConsumedCodesPath = '';
let licenseRuntimeError = null;
let allowInitialStoreMigration = false;

const LEGACY_LICENSE_KEY = 'mouain_license_state_v1';
const PROTECTED_LICENSE_FORMAT = 'mouain-license-runtime-dpapi-v1';
const MAX_LICENSE_FILE_BYTES = 128 * 1024;

function initPaths() {
  if (!userDataPath) {
    if (isPortableMode) {
      // Store all school files, SQLite database and backups in 'data' right next to the portable executable
      userDataPath = path.join(portableBaseDir, 'data');
      console.log('[Portable Mode] Application school data directory:', userDataPath);
    } else {
      userDataPath = app.getPath('userData');
    }
    databaseDir = path.join(userDataPath, 'database');
    backupsDir = path.join(userDataPath, 'backups');
    storeFilePath = path.join(databaseDir, 'mouain_store.json');
    storeFilePathAr = path.join(databaseDir, 'mouain_store_ar.json');
    storeFilePathFr = path.join(databaseDir, 'mouain_store_fr.json');
    licenseRuntimeFilePath = path.join(userDataPath, 'license-runtime.dpapi.json');
    licenseTransitionMarkerPath = path.join(userDataPath, 'license-transition-checked.json');
    licenseConsumedCodesPath = path.join(userDataPath, '.license_history.dat');

    // If running in Portable mode, check if we should auto-copy existing data from system AppData
    if (isPortableMode) {
      try {
        const appDataRoot = process.env.APPDATA || '';
        if (appDataRoot) {
          const sysDbDir = path.join(appDataRoot, 'الإدارة التربوية', 'database');
          const sysSqlite = path.join(sysDbDir, 'laaraari_database.sqlite');
          const portSqlite = path.join(databaseDir, 'laaraari_database.sqlite');

          if (!fs.existsSync(portSqlite) && fs.existsSync(sysSqlite)) {
            if (!fs.existsSync(databaseDir)) fs.mkdirSync(databaseDir, { recursive: true });
            fs.copyFileSync(sysSqlite, portSqlite);
            console.log('[Portable Mode] Copied existing laaraari_database.sqlite from system AppData to portable storage.');
          }

          const sysStoreAr = path.join(sysDbDir, 'mouain_store_ar.json');
          const portStoreAr = path.join(databaseDir, 'mouain_store_ar.json');
          if (!fs.existsSync(portStoreAr) && fs.existsSync(sysStoreAr)) {
            if (!fs.existsSync(databaseDir)) fs.mkdirSync(databaseDir, { recursive: true });
            fs.copyFileSync(sysStoreAr, portStoreAr);
          }
        }
      } catch (portMigErr) {
        console.warn('[Portable Mode] Initial migration ignored:', portMigErr);
      }
    } else {
      // Installed mode migration from previous AppData folder if new one doesn't have store yet
      try {
        const oldUserDataPath = path.join(path.dirname(userDataPath), 'المعين للحارس العام للخارجية');
        const oldStorePath = path.join(oldUserDataPath, 'database', 'mouain_store.json');
        if (!fs.existsSync(storeFilePath) && fs.existsSync(oldStorePath)) {
          if (!fs.existsSync(databaseDir)) fs.mkdirSync(databaseDir, { recursive: true });
          fs.copyFileSync(oldStorePath, storeFilePath);
        }
      } catch (migErr) {
        console.warn('Migration from old directory ignored:', migErr);
      }
    }

    // Auto-migrate single mouain_store.json to mouain_store_ar.json if ar doesn't exist
    try {
      if (!fs.existsSync(storeFilePathAr) && fs.existsSync(storeFilePath)) {
        fs.copyFileSync(storeFilePath, storeFilePathAr);
      }
    } catch (e) {
      console.warn('Migration to mouain_store_ar.json ignored:', e);
    }
  }
}

function getActiveStoreFilePath(lang = currentLanguage) {
  initPaths();
  return lang === 'fr' ? storeFilePathFr : storeFilePathAr;
}

// Ensure storage directories exist
function ensureDirectories() {
  initPaths();
  try {
    if (!fs.existsSync(databaseDir)) {
      fs.mkdirSync(databaseDir, { recursive: true });
    }
    if (!fs.existsSync(backupsDir)) {
      fs.mkdirSync(backupsDir, { recursive: true });
    }
  } catch (err) {
    console.error('Error creating app data directories:', err);
  }
}

// Memory cache of store and SQLite database instance
let memoryStore = {};
let sqliteDb = null;

function getSqlite() {
  if (!sqliteDb) {
    sqliteDb = dbManager.getDbInstance();
  }
  return sqliteDb;
}

function loadStoreFromDisk(lang = currentLanguage) {
  ensureDirectories();
  const targetLang = lang === 'fr' ? 'fr' : 'ar';

  // 1. Load from laaraari_database.sqlite primary storage
  try {
    const db = getSqlite();
    if (db) {
      const sqliteStore = dbManager.getAllStore(db, targetLang);
      if (sqliteStore && Object.keys(sqliteStore).length > 0) {
        memoryStore = sqliteStore;
        currentLanguage = targetLang;
        return memoryStore;
      }
    }
  } catch (sqlErr) {
    console.warn('[SQLite] Could not read from SQLite, checking JSON store:', sqlErr);
  }

  // 2. Fallback to JSON store if SQLite has no records yet
  const filePath = getActiveStoreFilePath(targetLang);
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8');
      if (raw && raw.trim().length > 0) {
        memoryStore = JSON.parse(raw);
        currentLanguage = targetLang;
        try {
          const db = getSqlite();
          if (db) dbManager.saveAll(db, memoryStore, targetLang);
        } catch {}
        return memoryStore;
      }
    }
  } catch (err) {
    console.error(`Failed reading ${targetLang} store from disk, keeping memory store:`, err);
  }
  memoryStore = {};
  currentLanguage = targetLang;
  return memoryStore;
}

// Atomic save to SQLite and JSON redundant backup
function saveStoreToDisk(lang = currentLanguage) {
  ensureDirectories();
  const targetLang = lang === 'fr' ? 'fr' : 'ar';

  // 1. Save to laaraari_database.sqlite
  try {
    const db = getSqlite();
    if (db) {
      dbManager.saveAll(db, memoryStore, targetLang);
    }
  } catch (sqlErr) {
    console.error('[SQLite] Error saving to laaraari_database.sqlite:', sqlErr);
  }

  // 2. Save JSON backup
  const filePath = getActiveStoreFilePath(targetLang);
  try {
    const tempFile = `${filePath}.tmp`;
    const payload = JSON.stringify(memoryStore, null, 2);
    fs.writeFileSync(tempFile, payload, 'utf8');
    fs.renameSync(tempFile, filePath);
    if (targetLang === 'ar') {
      try {
        const legacyTemp = `${storeFilePath}.tmp`;
        fs.writeFileSync(legacyTemp, payload, 'utf8');
        fs.renameSync(legacyTemp, storeFilePath);
      } catch {}
    }
  } catch (err) {
    console.error(`Failed saving ${targetLang} store to disk:`, err);
  }
}

function getWindowsHardwareId() {
  if (process.platform !== 'win32') {
    throw new Error('معرف Windows MachineGuid متاح في نسخة Windows المكتبية فقط.');
  }
  const output = execFileSync(
    'reg.exe',
    ['query', 'HKLM\\SOFTWARE\\Microsoft\\Cryptography', '/v', 'MachineGuid'],
    { encoding: 'utf8', timeout: 5000, windowsHide: true }
  );
  const match = output.match(/MachineGuid\s+REG_SZ\s+([^\r\n]+)/i);
  if (!match || !match[1].trim()) {
    throw new Error('تعذر قراءة Windows MachineGuid من سجل النظام.');
  }
  const digest = crypto
    .createHash('sha256')
    .update(`mouain-windows-machineguid-v1:${match[1].trim().toLowerCase()}`)
    .digest('hex')
    .slice(0, 40)
    .toUpperCase();
  return `WIN-${digest}`;
}

function getLicensePublicKey() {
  const publicKeyPath = path.join(__dirname, 'license-public-key.pem');
  if (!fs.existsSync(publicKeyPath)) return '';
  const publicKey = fs.readFileSync(publicKeyPath, 'utf8').trim();
  return publicKey.includes('-----BEGIN PUBLIC KEY-----') ? publicKey : '';
}

function readProtectedLicenseRuntime() {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Windows DPAPI غير متاح؛ تعذر تحميل بيانات الترخيص المحمية.');
  }
  if (!fs.existsSync(licenseRuntimeFilePath)) {
    return { ledger: createEmptyLicenseLedger(), graceRecord: null, trialRecord: null };
  }
  let record;
  try {
    record = JSON.parse(fs.readFileSync(licenseRuntimeFilePath, 'utf8'));
  } catch {
    record = null;
  }
  if (
    !record ||
    record.format !== PROTECTED_LICENSE_FORMAT ||
    typeof record.encryptedData !== 'string'
  ) {
    throw new Error('سجل الترخيص المحمي غير صالح؛ لم تتم إعادة تهيئته.');
  }
  try {
    const clearText = safeStorage.decryptString(Buffer.from(record.encryptedData, 'base64'));
    const value = JSON.parse(clearText);
    if (!value || value.version !== 1 || !value.ledger) {
      throw new Error('بيانات الترخيص المحمية غير مكتملة.');
    }
    return value;
  } catch (decryptErr) {
    console.warn(
      'فشل فك تشفير بيانات الترخيص المحمية بواسطة DPAPI. جاري التهيئة النظيفة:',
      decryptErr instanceof Error ? decryptErr.message : String(decryptErr)
    );
    try {
      fs.copyFileSync(licenseRuntimeFilePath, `${licenseRuntimeFilePath}.corrupt-${Date.now()}`);
    } catch {}
    const fallback = {
      ledger: createEmptyLicenseLedger(),
      graceRecord: createLegacyGraceRecord(memoryStore[LEGACY_LICENSE_KEY]),
      trialRecord: null,
    };
    try {
      writeProtectedLicenseRuntime(fallback);
    } catch (writeErr) {
      console.warn('تعذر إعادة حفظ ملف الترخيص النظيف:', writeErr);
    }
    return fallback;
  }
}

function writeProtectedLicenseRuntime(value) {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Windows DPAPI غير متاح؛ لن يتم حفظ بيانات الترخيص دون تشفير.');
  }
  const record = {
    format: PROTECTED_LICENSE_FORMAT,
    encryptedData: safeStorage
      .encryptString(JSON.stringify({ version: 1, ...value }))
      .toString('base64'),
  };
  const tempFile = `${licenseRuntimeFilePath}.${crypto.randomUUID()}.tmp`;
  try {
    fs.writeFileSync(tempFile, `${JSON.stringify(record, null, 2)}\n`, 'utf8');
    fs.renameSync(tempFile, licenseRuntimeFilePath);
    licenseRuntimeError = null;
  } catch (error) {
    try {
      fs.unlinkSync(tempFile);
    } catch {}
    throw error;
  }
}

function getCodeHash(code) {
  if (!code || typeof code !== 'string') return '';
  const cleaned = code.trim().replace(/[-\s]/g, '').toUpperCase();
  return crypto.createHash('sha256').update(cleaned).digest('hex');
}

function loadConsumedCodeHashes() {
  const set = new Set();
  // 1. From database/mouain_store.json (memoryStore)
  try {
    if (Array.isArray(memoryStore?._consumedLicenseCodes)) {
      memoryStore._consumedLicenseCodes.forEach((h) => set.add(h));
    }
  } catch {}

  // 2. From auxiliary history file in AppData
  try {
    if (licenseConsumedCodesPath && fs.existsSync(licenseConsumedCodesPath)) {
      const data = fs.readFileSync(licenseConsumedCodesPath, 'utf8');
      data
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .forEach((h) => set.add(h));
    }
  } catch {}

  // 3. From protected DPAPI runtime
  try {
    const runtime = readProtectedLicenseRuntime();
    if (Array.isArray(runtime?.consumedCodes)) {
      runtime.consumedCodes.forEach((h) => set.add(h));
    }
    if (
      runtime?.ledger?.current?.singleUse &&
      runtime.ledger.current.singleUseExpired &&
      runtime.ledger.current.activationCode
    ) {
      set.add(getCodeHash(runtime.ledger.current.activationCode));
    }
  } catch {}

  return set;
}

function markCodeAsConsumed(rawCode) {
  const hash = getCodeHash(rawCode);
  if (!hash) return;

  // 1. In memoryStore (school database)
  try {
    if (!Array.isArray(memoryStore._consumedLicenseCodes)) {
      memoryStore._consumedLicenseCodes = [];
    }
    if (!memoryStore._consumedLicenseCodes.includes(hash)) {
      memoryStore._consumedLicenseCodes.push(hash);
      saveStoreToDisk();
    }
  } catch {}

  // 2. In auxiliary file
  try {
    if (licenseConsumedCodesPath) {
      fs.appendFileSync(licenseConsumedCodesPath, `${hash}\n`, { encoding: 'utf8', mode: 0o600 });
    }
  } catch {}

  // 3. In DPAPI protected runtime
  try {
    const runtime = readProtectedLicenseRuntime();
    if (!Array.isArray(runtime.consumedCodes)) {
      runtime.consumedCodes = [];
    }
    if (!runtime.consumedCodes.includes(hash)) {
      runtime.consumedCodes.push(hash);
    }
    writeProtectedLicenseRuntime(runtime);
  } catch {}
}

function isCodeConsumed(rawCode) {
  const hash = getCodeHash(rawCode);
  if (!hash) return false;
  return loadConsumedCodeHashes().has(hash);
}

function terminateSingleUseIfActive() {
  try {
    const stored = readProtectedLicenseRuntime();
    if (stored?.ledger?.current?.singleUse && !stored.ledger.current.singleUseExpired) {
      stored.ledger.current.singleUseExpired = true;
      markCodeAsConsumed(stored.ledger.current.activationCode);
      writeProtectedLicenseRuntime(stored);
    }
  } catch (err) {
    console.error('Failed to terminate single-use license:', err);
  }
}

function initializeLicenseRuntime() {
  try {
    const markerExists = fs.existsSync(licenseTransitionMarkerPath);
    const runtimeExists = fs.existsSync(licenseRuntimeFilePath);
    if (!markerExists && !runtimeExists) {
      const graceRecord = createLegacyGraceRecord(memoryStore[LEGACY_LICENSE_KEY]);
      const marker = {
        format: 'mouain-license-transition-decision-v1',
        decidedAt: new Date().toISOString(),
        graceRecord,
      };
      const markerTemp = `${licenseTransitionMarkerPath}.${crypto.randomUUID()}.tmp`;
      try {
        fs.writeFileSync(markerTemp, `${JSON.stringify(marker)}\n`, 'utf8');
        fs.renameSync(markerTemp, licenseTransitionMarkerPath);
      } catch (error) {
        try {
          fs.unlinkSync(markerTemp);
        } catch {}
        throw error;
      }
      writeProtectedLicenseRuntime({
        ledger: createEmptyLicenseLedger(),
        graceRecord,
      });
      return;
    }
    if (markerExists && !runtimeExists) {
      const marker = JSON.parse(fs.readFileSync(licenseTransitionMarkerPath, 'utf8'));
      if (
        marker.format !== 'mouain-license-transition-decision-v1' ||
        typeof marker.decidedAt !== 'string'
      ) {
        throw new Error('ملف قرار انتقال الترخيص غير صالح؛ لم تتم إعادة تهيئته.');
      }
      writeProtectedLicenseRuntime({
        ledger: createEmptyLicenseLedger(),
        graceRecord: marker.graceRecord ?? null,
      });
      return;
    }
    const stored = readProtectedLicenseRuntime();
    // If the app was closed or killed while on a single-use session, terminate it immediately on startup
    if (stored?.ledger?.current?.singleUse && !stored.ledger.current.singleUseExpired) {
      stored.ledger.current.singleUseExpired = true;
      markCodeAsConsumed(stored.ledger.current.activationCode);
      writeProtectedLicenseRuntime(stored);
    }
    if (!markerExists) {
      const marker = {
        format: 'mouain-license-transition-decision-v1',
        decidedAt: new Date().toISOString(),
        graceRecord: stored.graceRecord ?? null,
      };
      const markerTemp = `${licenseTransitionMarkerPath}.${crypto.randomUUID()}.tmp`;
      try {
        fs.writeFileSync(markerTemp, `${JSON.stringify(marker)}\n`, 'utf8');
        fs.renameSync(markerTemp, licenseTransitionMarkerPath);
      } catch (error) {
        try {
          fs.unlinkSync(markerTemp);
        } catch {}
        throw error;
      }
    }
  } catch (error) {
    licenseRuntimeError = error instanceof Error ? error.message : String(error);
    console.error('License runtime initialization failed:', error);
  }
}

function readLicenseFile(filePath) {
  const stats = fs.statSync(filePath);
  if (!stats.isFile() || stats.size <= 0 || stats.size > MAX_LICENSE_FILE_BYTES) {
    throw new Error('ملف الترخيص فارغ أو يتجاوز الحجم المسموح.');
  }
  return fs.readFileSync(filePath);
}

function getLicenseStatusSafely() {
  if (licenseRuntimeError) {
    return {
      status: 'unavailable',
      deviceId: '',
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
      message: licenseRuntimeError,
    };
  }
  const deviceId = getWindowsHardwareId();
  const publicKey = getLicensePublicKey();
  const stored = readProtectedLicenseRuntime();
  const result = getLicenseStatus(
    stored.ledger,
    stored.graceRecord,
    deviceId,
    publicKey,
    new Date(),
    stored.trialRecord
  );
  if (!publicKey && result.state.status === 'unactivated') {
    result.state.status = 'unconfigured';
    result.state.message =
      'مفتاح التحقق العام غير مهيأ. صدّر المفتاح العام من مدير التراخيص وأضفه قبل توزيع نسخة العميل.';
  }
  if (result.state.status === 'expired' && stored.ledger?.current?.activationCode) {
    markCodeAsConsumed(stored.ledger.current.activationCode);
  }
  if (
    result.ledger !== stored.ledger ||
    result.graceRecord !== stored.graceRecord ||
    result.trialRecord !== stored.trialRecord
  ) {
    writeProtectedLicenseRuntime({
      ledger: result.ledger,
      consumedCodes: stored.consumedCodes || [],
      graceRecord: result.graceRecord,
      trialRecord: result.trialRecord,
    });
  }
  return result.state;
}

function mayPersistSchoolData() {
  if (allowInitialStoreMigration) return true;
  try {
    const status = getLicenseStatusSafely().status;
    return status === 'active' || status === 'legacy_grace' || status === 'trial';
  } catch (error) {
    console.error('School data write blocked because license status could not be verified:', error);
    return false;
  }
}

function notifyReadOnlyMode() {
  if (mainWindow?.webContents && !mainWindow.webContents.isDestroyed()) {
    mainWindow.webContents.send(
      'mouain:license-write-blocked',
      'الترخيص غير نشط. لم يتم حفظ التعديلات؛ العرض والنسخ الاحتياطي والتصدير والاستعادة متاحة.'
    );
  }
}
// Auto backup on startup if store exists
function createStartupBackup() {
  try {
    ['ar', 'fr'].forEach((lang) => {
      const filePath = getActiveStoreFilePath(lang);
      if (!fs.existsSync(filePath)) return;
      const stats = fs.statSync(filePath);
      if (stats.size === 0) return;

      const dateStr = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFile = path.join(backupsDir, `backup_${lang}_auto_${dateStr}.json`);
      fs.copyFileSync(filePath, backupFile);
    });

    // Keep only last 30 backups
    const files = fs.readdirSync(backupsDir)
      .filter((f) => f.endsWith('.json'))
      .map((f) => ({
        name: f,
        time: fs.statSync(path.join(backupsDir, f)).mtime.getTime(),
      }))
      .sort((a, b) => b.time - a.time);

    if (files.length > 30) {
      files.slice(30).forEach((item) => {
        try {
          fs.unlinkSync(path.join(backupsDir, item.name));
        } catch {}
      });
    }
  } catch (err) {
    console.error('Failed to create startup backup:', err);
  }
}

// Get non-internal local LAN IP
function getLocalLanIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

function createWindow() {
  const iconCandidate = path.join(__dirname, '../public/icon.png');
  const distIconCandidate = path.join(__dirname, '../dist/icon.png');
  const iconPath = fs.existsSync(iconCandidate) ? iconCandidate : (fs.existsSync(distIconCandidate) ? distIconCandidate : undefined);

  mainWindow = new BrowserWindow({
    width: 1366,
    height: 860,
    minWidth: 1024,
    minHeight: 700,
    title: 'الإدارة التربوية',
    icon: iconPath,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription) => {
    console.error('Failed to load HTML:', errorCode, errorDescription);
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http:') || url.startsWith('https:')) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Single instance lock
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    ensureDirectories();
    try {
      await dbManager.initDatabase(databaseDir);
      sqliteDb = dbManager.getDbInstance();
      console.log('[SQLite] Embedded SQLite database laaraari_database.sqlite ready.');
    } catch (sqlInitErr) {
      console.error('[SQLite] Startup initialization error:', sqlInitErr);
    }
    loadStoreFromDisk();
    allowInitialStoreMigration = Object.keys(memoryStore).length === 0;
    createStartupBackup();
    initializeLicenseRuntime();

    // Setup IPC Handlers
    ipcMain.handle('mouain:get-store', async (_event, lang) => {
      if (lang && (lang === 'ar' || lang === 'fr') && lang !== currentLanguage) {
        saveStoreToDisk(currentLanguage);
        loadStoreFromDisk(lang);
      }
      return memoryStore;
    });

    ipcMain.handle('mouain:switch-language', async (_event, lang) => {
      const targetLang = lang === 'fr' ? 'fr' : 'ar';
      if (targetLang !== currentLanguage) {
        saveStoreToDisk(currentLanguage);
        loadStoreFromDisk(targetLang);
      }
      return { success: true, language: currentLanguage, store: memoryStore };
    });

    ipcMain.handle('mouain:get-item', async (_event, key) => {
      return memoryStore[key] ?? null;
    });

    ipcMain.handle('mouain:set-item', async (_event, key, value) => {
      // Allow saving school settings and app settings unconditionally
      if (key !== 'mouain_school_info_v1' && key !== 'mouain_app_settings_v1' && !mayPersistSchoolData()) {
        notifyReadOnlyMode();
        return false;
      }
      memoryStore[key] = value;
      saveStoreToDisk(currentLanguage);
      return true;
    });

    ipcMain.handle('mouain:save-all', async (_event, data, lang) => {
      if (typeof data === 'object' && data !== null) {
        const onlySettings = Object.keys(data).every((k) => k === 'mouain_school_info_v1' || k === 'mouain_app_settings_v1');
        if (!onlySettings && !mayPersistSchoolData()) {
          notifyReadOnlyMode();
          return false;
        }
        const targetLang = lang === 'fr' ? 'fr' : (lang === 'ar' ? 'ar' : currentLanguage);
        if (targetLang === currentLanguage) {
          memoryStore = { ...memoryStore, ...data };
          saveStoreToDisk(currentLanguage);
        } else {
          const filePath = getActiveStoreFilePath(targetLang);
          let diskData = {};
          try {
            if (fs.existsSync(filePath)) diskData = JSON.parse(fs.readFileSync(filePath, 'utf8'));
          } catch {}
          diskData = { ...diskData, ...data };
          const tempFile = `${filePath}.tmp`;
          fs.writeFileSync(tempFile, JSON.stringify(diskData, null, 2), 'utf8');
          fs.renameSync(tempFile, filePath);
        }
        allowInitialStoreMigration = false;
        return true;
      }
      return false;
    });

    ipcMain.handle('mouain:get-paths', async () => {
      ensureDirectories();
      return {
        userDataPath,
        databaseDir,
        backupsDir,
        storeFilePath: getActiveStoreFilePath(currentLanguage),
        storeFilePathAr,
        storeFilePathFr,
        sqliteDbPath: path.join(databaseDir, 'laaraari_database.sqlite'),
        isPortable: isPortableMode,
        portableBaseDir: isPortableMode ? portableBaseDir : null,
      };
    });

    ipcMain.handle('mouain:sqlite-get-school-settings', async (_event, lang) => {
      const db = getSqlite();
      const targetLang = lang || currentLanguage;
      return db ? dbManager.getSchoolSettings(db, targetLang) : null;
    });

    ipcMain.handle('mouain:sqlite-save-school-settings', async (_event, info, lang) => {
      const db = getSqlite();
      if (!db) return null;
      const targetLang = lang || currentLanguage;
      const updated = dbManager.saveSchoolSettings(db, info, targetLang);
      if (updated) {
        memoryStore['mouain_school_info_v1'] = updated;
        saveStoreToDisk(targetLang);
      }
      return updated;
    });

    ipcMain.handle('mouain:sqlite-get-stats', async () => {
      const db = getSqlite();
      return db ? dbManager.getDatabaseStats(db) : null;
    });

    ipcMain.handle('mouain:sqlite-backup', async (_event, targetPath) => {
      const db = getSqlite();
      if (!db) return { success: false, error: 'قاعدة البيانات غير متصلة' };
      const dest = targetPath || path.join(backupsDir, `laaraari_backup_${Date.now()}.sqlite`);
      return dbManager.backupDatabase(db, dest);
    });

    ipcMain.handle('mouain:open-data-folder', async () => {
      ensureDirectories();
      await shell.openPath(databaseDir);
      return true;
    });

    ipcMain.handle('mouain:create-backup', async (_event, label) => {
      ensureDirectories();
      saveStoreToDisk(currentLanguage);
      const cleanLabel = (label || 'manual').replace(/[^a-zA-Z0-9_\-\u0600-\u06FF]/g, '_');
      const dateStr = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `backup_${currentLanguage}_${cleanLabel}_${dateStr}.json`;
      const targetPath = path.join(backupsDir, filename);
      const activeFilePath = getActiveStoreFilePath(currentLanguage);
      if (fs.existsSync(activeFilePath)) {
        fs.copyFileSync(activeFilePath, targetPath);
      }
      return {
        success: true,
        filename,
        path: targetPath,
        time: new Date().toISOString(),
      };
    });

    ipcMain.handle('mouain:list-backups', async () => {
      ensureDirectories();
      try {
        const files = fs.readdirSync(backupsDir)
          .filter((f) => f.endsWith('.json'))
          .map((f) => {
            const fullPath = path.join(backupsDir, f);
            const stats = fs.statSync(fullPath);
            return {
              name: f,
              path: fullPath,
              sizeBytes: stats.size,
              createdAt: stats.mtime.toISOString(),
            };
          })
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        return files;
      } catch {
        return [];
      }
    });

    ipcMain.handle('mouain:restore-backup', async (_event, fileName) => {
      ensureDirectories();
      const safeName = path.basename(fileName);
      const targetPath = path.join(backupsDir, safeName);
      if (!fs.existsSync(targetPath)) {
        return { success: false, error: 'ملف النسخة الاحتياطية غير موجود' };
      }
      try {
        const raw = fs.readFileSync(targetPath, 'utf8');
        memoryStore = JSON.parse(raw);
        saveStoreToDisk();
        return { success: true, store: memoryStore };
      } catch (err) {
        return { success: false, error: String(err) };
      }
    });

    ipcMain.handle('mouain:get-system-info', async () => {
      return {
        platform: process.platform,
        arch: process.arch,
        isElectron: true,
        hostname: os.hostname(),
        lanIp: getLocalLanIp(),
        appVersion: app.getVersion(),
      };
    });

    ipcMain.handle('mouain:get-license-status', async () => getLicenseStatusSafely());

    ipcMain.handle('mouain:get-hardware-id', async () => getWindowsHardwareId());

    ipcMain.handle('mouain:copy-hardware-id', async () => {
      clipboard.writeText(getWindowsHardwareId());
      return true;
    });

    ipcMain.handle('mouain:activate-by-code', async (_event, code) => {
      if (licenseRuntimeError) throw new Error(licenseRuntimeError);
      const verified = verifyProductKey(code);
      if (!verified.valid) {
        return { success: false, error: verified.error };
      }

      // Check if code was already consumed/expired
      if (isCodeConsumed(verified.rawCode)) {
        return {
          success: false,
          error: 'هذا الكود تم استخدامه مسبقاً وانتهت صلاحيته؛ لا يمكن إعادة استخدامه. يرجى إدخال كود تفعيل جديد.',
        };
      }

      const stored = readProtectedLicenseRuntime();
      const ledger = stored.ledger || createEmptyLicenseLedger();

      // Check if this same code is already active and single-use
      if (
        ledger.current &&
        ledger.current.activationCode === verified.rawCode &&
        ledger.current.singleUse
      ) {
        return {
          success: false,
          error: 'هذا الكود مخصص للاستخدام لمرة واحدة فقط وقد تم تفعيله مسبقاً.',
        };
      }

      // Check if this same code is already active on this machine (multi-day or lifetime)
      if (
        ledger.current &&
        ledger.current.activationCode === verified.rawCode &&
        !ledger.current.singleUse &&
        !ledger.current.singleUseExpired
      ) {
        return {
          success: true,
          plan: verified.plan,
          expiresAt: ledger.current.expiresAt,
          state: getLicenseStatusSafely(),
          message: 'هذا الكود مفعّل حالياً على هذا الجهاز.',
        };
      }

      const deviceId = getWindowsHardwareId();
      const startsAt = new Date().toISOString();
      let expiresAt = null;
      if (verified.plan.plan === 'trial_once') {
        expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      } else if (verified.plan.durationDays && verified.plan.plan !== 'lifetime') {
        expiresAt = new Date(Date.now() + verified.plan.durationDays * 24 * 60 * 60 * 1000).toISOString();
      }

      ledger.current = {
        licenseId: crypto.randomUUID(),
        customerId: 'direct-client',
        institution: 'المؤسسة التعليمية',
        deviceId,
        plan: verified.plan.plan,
        issuedAt: startsAt,
        startsAt,
        expiresAt,
        maxDevices: 1,
        activationCode: verified.rawCode,
        singleUse: Boolean(verified.plan.singleUse),
        singleUseExpired: false,
        renewalSequence: 0,
        chainHeadHash: crypto.createHash('sha256').update(verified.rawCode + ':' + deviceId).digest('hex'),
        lastRenewalAt: null,
        lastSeenAt: startsAt,
      };
      writeProtectedLicenseRuntime({
        ledger,
        consumedCodes: stored.consumedCodes || [],
        graceRecord: stored.graceRecord,
        trialRecord: null,
      });
      const updatedStatus = getLicenseStatusSafely();
      return { success: true, plan: verified.plan, expiresAt, state: updatedStatus };
    });

    ipcMain.handle('mouain:import-license', async () => {
      if (licenseRuntimeError) throw new Error(licenseRuntimeError);
      const publicKey = getLicensePublicKey();
      if (!publicKey) {
        throw new Error('مفتاح التحقق العام غير مهيأ في نسخة التطبيق.');
      }
      const selection = await dialog.showOpenDialog(mainWindow, {
        title: 'استيراد ملف تفعيل موقع',
        properties: ['openFile'],
        filters: [{ name: 'ملف ترخيص LICENSE (*.lic)', extensions: ['lic'] }],
      });
      if (selection.canceled || !selection.filePaths[0]) return { canceled: true };
      const deviceId = getWindowsHardwareId();
      const stored = readProtectedLicenseRuntime();
      const ledger = activateSignedLicense(
        stored.ledger,
        readLicenseFile(selection.filePaths[0]),
        publicKey,
        deviceId
      );
      const result = getLicenseStatus(ledger, stored.graceRecord, deviceId, publicKey, new Date(), stored.trialRecord);
      if (!result.state.signatureValid || result.state.status === 'invalid') {
        throw new Error(result.state.message || 'تعذر التحقق من ملف الترخيص المستورد.');
      }
      writeProtectedLicenseRuntime({
        ledger: result.ledger,
        graceRecord: result.graceRecord,
        trialRecord: stored.trialRecord,
      });
      return { success: true, state: result.state };
    });

    ipcMain.handle('mouain:import-renewal', async () => {
      if (licenseRuntimeError) throw new Error(licenseRuntimeError);
      const publicKey = getLicensePublicKey();
      if (!publicKey) {
        throw new Error('مفتاح التحقق العام غير مهيأ في نسخة التطبيق.');
      }
      const selection = await dialog.showOpenDialog(mainWindow, {
        title: 'استيراد ملف تجديد موقع',
        properties: ['openFile'],
        filters: [{ name: 'ملف تجديد RENEWAL (*.lic)', extensions: ['lic'] }],
      });
      if (selection.canceled || !selection.filePaths[0]) return { canceled: true };
      const deviceId = getWindowsHardwareId();
      const stored = readProtectedLicenseRuntime();
      const ledger = applySignedRenewal(
        stored.ledger,
        readLicenseFile(selection.filePaths[0]),
        publicKey,
        deviceId
      );
      const result = getLicenseStatus(ledger, stored.graceRecord, deviceId, publicKey, new Date(), stored.trialRecord);
      if (!result.state.signatureValid || result.state.status === 'invalid') {
        throw new Error(result.state.message || 'تعذر التحقق من ملف التجديد المستورد.');
      }
      writeProtectedLicenseRuntime({
        ledger: result.ledger,
        graceRecord: result.graceRecord,
        trialRecord: stored.trialRecord,
      });
      return { success: true, state: result.state };
    });

    // ── Print helpers: use a dedicated hidden BrowserWindow ──
    // This prints ONLY the document content, not the full app UI.
    let cachedPrintStyles = '';

    function getPrintStyles(landscape) {
      if (!cachedPrintStyles) {
        let fontsCss = '';
        const fontFiles = [
          { family: 'Cairo', weight: 400, file: 'Cairo-Regular.ttf' },
          { family: 'Cairo', weight: 600, file: 'Cairo-SemiBold.ttf' },
          { family: 'Cairo', weight: 700, file: 'Cairo-Bold.ttf' },
          { family: 'Cairo', weight: 800, file: 'Cairo-ExtraBold.ttf' },
          { family: 'Tajawal', weight: 400, file: 'Tajawal-Regular.ttf' },
          { family: 'Tajawal', weight: 500, file: 'Tajawal-Medium.ttf' },
          { family: 'Tajawal', weight: 700, file: 'Tajawal-Bold.ttf' },
          { family: 'Tajawal', weight: 800, file: 'Tajawal-ExtraBold.ttf' },
        ];

        const distFonts = path.join(__dirname, '..', 'dist', 'fonts');
        const pubFonts = path.join(__dirname, '..', 'public', 'fonts');
        const fontBaseDir = fs.existsSync(distFonts) ? distFonts : pubFonts;

        for (const f of fontFiles) {
          const fontPath = path.join(fontBaseDir, f.file);
          if (fs.existsSync(fontPath)) {
            try {
              const b64 = fs.readFileSync(fontPath).toString('base64');
              fontsCss += `
                @font-face {
                  font-family: '${f.family}';
                  font-style: normal;
                  font-weight: ${f.weight};
                  font-display: swap;
                  src: url('data:font/truetype;charset=utf-8;base64,${b64}') format('truetype');
                }
              `;
            } catch (err) {
              console.warn('Could not read font for base64:', fontPath, err);
            }
          }
        }

        // Include compiled app CSS (Tailwind classes, tables, badges)
        let appCss = '';
        try {
          const assetsDir = path.join(__dirname, '..', 'dist', 'assets');
          if (fs.existsSync(assetsDir)) {
            const cssFiles = fs.readdirSync(assetsDir).filter((file) => file.endsWith('.css'));
            for (const cf of cssFiles) {
              appCss += fs.readFileSync(path.join(assetsDir, cf), 'utf8') + '\n';
            }
          }
        } catch (err) {
          console.warn('Could not read app CSS files for print:', err);
        }

        cachedPrintStyles = fontsCss + '\n' + appCss;
      }

      return cachedPrintStyles;
    }

    function wrapHtmlForPrint(html, landscape) {
      const styles = getPrintStyles(landscape);

      return `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
<meta charset="utf-8">
<title>طباعة وثيقة</title>
<style>
${styles}
@page {
  size: A4 ${landscape ? 'landscape' : 'portrait'};
  margin: ${landscape ? '6mm' : '10mm'};
}
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0; padding: 0;
  font-family: 'Cairo', 'Tajawal', 'Tahoma', 'Arial', sans-serif;
  color: #0f172a;
  background: #ffffff !important;
  direction: rtl;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
body {
  padding: ${landscape ? '8px' : '14px'};
  background: #ffffff !important;
  width: 100%;
}
table { border-collapse: collapse; width: 100%; }
.mouain-document-wrapper { width: 100%; direction: rtl; }
.mouain-official-header { margin-bottom: 16px; padding-bottom: 10px; border-bottom: 2.5px double #1e293b; direction: rtl; }
.mouain-official-footer { margin-top: 24px; padding-top: 10px; border-top: 1px dashed #94a3b8; direction: rtl; }
.print-only-area { display: block !important; max-height: none !important; overflow: visible !important; width: 100% !important; border: none !important; box-shadow: none !important; }
.no-print { display: none !important; }
[data-wide-print-table="1"] {
  width: 100% !important; min-width: 0 !important;
  table-layout: fixed !important; font-size: 8.5px !important;
}
[data-wide-print-table="1"] th,
[data-wide-print-table="1"] td {
  padding: 2px 1px !important; font-size: 8.5px !important; line-height: 1.2 !important;
}
[data-print-name-col="1"] {
  width: 92px !important; max-width: 92px !important;
  padding: 2px 4px !important;
  white-space: nowrap !important; overflow: hidden !important;
  text-overflow: ellipsis !important; position: static !important;
}
</style>
</head>
<body>${html}</body>
</html>`;
    }

    function createPrintWindow(htmlContent, landscape) {
      return new Promise((resolve, reject) => {
        const printWin = new BrowserWindow({
          show: false,
          width: landscape ? 1140 : 794,
          height: 1123,
          paintWhenInitiallyHidden: true,
          webPreferences: {
            contextIsolation: true,
            nodeIntegration: false,
            backgroundThrottling: false,
          },
        });

        const cleanHtml = String(htmlContent || '').trim();
        if (!cleanHtml) {
          printWin.destroy();
          reject(new Error('Print content is empty'));
          return;
        }

        const fullHtml = wrapHtmlForPrint(cleanHtml, landscape);
        const tempHtmlPath = path.join(app.getPath('temp'), 'mouain_print_' + Date.now() + '.html');
        fs.writeFileSync(tempHtmlPath, fullHtml, 'utf8');

        printWin.webContents.on('did-finish-load', () => {
          printWin.webContents.executeJavaScript(`
            (async () => {
              if (document.fonts && document.fonts.ready) await document.fonts.ready;
              const imgs = Array.from(document.images);
              await Promise.all(imgs.map(img => {
                if (img.complete) return Promise.resolve();
                return new Promise(r => { img.onload = r; img.onerror = r; });
              }));
              await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            })()
          `).catch(() => {}).finally(() => {
            setTimeout(() => {
              resolve({ printWin, tempHtmlPath });
            }, 180);
          });
        });

        printWin.webContents.on('did-fail-load', (_e, code, desc) => {
          printWin.destroy();
          try { fs.unlinkSync(tempHtmlPath); } catch {}
          reject(new Error(`Failed to load print page: ${code} ${desc}`));
        });

        printWin.loadFile(tempHtmlPath).catch((err) => {
          printWin.destroy();
          try { fs.unlinkSync(tempHtmlPath); } catch {}
          reject(err);
        });
      });
    }

    // Native Windows Print Dialog — prints from a dedicated hidden window
    ipcMain.handle('mouain:print', async (_event, options = {}) => {
      const html = options.html || '';
      const landscape = Boolean(options.landscape);

      if (!html) {
        console.warn('Print requested without document HTML');
        return false;
      }

      try {
        const { printWin, tempHtmlPath } = await createPrintWindow(html, landscape);
        return new Promise((resolve) => {
          printWin.webContents.print(
            {
              silent: false,
              printBackground: true,
              color: true,
              landscape,
              margins: { marginType: 'printableArea' },
              pageSize: 'A4',
            },
            (success, failureReason) => {
              if (!success) {
                console.warn('Print dialog closed or failed:', failureReason);
              }
              printWin.destroy();
              try { fs.unlinkSync(tempHtmlPath); } catch {}
              resolve(success);
            }
          );
        });
      } catch (err) {
        console.error('Failed to create print window:', err);
        return false;
      }
    });

    // Get installed system printers
    ipcMain.handle('mouain:get-printers', async () => {
      if (!mainWindow) return [];
      try {
        return await mainWindow.webContents.getPrintersAsync();
      } catch (err) {
        console.warn('Failed getting printers:', err);
        return [];
      }
    });

    // Silent instant print directly to selected or default printer
    ipcMain.handle('mouain:print-silent', async (_event, options = {}) => {
      const html = options.html || '';
      const landscape = Boolean(options.landscape);
      const deviceName = options.deviceName || '';

      if (!html) return false;

      try {
        const { printWin, tempHtmlPath } = await createPrintWindow(html, landscape);
        return new Promise((resolve) => {
          printWin.webContents.print(
            {
              silent: true,
              printBackground: true,
              color: true,
              landscape,
              deviceName: deviceName || undefined,
              margins: { marginType: 'printableArea' },
              pageSize: 'A4',
            },
            (success, failureReason) => {
              if (!success) {
                console.warn('Silent print failed:', failureReason);
              }
              printWin.destroy();
              try { fs.unlinkSync(tempHtmlPath); } catch {}
              resolve(success);
            }
          );
        });
      } catch (err) {
        console.error('Failed silent print:', err);
        return false;
      }
    });

    // Preview in native system PDF viewer (Microsoft Edge / Adobe Reader) with full live preview & print
    ipcMain.handle('mouain:preview-and-print', async (_event, options = {}) => {
      const html = options.html || '';
      const landscape = Boolean(options.landscape);

      if (!html) return { success: false, error: 'No content' };

      try {
        const { printWin, tempHtmlPath } = await createPrintWindow(html, landscape);
        let pdfBuffer;
        try {
          pdfBuffer = await printWin.webContents.printToPDF({
            printBackground: true,
            landscape,
            pageSize: 'A4',
            margins: { marginType: 'printableArea' },
          });
        } finally {
          printWin.destroy();
          try { fs.unlinkSync(tempHtmlPath); } catch {}
        }

        const safeTitle = (options.title || 'معاينة_وثيقة').replace(/[^a-zA-Z0-9_\-\u0600-\u06FF]/g, '_');
        const tempPdfPath = path.join(app.getPath('temp'), `${safeTitle}_${Date.now()}.pdf`);
        fs.writeFileSync(tempPdfPath, pdfBuffer);

        // Open directly with the system's default PDF viewer (Edge / Acrobat)
        await shell.openPath(tempPdfPath);
        return { success: true, filePath: tempPdfPath };
      } catch (err) {
        console.error('Failed to preview and print:', err);
        return { success: false, error: String(err) };
      }
    });

    // Native PDF export — renders from a dedicated hidden window, then shows Save dialog
    ipcMain.handle('mouain:print-to-pdf', async (_event, options = {}) => {
      const html = options.html || '';
      const landscape = Boolean(options.landscape);

      if (!html && !mainWindow) return { success: false, error: 'No content and no active window' };

      try {
        let pdfBuffer;

        if (html) {
          const { printWin, tempHtmlPath } = await createPrintWindow(html, landscape);
          try {
            pdfBuffer = await printWin.webContents.printToPDF({
              printBackground: true,
              landscape,
              pageSize: 'A4',
              margins: { marginType: 'printableArea' },
            });
          } finally {
            printWin.destroy();
            try { fs.unlinkSync(tempHtmlPath); } catch {}
          }
        } else {
          pdfBuffer = await mainWindow.webContents.printToPDF({
            printBackground: true,
            landscape,
            pageSize: 'A4',
            margins: { marginType: 'printableArea' },
          });
        }

        const safeTitle = (options.title || 'وثيقة_مدرسية').replace(/[^a-zA-Z0-9_\-\u0600-\u06FF]/g, '_');
        const defaultPath = path.join(app.getPath('downloads'), `${safeTitle}.pdf`);

        const { filePath, canceled } = await dialog.showSaveDialog(mainWindow, {
          title: 'حفظ وثيقة PDF',
          defaultPath,
          filters: [{ name: 'ملفات PDF (*.pdf)', extensions: ['pdf'] }],
        });

        if (canceled || !filePath) {
          return { success: false, canceled: true };
        }

        fs.writeFileSync(filePath, pdfBuffer);
        return { success: true, filePath };
      } catch (err) {
        console.error('Failed to export native PDF:', err);
        return { success: false, error: String(err) };
      }
    });

    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    terminateSingleUseIfActive();
    saveStoreToDisk();
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app.on('before-quit', () => {
    terminateSingleUseIfActive();
    saveStoreToDisk();
  });
}
