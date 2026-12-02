const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const electronPath = require('electron');
const testFiles = [
  'license-runtime-storage-electron.cjs',
  'license-manager-storage-electron.cjs',
];

for (const testFile of testFiles) {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mouain-license-storage-run-'));
  const userData = path.join(tempRoot, 'userData');
  fs.mkdirSync(userData, { recursive: true });

  let result;
  try {
    result = spawnSync(electronPath, [path.join(__dirname, testFile)], {
      env: { ...process.env, MOUAIN_TEST_USER_DATA: userData },
      stdio: 'inherit',
      windowsHide: true,
    });
  } finally {
    try {
      fs.rmSync(tempRoot, {
        recursive: true,
        force: true,
        maxRetries: 10,
        retryDelay: 200,
      });
    } catch (error) {
      console.error(`Unable to remove isolated test folder ${tempRoot}.`, error);
      if (result?.status === 0) result.status = 1;
    }
  }

  if (result?.error) {
    console.error(`Unable to run the Electron storage test ${testFile}.`, result.error);
    process.exitCode = 1;
    break;
  }
  if (result?.status !== 0) {
    process.exitCode = result?.status ?? 1;
    break;
  }
}
