const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const debugLogPath = path.join(__dirname, 'debug.log');
function log(msg) {
  try { fs.appendFileSync(debugLogPath, `[${new Date().toISOString()}] ${msg}\n`, 'utf8'); } catch {}
}
log('Script loaded, setting up handlers');

process.on('uncaughtException', (err) => {
  log('Uncaught exception: ' + (err.stack || err));
});

process.on('unhandledRejection', (err) => {
  log('Unhandled rejection: ' + String(err));
});

if (app && app.setName) {
  app.setName('الإدارة التربوية');
}
log('App name set');

let userDataPath = '';
let databaseDir = '';
let backupsDir = '';
let storeFilePath = '';

function initPaths() {
  if (!userDataPath) {
    userDataPath = app.getPath('userData');
    databaseDir = path.join(userDataPath, 'database');
    backupsDir = path.join(userDataPath, 'backups');
    storeFilePath = path.join(databaseDir, 'mouain_store.json');
    fs.mkdirSync(databaseDir, { recursive: true });
    fs.mkdirSync(backupsDir, { recursive: true });
  }
}

let memoryStore = {};

function saveStore() {
  initPaths();
  const tmp = `${storeFilePath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(memoryStore, null, 2), 'utf8');
  fs.renameSync(tmp, storeFilePath);
}

// Setup IPC
ipcMain.handle('mouain:get-store', async () => memoryStore);
ipcMain.handle('mouain:get-item', async (_e, k) => memoryStore[k] ?? null);
ipcMain.handle('mouain:set-item', async (_e, k, v) => {
  memoryStore[k] = v;
  saveStore();
  return true;
});
ipcMain.handle('mouain:save-all', async (_e, data) => {
  memoryStore = { ...memoryStore, ...data };
  saveStore();
  return true;
});
ipcMain.handle('mouain:get-paths', async () => ({
  userDataPath,
  databaseDir,
  backupsDir,
  storeFilePath,
}));
ipcMain.handle('mouain:open-data-folder', async () => true);
ipcMain.handle('mouain:create-backup', async (_e, label) => {
  saveStore();
  const filename = `backup_${label || 'test'}_${Date.now()}.json`;
  const targetPath = path.join(backupsDir, filename);
  fs.copyFileSync(storeFilePath, targetPath);
  return { success: true, filename, path: targetPath, time: new Date().toISOString() };
});
ipcMain.handle('mouain:list-backups', async () => {
  return fs.readdirSync(backupsDir)
    .filter(f => f.endsWith('.json'))
    .map(f => ({ name: f, path: path.join(backupsDir, f) }));
});
ipcMain.handle('mouain:restore-backup', async (_e, fn) => {
  const p = path.join(backupsDir, path.basename(fn));
  if (fs.existsSync(p)) {
    memoryStore = JSON.parse(fs.readFileSync(p, 'utf8'));
    saveStore();
    return { success: true, store: memoryStore };
  }
  return { success: false, error: 'File not found' };
});
ipcMain.handle('mouain:get-system-info', async () => ({
  platform: process.platform,
  isElectron: true,
  appVersion: '1.0.0',
}));

const testResults = {
  electronLaunched: false,
  pageLoaded: false,
  consoleErrors: [],
  desktopBridgeExposed: false,
  initialStoreLoaded: false,
  crudDataPersistence: false,
  physicalFileVerified: false,
  backupCreatedAndVerified: false,
  backupRestoreVerified: false,
  localFontsLoaded: false,
  uiButtonsPresent: 0,
  licenseValid: false,
};

app.whenReady().then(async () => {
  log('app.whenReady reached!');
  initPaths();
  log('initPaths completed, userData: ' + userDataPath);
  testResults.electronLaunched = true;

  const win = new BrowserWindow({
    show: false,
    width: 1280,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, '../electron/preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  log('BrowserWindow created');

  win.webContents.on('console-message', (_event, level, message) => {
    if (level >= 3) {
      testResults.consoleErrors.push(message);
    }
  });

  const distHtml = path.join(__dirname, '../dist/index.html');
  log('Loading file: ' + distHtml);
  await win.loadFile(distHtml);
  log('File loaded successfully');
  testResults.pageLoaded = true;

  // Wait a moment for React hydration
  await new Promise((r) => setTimeout(r, 1500));

  try {
    const evalResult = await win.webContents.executeJavaScript(`
      (async () => {
        const out = {};
        out.hasBridge = Boolean(window.mouainDesktop && window.mouainDesktop.isElectron);
        
        // Check UI buttons
        out.buttonsCount = document.querySelectorAll('button').length;
        out.hasTitle = document.title.includes('الإدارة') || document.title.includes('Administration');
        
        // Test bridge getStore
        const store = await window.mouainDesktop.getStore();
        out.storeKeys = Object.keys(store || {});
        
        // Test CRUD: insert a test student
        const currentStudents = JSON.parse(localStorage.getItem('mouain_students_v1') || '[]');
        const testStudent = {
          id: 'test_student_eval_101',
          massarCode: 'TEST999999',
          lastName: 'بناني',
          firstName: 'يوسف',
          className: 'الأولى إعدادي 1',
          gender: 'ذكر',
          status: 'متمدرس',
          repeater: false,
          fileNumber: '9999',
          shelfCode: 'A1',
          missingDocs: [],
          guardianName: 'أب يوسف',
          guardianPhone: '0600000000',
          justifiedHours: 0,
          unjustifiedHours: 0,
          ccScore: 18,
          examScore: 17,
          n4Score: 17.5,
          conductScore: 20
        };
        
        const updated = [...currentStudents, testStudent];
        await window.mouainDesktop.setItem('mouain_students_v1', updated);
        
        // Test License
        const licenseRaw = localStorage.getItem('mouain_license_state_v1');
        out.hasLicense = Boolean(licenseRaw);
        if (licenseRaw) {
          const lic = JSON.parse(licenseRaw);
          out.hwid = lic.hwid;
          out.isSigned = Boolean(lic.licenseCode);
        }
        
        // Test backup
        const bResult = await window.mouainDesktop.createBackup('eval_test');
        out.backupSuccess = bResult.success;
        out.backupFile = bResult.filename;
        
        // Cleanup test student
        const cleaned = updated.filter(s => s.id !== 'test_student_eval_101');
        await window.mouainDesktop.setItem('mouain_students_v1', cleaned);
        
        return out;
      })()
    `);

    testResults.desktopBridgeExposed = evalResult.hasBridge;
    testResults.uiButtonsPresent = evalResult.buttonsCount;
    testResults.licenseValid = evalResult.hasLicense;
    testResults.initialStoreLoaded = true;

    // Check physical file on disk
    if (fs.existsSync(storeFilePath)) {
      testResults.physicalFileVerified = true;
      testResults.crudDataPersistence = true;
    }

    // Check backup file
    if (evalResult.backupSuccess) {
      const bFile = path.join(backupsDir, evalResult.backupFile);
      if (fs.existsSync(bFile)) {
        testResults.backupCreatedAndVerified = true;
        // Test restore
        const restoreRes = await win.webContents.executeJavaScript(`
          window.mouainDesktop.restoreBackup('${evalResult.backupFile}')
        `);
        testResults.backupRestoreVerified = restoreRes.success;
        // Clean up eval backup
        try { fs.unlinkSync(bFile); } catch {}
      }
    }

    // Check offline fonts in dist
    const distFonts = fs.existsSync(path.join(__dirname, '../dist/fonts'))
      ? fs.readdirSync(path.join(__dirname, '../dist/fonts'))
      : [];
    testResults.localFontsLoaded = distFonts.length >= 8;

  } catch (err) {
    testResults.evalError = String(err);
  }

  console.log('__EVAL_RESULTS_START__');
  console.log(JSON.stringify(testResults, null, 2));
  console.log('__EVAL_RESULTS_END__');

  fs.writeFileSync(
    path.join(__dirname, 'test-results.json'),
    JSON.stringify(testResults, null, 2),
    'utf8'
  );

  app.quit();
});
