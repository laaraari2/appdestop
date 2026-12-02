const assert = require('node:assert/strict');
const { app, BrowserWindow, safeStorage } = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const userData =
  process.env.MOUAIN_TEST_USER_DATA ||
  fs.mkdtempSync(path.join(os.tmpdir(), 'mouain-client-license-startup-'));
const databaseDir = path.join(userData, 'database');
const storePath = path.join(databaseDir, 'mouain_store.json');
const hasLegacyRecord = process.env.MOUAIN_TEST_LEGACY !== '0';
const legacyRecord = {
  hwid: 'legacy-hwid',
  plan: 'one_year',
  issuedAt: '2025-01-01T00:00:00.000Z',
  expiresAt: '2026-01-01T00:00:00.000Z',
  licenseCode: 'UNVERIFIED-OLD-TOKEN',
};
const sentinel = { students: [{ id: 'preserve-sentinel', name: 'Existing student' }] };

app.setName('MouainClientLicenseStartupTest');
app.setPath('userData', userData);
fs.mkdirSync(databaseDir, { recursive: true });
const initialStore = { schoolInfo: sentinel };
if (hasLegacyRecord) initialStore.mouain_license_state_v1 = legacyRecord;
fs.writeFileSync(storePath, JSON.stringify(initialStore), 'utf8');

require('../electron/main.cjs');

async function waitForFile(filePath, timeoutMs = 10000) {
  const endTime = Date.now() + timeoutMs;
  while (Date.now() < endTime) {
    if (fs.existsSync(filePath)) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Timed out waiting for ${filePath}`);
}

async function waitForWindow(timeoutMs = 15000) {
  const endTime = Date.now() + timeoutMs;
  while (Date.now() < endTime) {
    const window = BrowserWindow.getAllWindows()[0];
    if (window && !window.webContents.isLoading()) return window;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Timed out waiting for the application window.');
}

app.whenReady().then(async () => {
  try {
    assert.equal(safeStorage.isEncryptionAvailable(), true);
    const runtimePath = path.join(userData, 'license-runtime.dpapi.json');
    const markerPath = path.join(userData, 'license-transition-checked.json');
    await waitForFile(runtimePath);
    await waitForFile(markerPath);

    const envelope = JSON.parse(fs.readFileSync(runtimePath, 'utf8'));
    assert.equal(envelope.format, 'mouain-license-runtime-dpapi-v1');
    const protectedState = JSON.parse(
      safeStorage.decryptString(Buffer.from(envelope.encryptedData, 'base64'))
    );
    assert.equal(protectedState.ledger.current, null);
    if (hasLegacyRecord) {
      assert.equal(protectedState.graceRecord.legacyRecordHash.length, 64);
      assert.equal(
        new Date(protectedState.graceRecord.expiresAt).getTime() -
          new Date(protectedState.graceRecord.startedAt).getTime(),
        90 * 24 * 60 * 60 * 1000
      );
    } else {
      assert.equal(protectedState.graceRecord, null);
    }
    assert.equal(fs.readFileSync(runtimePath, 'utf8').includes('UNVERIFIED-OLD-TOKEN'), false);

    const persistedStore = JSON.parse(fs.readFileSync(storePath, 'utf8'));
    assert.deepEqual(persistedStore.schoolInfo, sentinel);
    if (hasLegacyRecord) {
      assert.deepEqual(persistedStore.mouain_license_state_v1, legacyRecord);
    } else {
      assert.equal(protectedState.graceRecord, null);
    }

    const window = await waitForWindow();
    const canWrite = await window.webContents.executeJavaScript(
      'window.mouainDesktop.saveAll({ licenseGateProbe: "saved" })'
    );
    assert.equal(canWrite, hasLegacyRecord);
    if (hasLegacyRecord) {
      assert.equal(JSON.parse(fs.readFileSync(storePath, 'utf8')).licenseGateProbe, 'saved');
    } else {
      assert.equal(
        Object.hasOwn(JSON.parse(fs.readFileSync(storePath, 'utf8')), 'licenseGateProbe'),
        false
      );
    }

    const backupResult = await window.webContents.executeJavaScript(
      'window.mouainDesktop.createBackup("license-test")'
    );
    assert.equal(backupResult.success, true);
    const restoreResult = await window.webContents.executeJavaScript(
      `window.mouainDesktop.restoreBackup(${JSON.stringify(backupResult.filename)})`
    );
    assert.equal(restoreResult.success, true);
    assert.equal(fs.existsSync(runtimePath), true);

    console.log(
      hasLegacyRecord
        ? 'Passed: legacy grace, authorized writes, and backup/restore preserve isolated license state.'
        : 'Passed: no grace or paid writes without legacy data; backup/restore remain available.'
    );
    if (!process.env.MOUAIN_TEST_USER_DATA) {
      console.log(`Temporary test data remains at ${userData}.`);
    }
    process.exitCode = 0;
  } catch (error) {
    console.error('Failed: client license startup isolation test.', error);
    process.exitCode = 1;
  } finally {
    app.quit();
  }
});

