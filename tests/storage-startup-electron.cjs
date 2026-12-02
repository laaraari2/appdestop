const assert = require('node:assert/strict');
const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const testUserData = fs.mkdtempSync(path.join(os.tmpdir(), 'mouain-storage-startup-'));
const databaseDir = path.join(testUserData, 'database');
const storeFile = path.join(databaseDir, 'mouain_store.json');
let store;

app.setName('MouainStorageStartupTest');
app.setPath('userData', testUserData);

app.on('will-quit', () => {
  fs.rmSync(testUserData, { recursive: true, force: true });
});

app.whenReady().then(async () => {
  fs.mkdirSync(databaseDir, { recursive: true });
  store = {
    mouain_school_info_v1: {
      academy: 'Test academy',
      directorate: 'Test directorate',
      institution: 'Existing institution sentinel',
      academicYear: '2026/2027',
      otherAppsUrl: '',
      directorName: '',
      supervisorName: '',
      city: '',
      institutionType: 'عمومي',
      founderName: '',
      authorizationNumber: '',
    },
    mouain_app_settings_v1: {
      deductionPerHour: 0.5,
      minConductScore: 8,
      absenceAlertHours: 6,
      defaultSemester: 'الأسدوس الأول',
      showHijriDate: true,
    },
    mouain_students_v1: [
      {
        id: 'existing-student-sentinel',
        massarCode: 'TEST000001',
        lastName: 'اختبار',
        firstName: 'بيانات موجودة',
        className: 'قسم الاختبار',
        level: 'مستوى الاختبار',
        birthDate: '2010-01-01',
        gender: 'ذكر',
        status: 'متمدرس',
        repeater: false,
        fileNumber: '1',
        shelfCode: 'A1',
        missingDocs: [],
        guardianName: 'ولي الاختبار',
        guardianPhone: '0600000000',
        justifiedHours: 0,
        unjustifiedHours: 0,
        ccScore: 15,
        examScore: 16,
        n4Score: 16,
        conductScore: 18,
      },
    ],
    mouain_license_state_v1: {
      hwid: 'MA-TEST-HWID',
      plan: 'trial_once',
      deviceTier: 'single_pc',
      maxSeats: 1,
      seats: [],
      issuedAt: '2026-01-01T00:00:00.000Z',
      expiresAt: '2026-01-15T00:00:00.000Z',
      lastSeenAt: '2026-01-01T00:00:00.000Z',
      trialUsedOnDevice: true,
      clockTampered: false,
      signatureValid: false,
      licenseCode: 'STORAGE_TEST_LICENSE',
    },
  };
  fs.writeFileSync(storeFile, JSON.stringify(store, null, 2), 'utf8');

  ipcMain.handle('mouain:get-store', async () => store);
  ipcMain.handle('mouain:save-all', async (_event, data) => {
    store = { ...store, ...data };
    const tempFile = `${storeFile}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tempFile, storeFile);
    return true;
  });

  const win = new BrowserWindow({
    show: false,
    width: 1280,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, '../electron/preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
    },
  });

  try {
    await win.loadFile(path.join(__dirname, '../dist/index.html'));
    await new Promise((resolve) => setTimeout(resolve, 1200));

    const localData = await win.webContents.executeJavaScript(`({
      schoolInfo: JSON.parse(localStorage.getItem('mouain_school_info_v1') || 'null'),
      students: JSON.parse(localStorage.getItem('mouain_students_v1') || 'null'),
      license: JSON.parse(localStorage.getItem('mouain_license_state_v1') || 'null')
    })`);
    const persistedData = JSON.parse(fs.readFileSync(storeFile, 'utf8'));

    assert.equal(localData.schoolInfo.institution, 'Existing institution sentinel');
    assert.equal(localData.students[0].id, 'existing-student-sentinel');
    assert.equal(localData.license.licenseCode, 'STORAGE_TEST_LICENSE');
    assert.equal(persistedData.mouain_school_info_v1.institution, 'Existing institution sentinel');
    assert.equal(persistedData.mouain_students_v1[0].id, 'existing-student-sentinel');

    console.log('Passed: Electron startup preserved existing school, student, and license records.');
    process.exitCode = 0;
  } catch (error) {
    console.error('Failed: Electron startup changed or failed to load existing records.', error);
    process.exitCode = 1;
  } finally {
    if (!win.isDestroyed()) win.destroy();
    app.quit();
  }
});
