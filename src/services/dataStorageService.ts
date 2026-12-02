/**
 * Mouain App Storage Service
 * Provides seamless bridge between React state, localStorage, and Electron independent filesystem storage (%APPDATA%).
 * Prepared for future Server/Client LAN mode.
 */

import type { LicenseState } from '../types/school';

export const STORAGE_KEYS = {
  schoolInfo: 'mouain_school_info_v1',
  appSettings: 'mouain_app_settings_v1',
  students: 'mouain_students_v1',
  requests: 'mouain_file_requests_v1',
  transfers: 'mouain_file_transfers_v1',
  permissions: 'mouain_entry_permissions_v1',
  homework: 'mouain_homework_tracking_v1',
  calendar: 'mouain_calendar_events_v2',
  clubs: 'mouain_educational_clubs_v1',
  councilMembers: 'mouain_council_members_v2',
  councilMeetings: 'mouain_council_meetings_v2',
  schoolProject: 'mouain_school_project_v2',
  staffMembers: 'mouain_staff_members_v3',
  staffAbsences: 'mouain_staff_absences_v2',
  monthlyAbsence: 'mouain_monthly_absence_v1',
  behaviorRecords: 'mouain_behavior_records_v1',
  pedagogicalTracking: 'mouain_pedagogical_tracking_v1',
  schoolActivities: 'mouain_school_activities_v1',
  appUsers: 'mouain_app_users_v1',
  currentUserId: 'mouain_current_user_id_v1',
  parentContactLogs: 'mouain_parent_contact_logs_v1',
};

declare global {
  interface Window {
    mouainDesktop?: {
      isElectron: boolean;
      getStore: (lang?: string) => Promise<Record<string, unknown>>;
      switchLanguage?: (lang: 'ar' | 'fr') => Promise<{ success: boolean; language: string; store?: Record<string, unknown> }>;
      getItem: (key: string) => Promise<unknown>;
      setItem: (key: string, value: unknown) => Promise<boolean>;
      saveAll: (data: Record<string, unknown>, lang?: string) => Promise<boolean>;
      getPaths: () => Promise<{
        userDataPath: string;
        databaseDir: string;
        backupsDir: string;
        storeFilePath: string;
        storeFilePathAr?: string;
        storeFilePathFr?: string;
        sqliteDbPath?: string;
        isPortable?: boolean;
        portableBaseDir?: string | null;
      }>;
      openDataFolder: () => Promise<boolean>;
      createBackup: (label?: string) => Promise<{
        success: boolean;
        filename: string;
        path: string;
        time: string;
      }>;
      listBackups: () => Promise<
        Array<{
          name: string;
          path: string;
          sizeBytes: number;
          createdAt: string;
        }>
      >;
      restoreBackup: (fileName: string) => Promise<{
        success: boolean;
        store?: Record<string, unknown>;
        error?: string;
      }>;
      getSystemInfo: () => Promise<{
        platform: string;
        arch: string;
        isElectron: boolean;
        hostname: string;
        lanIp: string;
        appVersion: string;
      }>;
      getLicenseStatus: () => Promise<LicenseState>;
      getHardwareId: () => Promise<string>;
      copyHardwareId: () => Promise<boolean>;
      importLicense: () => Promise<{
        success?: boolean;
        canceled?: boolean;
        state?: LicenseState;
      }>;
      activateByCode?: (code: string) => Promise<{
        success: boolean;
        error?: string;
        plan?: any;
        expiresAt?: string | null;
        state?: LicenseState;
      }>;
      importRenewal: () => Promise<{
        success?: boolean;
        canceled?: boolean;
        state?: LicenseState;
      }>;
      print?: (options?: { landscape?: boolean; html?: string }) => Promise<boolean>;
      printSilent?: (options?: { landscape?: boolean; html?: string; deviceName?: string }) => Promise<boolean>;
      getPrinters?: () => Promise<Array<{ name: string; displayName?: string; isDefault?: boolean }>>;
      previewAndPrint?: (options?: { title?: string; landscape?: boolean; html?: string }) => Promise<{ success: boolean; filePath?: string; error?: string }>;
      printToPdf?: (options?: { title?: string; landscape?: boolean; html?: string }) => Promise<{
        success: boolean;
        filePath?: string;
        canceled?: boolean;
        error?: string;
      }>;
      sqliteGetSchoolSettings?: (lang?: string) => Promise<any>;
      sqliteSaveSchoolSettings?: (info: any, lang?: string) => Promise<any>;
      sqliteGetStats?: () => Promise<{
        databaseName: string;
        databasePath: string;
        sizeBytes: number;
        sizeKb: number;
        studentsCount: number;
        transfersCount: number;
        requestsCount: number;
        staffCount: number;
      } | null>;
      sqliteBackup?: (targetPath?: string) => Promise<{ success: boolean; path?: string; error?: string }>;
      waConnect?: () => Promise<{ success: boolean; connected: boolean }>;
      waGetStatus?: () => Promise<{ connected: boolean }>;
      waSendMessage?: (options: { phone: string; message: string }) => Promise<{ success: boolean; error?: string }>;
      waDisconnect?: () => Promise<{ success: boolean }>;
      lanGetConfig?: () => Promise<{
        mode: 'standalone' | 'server' | 'client';
        serverHost: string;
        port: number;
        localIp: string;
        isRunning: boolean;
      }>;
      lanSetConfig?: (config: {
        mode: 'standalone' | 'server' | 'client';
        serverHost?: string;
        port?: number;
      }) => Promise<{ success: boolean; config: any; error?: string }>;
      lanTestConnection?: (host: string, port?: number) => Promise<{
        success: boolean;
        serverInfo?: any;
        error?: string;
      }>;
      onLanStoreUpdated?: (callback: (data: { key?: string; value?: unknown; store?: Record<string, unknown> }) => void) => () => void;
      onScanReceived?: (callback: (data: { sessionId: string; image: string }) => void) => () => void;
    };
  }
}

export async function getSqliteDatabaseStats() {
  if (window.mouainDesktop?.sqliteGetStats) {
    return window.mouainDesktop.sqliteGetStats();
  }
  return null;
}

export async function backupSqliteDatabase(targetPath?: string) {
  if (window.mouainDesktop?.sqliteBackup) {
    return window.mouainDesktop.sqliteBackup(targetPath);
  }
  return { success: false, error: 'غير متاح خارج تطبيق سطح المكتب' };
}

export function isElectronApp(): boolean {
  return typeof window !== 'undefined' && Boolean(window.mouainDesktop?.isElectron);
}

/**
 * Detect if running in a phone/external browser via LAN server
 * (no Electron IPC available, page served by LAN HTTP server)
 */
export function isLanBrowserMode(): boolean {
  return typeof window !== 'undefined' && !window.mouainDesktop?.isElectron;
}

/**
 * LAN Browser Bridge — provides data operations via HTTP fetch
 * when the app is loaded in a phone/external browser from the LAN server.
 */
const LAN_API_BASE = typeof window !== 'undefined' ? window.location.origin : '';

export const lanBrowserBridge = {
  async getStore(lang?: string): Promise<Record<string, unknown>> {
    try {
      const res = await fetch(`${LAN_API_BASE}/api/store${lang ? `?lang=${lang}` : ''}`);
      if (!res.ok) return {};
      return await res.json();
    } catch (err) {
      console.error('[LAN Browser] Failed to fetch store:', err);
      return {};
    }
  },

  async getItem(key: string): Promise<unknown> {
    try {
      const store = await this.getStore();
      return store[key] ?? null;
    } catch {
      return null;
    }
  },

  async setItem(key: string, value: unknown, lang?: string): Promise<boolean> {
    try {
      const res = await fetch(`${LAN_API_BASE}/api/set-item`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value, lang }),
      });
      const json = await res.json();
      return json.success === true;
    } catch (err) {
      console.error('[LAN Browser] Failed to set item:', err);
      return false;
    }
  },

  async saveAll(data: Record<string, unknown>, lang?: string): Promise<boolean> {
    try {
      const res = await fetch(`${LAN_API_BASE}/api/save-all${lang ? `?lang=${lang}` : ''}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      return json.success === true;
    } catch (err) {
      console.error('[LAN Browser] Failed to save all:', err);
      return false;
    }
  },

  async getStatus(): Promise<any> {
    try {
      const res = await fetch(`${LAN_API_BASE}/api/status`);
      return await res.json();
    } catch {
      return null;
    }
  },
};

/**
 * Initializes persistent store at app startup.
 * Migrates existing browser localStorage into %APPDATA% on first run,
 * or synchronizes %APPDATA% into localStorage for instant synchronous hydration.
 */
export async function initPersistentStore(
  storageKeys: Record<string, string>,
  lang?: 'ar' | 'fr'
): Promise<boolean> {
  const activeLang = lang || (localStorage.getItem('mouain_language_v1') === 'fr' ? 'fr' : 'ar');

  // LAN Browser Mode: load data from server API
  if (isLanBrowserMode()) {
    try {
      const serverStore = await lanBrowserBridge.getStore(activeLang);
      const keys = Object.keys(serverStore || {});
      if (keys.length > 0) {
        for (const [key, value] of Object.entries(serverStore)) {
          try {
            if (typeof value === 'string') {
              localStorage.setItem(key, value);
            } else {
              localStorage.setItem(key, JSON.stringify(value));
            }
          } catch {}
        }
      }
      // Mark as LAN browser mode in localStorage
      localStorage.setItem('mouain_lan_browser_mode', 'true');
      return true;
    } catch (err) {
      console.error('[LAN Browser] Error loading initial store:', err);
      return false;
    }
  }

  if (!isElectronApp() || !window.mouainDesktop) {
    return false;
  }

  try {
    const desktopStore = await window.mouainDesktop.getStore(activeLang);
    const diskKeys = Object.keys(desktopStore || {});

    if (diskKeys.length > 0) {
      // Store on disk has data: synchronize to localStorage so synchronous initial state hooks load disk data
      for (const [key, value] of Object.entries(desktopStore)) {
        try {
          if (typeof value === 'string') {
            localStorage.setItem(key, value);
          } else {
            localStorage.setItem(key, JSON.stringify(value));
          }
        } catch {
          // ignore quota error
        }
      }
      return true;
    } else {
      // If store is empty on Arabic first run: migrate all existing localStorage keys to %APPDATA%
      if (activeLang === 'ar') {
        const migrationBundle: Record<string, unknown> = {};
        const allTargetKeys = Object.values(storageKeys);

        for (const key of allTargetKeys) {
          const val = localStorage.getItem(key);
          if (val !== null) {
            try {
              migrationBundle[key] = JSON.parse(val);
            } catch {
              migrationBundle[key] = val;
            }
          }
        }

        // Also migrate license & device keys
        const licenseVal = localStorage.getItem('mouain_license_state_v1');
        if (licenseVal) {
          try {
            migrationBundle['mouain_license_state_v1'] = JSON.parse(licenseVal);
          } catch {
            migrationBundle['mouain_license_state_v1'] = licenseVal;
          }
        }

        if (Object.keys(migrationBundle).length > 0) {
          await window.mouainDesktop.saveAll(migrationBundle, 'ar');
        }
      }
      return true;
    }
  } catch (err) {
    console.error('Error during initPersistentStore:', err);
    return false;
  }
}

/**
 * Cleanly switch language stores: saves current language data to disk,
 * loads the target language store, and updates localStorage.
 */
export async function switchLanguageStorage(
  oldLang: 'ar' | 'fr',
  newLang: 'ar' | 'fr',
  storageKeys: Record<string, string>
): Promise<void> {
  flushPendingWrites();

  const allTargetKeys = Object.values(storageKeys);
  const currentBundle: Record<string, unknown> = {};
  for (const k of allTargetKeys) {
    const val = localStorage.getItem(k);
    if (val !== null) {
      try {
        currentBundle[k] = JSON.parse(val);
      } catch {
        currentBundle[k] = val;
      }
    }
  }

  // Backup in localStorage under language namespace
  try {
    localStorage.setItem(`mouain_backup_store_${oldLang}`, JSON.stringify(currentBundle));
  } catch {}

  // Remove current keys from localStorage so new language defaults or disk store take effect
  for (const k of allTargetKeys) {
    localStorage.removeItem(k);
  }

  if (isElectronApp() && window.mouainDesktop?.switchLanguage) {
    try {
      if (Object.keys(currentBundle).length > 0) {
        await window.mouainDesktop.saveAll(currentBundle, oldLang);
      }
      const res = await window.mouainDesktop.switchLanguage(newLang);
      const newStore = res?.store || {};
      for (const [key, value] of Object.entries(newStore)) {
        try {
          if (typeof value === 'string') {
            localStorage.setItem(key, value);
          } else {
            localStorage.setItem(key, JSON.stringify(value));
          }
        } catch {}
      }
    } catch (e) {
      console.error('Error switching language store in Electron:', e);
    }
  } else {
    // Browser fallback: restore previous session for newLang if it exists
    const savedNew = localStorage.getItem(`mouain_backup_store_${newLang}`);
    if (savedNew) {
      try {
        const parsed = JSON.parse(savedNew);
        for (const [key, value] of Object.entries(parsed)) {
          localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
        }
      } catch {}
    }
  }
}

export async function bootstrapAfterPersistentStore(
  storageKeys: Record<string, string>,
  startApp: () => void
): Promise<void> {
  const initialized = await initPersistentStore(storageKeys);
  if (isElectronApp() && !initialized) {
    throw new Error('تعذر تحميل بيانات التطبيق من تخزين Electron.');
  }
  if (isLanBrowserMode() && !initialized) {
    console.warn('[LAN Browser] Could not load data from server, using local storage fallback.');
  }
  startApp();
}

// Debounce map for writing to disk
const pendingWrites = new Map<string, unknown>();
let flushTimeout: number | null = null;

function flushPendingWrites() {
  if (!isElectronApp() || !window.mouainDesktop || pendingWrites.size === 0) {
    return;
  }

  const batch: Record<string, unknown> = {};
  pendingWrites.forEach((value, key) => {
    batch[key] = value;
  });
  pendingWrites.clear();

  void window.mouainDesktop
    .saveAll(batch)
    .then((saved) => {
      if (!saved) {
        window.dispatchEvent(
          new CustomEvent('app:toast', {
            detail: {
              text: 'الترخيص غير نشط. لم يتم حفظ التعديلات؛ العرض والنسخ الاحتياطي والتصدير والاستعادة متاحة.',
              variant: 'info',
            },
          })
        );
      }
    })
    .catch((error: unknown) => {
      window.dispatchEvent(
        new CustomEvent('app:toast', {
          detail: {
            text: `تعذر حفظ بيانات المؤسسة: ${error instanceof Error ? error.message : String(error)}`,
            variant: 'info',
          },
        })
      );
    });
}

/**
 * Universal safe save function.
 * Always saves immediately to localStorage and schedules an atomic write to %APPDATA% file.
 */
export function savePersistentItem<T>(key: string, value: T): void {
  // 1. Synchronous localStorage save
  try {
    const serialized = JSON.stringify(value);
    localStorage.setItem(key, serialized);
  } catch (err) {
    console.warn(`localStorage quota warning for key ${key}:`, err);
  }

  // 2. LAN Browser Mode: send to server via HTTP
  if (isLanBrowserMode()) {
    lanBrowserBridge.setItem(key, value).catch((err) => {
      console.warn('[LAN Browser] Failed to save item to server:', err);
      window.dispatchEvent(
        new CustomEvent('app:toast', {
          detail: {
            text: 'تعذر الحفظ على الخادم الرئيسي. تحقق من اتصال الشبكة.',
            variant: 'info',
          },
        })
      );
    });
    return;
  }

  // 3. Electron independent disk storage
  if (isElectronApp() && window.mouainDesktop) {
    pendingWrites.set(key, value);
    if (flushTimeout !== null) {
      window.clearTimeout(flushTimeout);
    }
    flushTimeout = window.setTimeout(() => {
      flushPendingWrites();
      flushTimeout = null;
    }, 800);
  }
}

/**
 * Open independent AppData database folder in Windows Explorer
 */
export async function openAppDataFolder(): Promise<boolean> {
  if (isElectronApp() && window.mouainDesktop) {
    return window.mouainDesktop.openDataFolder();
  }
  return false;
}

/**
 * Create a manual timestamped snapshot in %APPDATA%/backups/
 */
export async function createDesktopBackup(label?: string) {
  if (isElectronApp() && window.mouainDesktop) {
    flushPendingWrites();
    return window.mouainDesktop.createBackup(label);
  }
  return null;
}

/**
 * List available desktop backups
 */
export async function listDesktopBackups() {
  if (isElectronApp() && window.mouainDesktop) {
    return window.mouainDesktop.listBackups();
  }
  return [];
}

/**
 * Restore a desktop backup and refresh the app
 */
export async function restoreDesktopBackup(fileName: string) {
  if (isElectronApp() && window.mouainDesktop) {
    const res = await window.mouainDesktop.restoreBackup(fileName);
    if (res.success && res.store) {
      // sync restored store to localStorage
      for (const [k, v] of Object.entries(res.store)) {
        try {
          localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
        } catch {}
      }
      window.location.reload();
      return true;
    }
  }
  return false;
}

/**
 * Get system and network information
 */
export async function getDesktopSystemInfo() {
  if (isElectronApp() && window.mouainDesktop) {
    return window.mouainDesktop.getSystemInfo();
  }
  return null;
}

/**
 * Get detailed storage paths and deployment mode (portable or installed)
 */
export async function getAppStoragePaths() {
  if (isElectronApp() && window.mouainDesktop?.getPaths) {
    return window.mouainDesktop.getPaths();
  }
  return null;
}

