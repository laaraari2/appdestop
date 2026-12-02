const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const electronPath = require('electron');
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mouain-client-license-run-'));
const userData = path.join(tempRoot, 'userData');
fs.mkdirSync(userData, { recursive: true });

let result;
try {
  result = spawnSync(
    electronPath,
    [path.join(__dirname, 'client-license-startup-electron.cjs')],
    {
      env: { ...process.env, MOUAIN_TEST_USER_DATA: userData },
      stdio: 'inherit',
      windowsHide: true,
    }
  );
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
  console.error('Unable to run the Electron integration test.', result.error);
  process.exitCode = 1;
} else {
  process.exitCode = result?.status ?? 1;
}
