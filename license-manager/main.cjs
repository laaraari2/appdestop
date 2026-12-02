const { app, BrowserWindow, dialog, ipcMain, safeStorage } = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {
  createLicensePayload,
  createRenewalPayload,
  signEnvelope,
  verifyEnvelope,
} = require(app.isPackaged
  ? path.join(process.resourcesPath, 'licenseProtocol.cjs')
  : path.join(__dirname, '..', 'electron', 'licenseProtocol.cjs'));
const { generateProductKey, PLANS } = require(app.isPackaged
  ? path.join(process.resourcesPath, 'activationCode.cjs')
  : path.join(__dirname, '..', 'electron', 'activationCode.cjs'));
const {
  atomicWrite,
  openLicenseDatabase,
  readRows,
  validateBackup,
  withTransaction,
} = require('./database.cjs');
const {
  exportEncryptedKeyBackup,
  loadOrCreateDpapiKey,
  restoreDpapiKey,
} = require('./keyStore.cjs');
const { decryptPortableBackup, encryptPortableBackup } = require('./backupCrypto.cjs');

app.setName('Mouain License Manager');

let managerWindow = null;
let database = null;
let databasePath = '';
let keyPaths = {};
let keyPairs = {};
let keyErrors = {};

function nowIso() {
  return new Date().toISOString();
}

function writeExportFile(filePath, data) {
  const tempPath = `${filePath}.${crypto.randomUUID()}.tmp`;
  try {
    fs.writeFileSync(tempPath, data, { mode: 0o600 });
    fs.renameSync(tempPath, filePath);
  } catch (error) {
    try {
      fs.unlinkSync(tempPath);
    } catch {}
    throw error;
  }
}

function csvCell(value) {
  let text = String(value ?? '');
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function recordEvent({ eventType, customerId = null, licenseId = null, details = {} }) {
  const timestamp = nowIso();
  withTransaction(database, databasePath, safeStorage, () => {
    database.run(
      `INSERT INTO license_events
        (event_id, license_id, customer_id, event_type, details_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [crypto.randomUUID(), licenseId, customerId, eventType, JSON.stringify(details), timestamp]
    );
  });
}

function validateNewLicenseInput(input) {
  if (!input || typeof input !== 'object') throw new Error('بيانات الترخيص غير صالحة.');
  for (const [field, label, maxLength] of [
    ['institution', 'اسم المؤسسة', 256],
    ['responsible', 'اسم المسؤول', 128],
    ['deviceId', 'معرف الجهاز', 256],
  ]) {
    if (typeof input[field] !== 'string' || !input[field].trim() || input[field].length > maxLength) {
      throw new Error(`يرجى إدخال ${label} بشكل صحيح.`);
    }
  }
  if (input.source === 'legacy' && (typeof input.migrationReason !== 'string' || !input.migrationReason.trim())) {
    throw new Error('سبب ترحيل العميل القديم مطلوب للتدقيق.');
  }
  if (input.maxDevices !== 1) {
    throw new Error('إصدار المرحلة الحالية مرتبط بجهاز واحد؛ دعم عدة أجهزة يتطلب تحديث بروتوكول العميل.');
  }
  if (input.plan === 'trial' && ![1, 3, 7, 15].includes(input.durationDays)) {
    throw new Error('مدة التجربة يجب أن تكون يوماً أو 3 أو 7 أو 15 يوماً.');
  }
  if (!['trial', 'monthly', 'annual', 'lifetime'].includes(input.plan)) {
    throw new Error('نوع الاشتراك غير معروف.');
  }
}

function parseStartDate(value, issuedAt) {
  if (!value) return issuedAt;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error('تاريخ بداية الترخيص غير صالح.');
  }
  return date.toISOString();
}

function ensureSigningKey(purpose) {
  const registry = readRows(
    database,
    'SELECT public_key_pem, created_at FROM signing_key_registry WHERE purpose = ?',
    [purpose]
  )[0];
  if (fs.existsSync(keyPaths[purpose])) {
    try {
      const pair = loadOrCreateDpapiKey(keyPaths[purpose], purpose, safeStorage);
      if (registry && registry.public_key_pem !== pair.publicKeyPem) {
        throw new Error('Stored key does not match the signing-key registry.');
      }
      if (!registry) {
        if (purpose === 'license') {
          const issuedFiles = readRows(database, 'SELECT signed_license FROM licenses');
          if (
            issuedFiles.some(
              (row) => !verifyEnvelope(row.signed_license, pair.publicKeyPem, 'LICENSE').valid
            )
          ) {
            throw new Error('Existing licenses do not match this key; refusing key replacement.');
          }
        }
        withTransaction(database, databasePath, safeStorage, () => {
          database.run(
            'INSERT INTO signing_key_registry (purpose, public_key_pem, created_at) VALUES (?, ?, ?)',
            [purpose, pair.publicKeyPem, pair.createdAt]
          );
        });
      }
      delete keyErrors[purpose];
      return pair;
    } catch (error) {
      keyErrors[purpose] = error instanceof Error ? error.message : String(error);
      return null;
    }
  }

  if (registry) {
    keyErrors[purpose] = 'المفتاح الخاص غير موجود؛ استعد النسخة المطابقة قبل إصدار ملفات جديدة.';
    return null;
  }
  if (
    purpose === 'license' &&
    readRows(database, 'SELECT license_id FROM licenses LIMIT 1').length > 0
  ) {
    keyErrors[purpose] = 'قاعدة التراخيص موجودة لكن سجل المفتاح غائب؛ لن يتم توليد مفتاح بديل.';
    return null;
  }

  const pair = loadOrCreateDpapiKey(keyPaths[purpose], purpose, safeStorage);
  const timestamp = nowIso();
  withTransaction(database, databasePath, safeStorage, () => {
    database.run(
      'INSERT INTO signing_key_registry (purpose, public_key_pem, created_at) VALUES (?, ?, ?)',
      [purpose, pair.publicKeyPem, timestamp]
    );
  });
  return pair;
}

function getDashboard() {
  const customers = readRows(
    database,
    `SELECT customer_id, institution, responsible, contact, created_at, source, migration_reason
     FROM customers ORDER BY created_at DESC`
  );
  const licenses = readRows(
    database,
    `SELECT l.license_id, l.customer_id, c.institution, c.responsible, l.device_id,
            l.plan, l.issued_at, l.starts_at, l.expires_at, l.max_devices, l.status,
            l.renewal_sequence, l.last_renewed_at, l.created_at
     FROM licenses l JOIN customers c ON c.customer_id = l.customer_id
     ORDER BY l.created_at DESC`
  );
  const events = readRows(
    database,
    `SELECT event_id, license_id, customer_id, event_type, details_json, created_at
     FROM license_events ORDER BY created_at DESC LIMIT 100`
  );
  return {
    customers,
    licenses,
    events,
    publicKeys: {
      license:
        keyPairs.license?.publicKeyPem ??
        readRows(database, 'SELECT public_key_pem FROM signing_key_registry WHERE purpose = ?', [
          'license',
        ])[0]?.public_key_pem ??
        '',
      update:
        keyPairs.update?.publicKeyPem ??
        readRows(database, 'SELECT public_key_pem FROM signing_key_registry WHERE purpose = ?', [
          'update',
        ])[0]?.public_key_pem ??
        '',
    },
    keyErrors,
    safeStorageAvailable: safeStorage.isEncryptionAvailable(),
  };
}

function createManagerWindow() {
  managerWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1050,
    minHeight: 700,
    title: 'Mouain License Manager',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  managerWindow.loadFile(path.join(__dirname, 'index.html'));
  managerWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  managerWindow.on('closed', () => {
    managerWindow = null;
  });
}

function registerIpcHandlers() {
  ipcMain.handle('license-manager:get-dashboard', async () => getDashboard());

  ipcMain.handle('license-manager:generate-product-key', async (_event, input) => {
    const planCode = input?.planCode || 'Y';
    const institution = input?.institution?.trim() || 'عميل مباشر';
    const key = generateProductKey(planCode);
    const planMeta = PLANS[planCode];

    // Log the generated product key event in database
    try {
      database.run(
        `INSERT INTO audit_events (event_id, event_type, license_id, payload, created_at)
         VALUES (?, ?, ?, ?, ?)`,
        [
          crypto.randomUUID(),
          'PRODUCT_KEY_GENERATED',
          key,
          JSON.stringify({ plan: planMeta.plan, durationDays: planMeta.durationDays, institution }),
          nowIso(),
        ]
      );
      persistDatabase();
    } catch (e) {
      console.warn('Failed to record audit event for generated key:', e);
    }

    return {
      success: true,
      key,
      plan: planMeta,
      institution,
    };
  });

  ipcMain.handle('license-manager:create-license', async (_event, input) => {
    if (!keyPairs.license) throw new Error('مفتاح التوقيع غير متاح؛ استعد النسخة الاحتياطية المطابقة.');
    validateNewLicenseInput(input);
    const deviceId = input.deviceId.trim();
    if (input.plan === 'trial') {
      const previousTrial = readRows(
        database,
        `SELECT license_id FROM licenses
         WHERE device_id = ? AND plan = 'trial' LIMIT 1`,
        [deviceId]
      );
      if (previousTrial.length) throw new Error('سبق إصدار تجربة لهذا الجهاز؛ لن يصدر المدير تجربة ثانية.');
    }

    const issuedAt = nowIso();
    const startsAt = parseStartDate(input.startsAt, issuedAt);
    const customerId = crypto.randomUUID();
    const payload = createLicensePayload({
      customerId,
      institution: input.institution.trim(),
      deviceId,
      plan: input.plan,
      maxDevices: input.maxDevices,
      issuedAt,
      startsAt,
      ...(input.plan === 'trial' ? { durationDays: input.durationDays } : {}),
    });
    const signedFile = signEnvelope('LICENSE', payload, keyPairs.license.privateKeyPem);
    const defaultPath = path.join(app.getPath('downloads'), `${payload.licenseId}.lic`);
    const { filePath, canceled } = await dialog.showSaveDialog(managerWindow, {
      title: 'حفظ ملف الترخيص الموقع',
      defaultPath,
      filters: [{ name: 'ملف الترخيص (*.lic)', extensions: ['lic'] }],
    });
    if (canceled || !filePath) return { canceled: true };

    const signedLicense = JSON.parse(signedFile);
    const verification = verifyEnvelope(signedFile, keyPairs.license.publicKeyPem, 'LICENSE');
    if (!verification.valid) throw new Error(`فشل التحقق من الملف الذي تم إصداره: ${verification.reason}`);
    const createdAt = nowIso();
    const source = input.source === 'legacy' ? 'legacy' : 'new';
    const migrationReason = source === 'legacy' ? input.migrationReason.trim() : '';

    writeExportFile(filePath, signedFile);
    try {
      withTransaction(database, databasePath, safeStorage, () => {
        if (input.plan === 'trial') {
          const existingTrial = readRows(
            database,
            `SELECT license_id FROM licenses WHERE device_id = ? AND plan = 'trial' LIMIT 1`,
            [deviceId]
          );
          if (existingTrial.length) throw new Error('سبق إصدار تجربة لهذا الجهاز.');
        }
        database.run(
          `INSERT INTO customers
          (customer_id, institution, responsible, contact, created_at, source, migration_reason)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            customerId,
            input.institution.trim(),
            input.responsible.trim(),
            typeof input.contact === 'string' ? input.contact.trim() : '',
            createdAt,
            source,
            migrationReason,
          ]
        );
        database.run(
          `INSERT INTO licenses
          (license_id, customer_id, device_id, plan, issued_at, starts_at, expires_at,
           max_devices, status, renewal_sequence, chain_head_hash, signed_license,
           last_renewed_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', 0, ?, ?, NULL, ?, ?)`,
          [
            payload.licenseId,
            customerId,
            deviceId,
            payload.plan,
            issuedAt,
            startsAt,
            payload.expiresAt,
            payload.maxDevices,
            verification.fileHash,
            JSON.stringify(signedLicense),
            createdAt,
            createdAt,
          ]
        );
        database.run(
          `INSERT INTO devices (license_id, device_id, label, status, linked_at)
         VALUES (?, ?, ?, 'active', ?)`,
          [payload.licenseId, deviceId, input.deviceLabel?.trim() || '', createdAt]
        );
        database.run(
          `INSERT INTO license_events
          (event_id, license_id, customer_id, event_type, details_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
          [
            crypto.randomUUID(),
            payload.licenseId,
            customerId,
            source === 'legacy' ? 'legacy_migrated_license_issued' : 'license_issued',
            JSON.stringify({
              plan: payload.plan,
              deviceId,
              maxDevices: payload.maxDevices,
              source,
              migrationReason,
            }),
            createdAt,
          ]
        );
      });
    } catch (error) {
      try {
        fs.unlinkSync(filePath);
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          'Failed to record the license and remove its unrecorded export.'
        );
      }
      throw error;
    }
    return { success: true, filePath, licenseId: payload.licenseId };
  });

  ipcMain.handle('license-manager:create-renewal', async (_event, input) => {
    if (!keyPairs.license) throw new Error('مفتاح التوقيع غير متاح؛ استعد النسخة الاحتياطية المطابقة.');
    if (!input || typeof input !== 'object') throw new Error('بيانات التجديد غير صالحة.');
    const rows = readRows(
      database,
      `SELECT license_id, customer_id, device_id, plan, expires_at, renewal_sequence,
              chain_head_hash, status
       FROM licenses WHERE license_id = ?`,
      [input?.licenseId]
    );
    const license = rows[0];
    if (!license) throw new Error('الترخيص غير موجود.');
    if (license.status !== 'active') throw new Error('لا يمكن تجديد ترخيص موقوف أو ملغى.');
    if (license.plan === 'lifetime' || !license.expires_at) {
      throw new Error('الترخيص الدائم لا يحتاج إلى تجديد.');
    }
    if (license.plan === 'trial') throw new Error('لا يمكن تمديد النسخة التجريبية بملف تجديد.');
    const issuedAt = nowIso();
    const state = {
      licenseId: license.license_id,
      deviceId: license.device_id,
      plan: license.plan,
      expiresAt: license.expires_at,
      renewalSequence: license.renewal_sequence,
      chainHeadHash: license.chain_head_hash,
    };
    const payload = createRenewalPayload(state, issuedAt, input.extension);
    const signedFile = signEnvelope('RENEWAL', payload, keyPairs.license.privateKeyPem);
    const verification = verifyEnvelope(signedFile, keyPairs.license.publicKeyPem, 'RENEWAL');
    if (!verification.valid) throw new Error(`فشل التحقق من ملف التجديد: ${verification.reason}`);
    const { filePath, canceled } = await dialog.showSaveDialog(managerWindow, {
      title: 'حفظ ملف التجديد الموقع',
      defaultPath: path.join(app.getPath('downloads'), `RENEWAL-${license.license_id}-${payload.sequence}.lic`),
      filters: [{ name: 'ملف التجديد (*.lic)', extensions: ['lic'] }],
    });
    if (canceled || !filePath) return { canceled: true };

    const createdAt = nowIso();
    writeExportFile(filePath, signedFile);
    try {
      withTransaction(database, databasePath, safeStorage, () => {
        const current = readRows(
          database,
          `SELECT expires_at, renewal_sequence, chain_head_hash, status
           FROM licenses WHERE license_id = ?`,
          [license.license_id]
        )[0];
        if (
          !current ||
          current.status !== 'active' ||
          current.expires_at !== license.expires_at ||
          current.renewal_sequence !== license.renewal_sequence ||
          current.chain_head_hash !== license.chain_head_hash
        ) {
          throw new Error('تغيرت حالة الترخيص أثناء الإصدار؛ لم يتم تسجيل هذا التجديد.');
        }
        database.run(
          `UPDATE licenses SET expires_at = ?, renewal_sequence = ?, chain_head_hash = ?,
          last_renewed_at = ?, updated_at = ? WHERE license_id = ?`,
          [
            payload.expiresAt,
            payload.sequence,
            verification.fileHash,
            issuedAt,
            createdAt,
            license.license_id,
          ]
        );
        database.run(
          `INSERT INTO license_events
          (event_id, license_id, customer_id, event_type, details_json, created_at)
         VALUES (?, ?, ?, 'license_renewed', ?, ?)`,
          [
            crypto.randomUUID(),
            license.license_id,
            license.customer_id,
            JSON.stringify({
              sequence: payload.sequence,
              previousExpiresAt: payload.previousExpiresAt,
              expiresAt: payload.expiresAt,
              extension: payload.extension,
            }),
            createdAt,
          ]
        );
      });
    } catch (error) {
      try {
        fs.unlinkSync(filePath);
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          'Failed to record the renewal and remove its unrecorded export.'
        );
      }
      throw error;
    }
    return { success: true, filePath, licenseId: license.license_id, expiresAt: payload.expiresAt };
  });

  ipcMain.handle('license-manager:set-status', async (_event, input) => {
    if (!['active', 'suspended', 'cancelled'].includes(input?.status)) {
      throw new Error('حالة الترخيص المطلوبة غير صالحة.');
    }
    const rows = readRows(database, 'SELECT customer_id FROM licenses WHERE license_id = ?', [
      input.licenseId,
    ]);
    if (!rows.length) throw new Error('الترخيص غير موجود.');
    const timestamp = nowIso();
    withTransaction(database, databasePath, safeStorage, () => {
      database.run('UPDATE licenses SET status = ?, updated_at = ? WHERE license_id = ?', [
        input.status,
        timestamp,
        input.licenseId,
      ]);
      database.run(
        `INSERT INTO license_events
          (event_id, license_id, customer_id, event_type, details_json, created_at)
         VALUES (?, ?, ?, 'license_status_changed', ?, ?)`,
        [
          crypto.randomUUID(),
          input.licenseId,
          rows[0].customer_id,
          JSON.stringify({ status: input.status }),
          timestamp,
        ]
      );
    });
    return { success: true };
  });

  ipcMain.handle('license-manager:export-customers-csv', async () => {
    const rows = readRows(
      database,
      `SELECT c.institution, c.responsible, c.contact, l.license_id, l.device_id,
              l.plan, l.issued_at, l.starts_at, l.expires_at, l.max_devices,
              l.status, l.renewal_sequence, l.last_renewed_at
       FROM customers c JOIN licenses l ON l.customer_id = c.customer_id
       ORDER BY c.created_at DESC, l.created_at DESC`
    );
    const headers = [
      'المؤسسة',
      'المسؤول',
      'الهاتف أو البريد',
      'رقم الترخيص',
      'معرف الجهاز',
      'نوع الاشتراك',
      'تاريخ الإصدار',
      'بداية الترخيص',
      'نهاية الترخيص',
      'الأجهزة المسموحة',
      'الحالة',
      'تسلسل التجديد',
      'آخر تجديد',
    ];
    const fields = [
      'institution',
      'responsible',
      'contact',
      'license_id',
      'device_id',
      'plan',
      'issued_at',
      'starts_at',
      'expires_at',
      'max_devices',
      'status',
      'renewal_sequence',
      'last_renewed_at',
    ];
    const content = `\uFEFF${[headers, ...rows.map((row) => fields.map((field) => row[field]))]
      .map((record) => record.map(csvCell).join(','))
      .join('\r\n')}\r\n`;
    const { filePath, canceled } = await dialog.showSaveDialog(managerWindow, {
      title: 'تصدير بيانات العملاء والتراخيص',
      defaultPath: path.join(app.getPath('downloads'), 'mouain-license-customers.csv'),
      filters: [{ name: 'ملف CSV (*.csv)', extensions: ['csv'] }],
    });
    if (canceled || !filePath) return { canceled: true };
    writeExportFile(filePath, content);
    recordEvent({ eventType: 'customers_csv_exported', details: { filePath, rows: rows.length } });
    return { success: true, filePath };
  });

  ipcMain.handle('license-manager:export-public-key', async (_event, purpose) => {
    if (!['license', 'update'].includes(purpose)) throw new Error('نوع المفتاح غير صالح.');
    if (!keyPairs[purpose]) throw new Error('المفتاح العام غير متاح؛ استعد المفتاح الصحيح أولاً.');
    const { filePath, canceled } = await dialog.showSaveDialog(managerWindow, {
      title: 'تصدير المفتاح العام فقط',
      defaultPath: path.join(app.getPath('downloads'), `${purpose}-public-key.pem`),
      filters: [{ name: 'مفتاح عام PEM (*.pem)', extensions: ['pem'] }],
    });
    if (canceled || !filePath) return { canceled: true };
    writeExportFile(filePath, keyPairs[purpose].publicKeyPem);
    recordEvent({
      eventType: 'public_key_exported',
      details: { purpose, filePath },
    });
    return { success: true, filePath };
  });

  ipcMain.handle('license-manager:export-key-backup', async (_event, input) => {
    if (!['license', 'update'].includes(input?.purpose)) throw new Error('نوع المفتاح غير صالح.');
    if (!keyPairs[input.purpose]) throw new Error('المفتاح الخاص غير متاح؛ لا يمكن إنشاء نسخة منه.');
    const content = exportEncryptedKeyBackup(keyPairs[input.purpose], input.passphrase);
    const { filePath, canceled } = await dialog.showSaveDialog(managerWindow, {
      title: 'حفظ نسخة المفتاح المشفرة',
      defaultPath: path.join(app.getPath('downloads'), `${input.purpose}-signing-key-backup.mkbak`),
      filters: [{ name: 'نسخة مفتاح مشفرة (*.mkbak)', extensions: ['mkbak'] }],
    });
    if (canceled || !filePath) return { canceled: true };
    writeExportFile(filePath, content);
    recordEvent({ eventType: 'signing_key_backup_exported', details: { purpose: input.purpose } });
    return { success: true, filePath };
  });

  ipcMain.handle('license-manager:restore-key-backup', async (_event, input) => {
    if (!['license', 'update'].includes(input?.purpose)) throw new Error('نوع المفتاح غير صالح.');
    const { filePaths, canceled } = await dialog.showOpenDialog(managerWindow, {
      title: 'استعادة نسخة مفتاح مشفرة',
      properties: ['openFile'],
      filters: [{ name: 'نسخة مفتاح مشفرة (*.mkbak)', extensions: ['mkbak'] }],
    });
    if (canceled || !filePaths[0]) return { canceled: true };
    const backupContent = fs.readFileSync(filePaths[0]);
    const { importEncryptedKeyBackup } = require('./keyStore.cjs');
    const backupPair = importEncryptedKeyBackup(backupContent, input.passphrase, input.purpose);
    const registry = readRows(
      database,
      'SELECT public_key_pem FROM signing_key_registry WHERE purpose = ?',
      [input.purpose]
    )[0];
    const issuedLicenses =
      input.purpose === 'license'
        ? readRows(database, 'SELECT signed_license FROM licenses')
        : [];
    if (
      input.purpose === 'license' &&
      issuedLicenses.some(
        (row) => !verifyEnvelope(row.signed_license, backupPair.publicKeyPem, 'LICENSE').valid
      )
    ) {
      throw new Error('نسخة المفتاح لا تطابق التراخيص الموجودة؛ تم منع الاستبدال.');
    }
    const registryMismatch =
      Boolean(registry) && registry.public_key_pem !== backupPair.publicKeyPem;
    const currentPair = keyPairs[input.purpose];
    const currentKeyMismatch =
      Boolean(currentPair) && currentPair.publicKeyPem !== backupPair.publicKeyPem;
    const allowReplacement =
      registryMismatch || currentKeyMismatch || Boolean(keyErrors[input.purpose]);
    const previousKeyFile = fs.existsSync(keyPaths[input.purpose])
      ? fs.readFileSync(keyPaths[input.purpose])
      : null;
    const restored = restoreDpapiKey(
      keyPaths[input.purpose],
      backupContent,
      input.passphrase,
      input.purpose,
      safeStorage,
      allowReplacement
    );
    try {
      withTransaction(database, databasePath, safeStorage, () => {
        if (registry) {
          if (registryMismatch) {
            database.run(
              'UPDATE signing_key_registry SET public_key_pem = ?, created_at = ? WHERE purpose = ?',
              [restored.publicKeyPem, restored.createdAt, input.purpose]
            );
          }
        } else {
          database.run(
            'INSERT INTO signing_key_registry (purpose, public_key_pem, created_at) VALUES (?, ?, ?)',
            [input.purpose, restored.publicKeyPem, restored.createdAt]
          );
        }
        database.run(
          `INSERT INTO license_events
            (event_id, license_id, customer_id, event_type, details_json, created_at)
           VALUES (?, NULL, NULL, 'signing_key_backup_restored', ?, ?)`,
          [
            crypto.randomUUID(),
            JSON.stringify({ purpose: input.purpose, publicKey: restored.publicKeyPem }),
            nowIso(),
          ]
        );
      });
    } catch (error) {
      try {
        if (previousKeyFile) {
          atomicWrite(keyPaths[input.purpose], previousKeyFile);
        } else if (fs.existsSync(keyPaths[input.purpose])) {
          fs.unlinkSync(keyPaths[input.purpose]);
        }
      } catch (rollbackError) {
        throw new AggregateError(
          [error, rollbackError],
          'Database key registration failed and the previous key file could not be restored.'
        );
      }
      throw error;
    }
    keyPairs[input.purpose] = restored;
    delete keyErrors[input.purpose];
    return { success: true };
  });

  ipcMain.handle('license-manager:backup-database', async (_event, passphrase) => {
    const content = encryptPortableBackup(
      'mouain-license-manager-db-backup',
      { database: Buffer.from(database.export()).toString('base64') },
      passphrase
    );
    const { filePath, canceled } = await dialog.showSaveDialog(managerWindow, {
      title: 'حفظ نسخة قاعدة التراخيص المشفرة',
      defaultPath: path.join(app.getPath('downloads'), `license-manager-${Date.now()}.mlbak`),
      filters: [{ name: 'نسخة قاعدة التراخيص (*.mlbak)', extensions: ['mlbak'] }],
    });
    if (canceled || !filePath) return { canceled: true };
    writeExportFile(filePath, content);
    recordEvent({ eventType: 'database_backup_exported', details: { filePath } });
    return { success: true, filePath };
  });

  ipcMain.handle('license-manager:restore-database', async (_event, passphrase) => {
    const { filePaths, canceled } = await dialog.showOpenDialog(managerWindow, {
      title: 'استعادة نسخة قاعدة التراخيص',
      properties: ['openFile'],
      filters: [{ name: 'نسخة قاعدة التراخيص (*.mlbak)', extensions: ['mlbak'] }],
    });
    if (canceled || !filePaths[0]) return { canceled: true };
    const backup = decryptPortableBackup(
      fs.readFileSync(filePaths[0]),
      'mouain-license-manager-db-backup',
      passphrase
    );
    if (typeof backup.database !== 'string') throw new Error('ملف النسخة الاحتياطية لا يحتوي قاعدة بيانات.');
    const databaseBytes = Buffer.from(backup.database, 'base64');
    await validateBackup(databaseBytes);
    const restoredKeyRegistry = await require('./database.cjs').readBackupRows(
      databaseBytes,
      'SELECT purpose, public_key_pem FROM signing_key_registry'
    );
    const restoredLicenseFiles = await require('./database.cjs').readBackupRows(
      databaseBytes,
      'SELECT signed_license FROM licenses'
    );
    for (const registryRow of restoredKeyRegistry) {
      if (
        keyPairs[registryRow.purpose] &&
        keyPairs[registryRow.purpose].publicKeyPem !== registryRow.public_key_pem
      ) {
        throw new Error('نسخة قاعدة البيانات تعتمد مفتاح توقيع مختلفاً؛ استعد المفتاح المطابق أولاً.');
      }
    }
    const licenseRegistryKey = restoredKeyRegistry.find((row) => row.purpose === 'license');
    const licensePublicKey = licenseRegistryKey?.public_key_pem || keyPairs.license?.publicKeyPem;
    if (
      restoredLicenseFiles.length &&
      (!licensePublicKey ||
        restoredLicenseFiles.some(
          (row) => !verifyEnvelope(row.signed_license, licensePublicKey, 'LICENSE').valid
        ))
    ) {
      throw new Error('قاعدة البيانات المستعادة لا تتطابق تراخيصها مع مفتاح التوقيع المتاح.');
    }

    const beforeRestorePath = path.join(
      app.getPath('userData'),
      'backups',
      `pre-restore-${Date.now()}.dpapi`
    );
    fs.mkdirSync(path.dirname(beforeRestorePath), { recursive: true });
    fs.copyFileSync(databasePath, beforeRestorePath);
    database.close();
    try {
      const { encodeDatabase, atomicWrite } = require('./database.cjs');
      atomicWrite(databasePath, encodeDatabase(databaseBytes, safeStorage));
      database = await openLicenseDatabase(databasePath, safeStorage);
      keyErrors = {};
      keyPairs = {
        license: ensureSigningKey('license'),
        update: ensureSigningKey('update'),
      };
    } catch (error) {
      fs.copyFileSync(beforeRestorePath, databasePath);
      database = await openLicenseDatabase(databasePath, safeStorage);
      throw error;
    }
    recordEvent({ eventType: 'database_backup_restored', details: { source: path.basename(filePaths[0]) } });
    return { success: true, automaticBackupPath: beforeRestorePath };
  });
}

app.whenReady().then(async () => {
  try {
    if (!safeStorage.isEncryptionAvailable()) {
      throw new Error('Windows DPAPI غير متاح؛ لن يتم إنشاء مفاتيح أو تخزين بيانات غير محمية.');
    }
    const userDataPath = app.getPath('userData');
    const keyDirectory = path.join(userDataPath, 'keys');
    databasePath = path.join(userDataPath, 'license-manager.dpapi');
    keyPaths = {
      license: path.join(keyDirectory, 'license-signing-key.dpapi.json'),
      update: path.join(keyDirectory, 'update-signing-key.dpapi.json'),
    };
    fs.mkdirSync(keyDirectory, { recursive: true });
    database = await openLicenseDatabase(databasePath, safeStorage);
    keyPairs = {
      license: null,
      update: null,
    };
    keyPairs.license = ensureSigningKey('license');
    keyPairs.update = ensureSigningKey('update');
    registerIpcHandlers();
    createManagerWindow();
  } catch (error) {
    console.error('License Manager startup failed:', error);
    dialog.showErrorBox(
      'تعذر تشغيل مدير التراخيص',
      error instanceof Error ? error.message : String(error)
    );
    app.quit();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (!managerWindow && database && Object.keys(keyPairs).length) createManagerWindow();
});
