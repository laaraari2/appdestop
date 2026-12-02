/**
 * laaraari_database.sqlite Manager
 * High-performance embedded SQLite database using sql.js (WebAssembly SQLite 3).
 * Produces 100% genuine SQLite binary database files (.sqlite) on disk.
 * Supports synchronous ACID operations, auto-persistence, and zero native compile dependencies.
 */

const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

let SQL = null;
let dbInstance = null;
let currentDbPath = '';
let persistTimer = null;
let isPersisting = false;
let hasPendingPersist = false;

function getDatabasePath(databaseDir) {
  const targetDir = databaseDir || path.join(process.env.APPDATA || process.cwd(), 'الإدارة التربوية', 'database');
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  return path.join(targetDir, 'laaraari_database.sqlite');
}

/**
 * High-performance debounced asynchronous persistence.
 * Prevents UI freezes on USB flash drives (Clé USB) by avoiding synchronous disk writes on every query.
 */
function schedulePersistDb(delay = 800) {
  hasPendingPersist = true;
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    persistTimer = null;
    flushDbAsync();
  }, delay);
}

function flushDbAsync(callback) {
  if (!dbInstance || !currentDbPath) {
    if (callback) callback();
    return;
  }
  if (isPersisting) {
    hasPendingPersist = true;
    return;
  }
  isPersisting = true;
  hasPendingPersist = false;

  try {
    const data = dbInstance.export();
    const tempPath = `${currentDbPath}.tmp`;
    fs.writeFile(tempPath, Buffer.from(data), (err) => {
      if (err) {
        console.error('[SQLite] Async write error:', err);
        isPersisting = false;
        if (callback) callback(err);
        return;
      }
      fs.rename(tempPath, currentDbPath, (renameErr) => {
        isPersisting = false;
        if (renameErr) {
          console.error('[SQLite] Async rename error:', renameErr);
        }
        if (hasPendingPersist) {
          schedulePersistDb(400);
        }
        if (callback) callback(renameErr);
      });
    });
  } catch (err) {
    isPersisting = false;
    console.error('[SQLite] Export error during async flush:', err);
    if (callback) callback(err);
  }
}

/**
 * Immediate synchronous flush for critical lifecycle events (e.g. app closing / quitting).
 */
function flushSync() {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  if (!dbInstance || !currentDbPath) return;
  try {
    const data = dbInstance.export();
    const tempPath = `${currentDbPath}.tmp`;
    fs.writeFileSync(tempPath, Buffer.from(data));
    fs.renameSync(tempPath, currentDbPath);
  } catch (err) {
    console.error('[SQLite] flushSync error:', err);
  }
}

function persistDb() {
  schedulePersistDb();
}

function resolveDb(possibleDb) {
  if (possibleDb && typeof possibleDb.prepare === 'function') {
    return possibleDb;
  }
  return dbInstance;
}

function queryOne(dbOrSql, sqlOrParams, params = []) {
  let activeDb = dbInstance;
  let sql = dbOrSql;
  let queryParams = sqlOrParams || [];

  if (dbOrSql && typeof dbOrSql.prepare === 'function') {
    activeDb = dbOrSql;
    sql = sqlOrParams;
    queryParams = params;
  }

  if (!activeDb) return null;
  try {
    const stmt = activeDb.prepare(sql);
    if (queryParams && queryParams.length > 0) stmt.bind(queryParams);
    if (stmt.step()) {
      const row = stmt.getAsObject();
      stmt.free();
      return row;
    }
    stmt.free();
    return null;
  } catch (err) {
    console.error('[SQLite] queryOne error:', sql, err);
    return null;
  }
}

function queryAll(dbOrSql, sqlOrParams, params = []) {
  let activeDb = dbInstance;
  let sql = dbOrSql;
  let queryParams = sqlOrParams || [];

  if (dbOrSql && typeof dbOrSql.prepare === 'function') {
    activeDb = dbOrSql;
    sql = sqlOrParams;
    queryParams = params;
  }

  if (!activeDb) return [];
  try {
    const stmt = activeDb.prepare(sql);
    if (queryParams && queryParams.length > 0) stmt.bind(queryParams);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    stmt.free();
    return rows;
  } catch (err) {
    console.error('[SQLite] queryAll error:', sql, err);
    return [];
  }
}

function runSql(dbOrSql, sqlOrParams, params = []) {
  let activeDb = dbInstance;
  let sql = dbOrSql;
  let queryParams = sqlOrParams || [];

  if (dbOrSql && typeof dbOrSql.prepare === 'function') {
    activeDb = dbOrSql;
    sql = sqlOrParams;
    queryParams = params;
  }

  if (!activeDb) return;
  try {
    activeDb.run(sql, queryParams);
    persistDb();
  } catch (err) {
    console.error('[SQLite] runSql error:', sql, err);
  }
}

async function initDatabase(databaseDir) {
  if (dbInstance) return dbInstance;

  currentDbPath = getDatabasePath(databaseDir);
  const targetDir = databaseDir || path.dirname(currentDbPath);
  console.log('[SQLite] Loading database at:', currentDbPath);

  if (!SQL) {
    SQL = await initSqlJs();
  }

  if (fs.existsSync(currentDbPath)) {
    try {
      const fileBuffer = fs.readFileSync(currentDbPath);
      dbInstance = new SQL.Database(fileBuffer);
    } catch (err) {
      console.warn('[SQLite] Failed loading existing file, creating new database:', err);
      dbInstance = new SQL.Database();
    }
  } else {
    dbInstance = new SQL.Database();
  }

  createTables(dbInstance);
  migrateExistingJsonData(dbInstance, targetDir);
  persistDb();

  return dbInstance;
}

function getDbInstance() {
  return dbInstance;
}

function createTables(db) {
  const schema = `
    -- 1. جدول إعدادات المؤسسة المخصص (School Settings)
    CREATE TABLE IF NOT EXISTS school_settings (
      id INTEGER PRIMARY KEY,
      institution_name TEXT DEFAULT '',
      institution_type TEXT DEFAULT 'خصوصي',
      academy TEXT DEFAULT 'الدار البيضاء - سطات',
      directorate TEXT DEFAULT 'إقليم: الرباط',
      city TEXT DEFAULT 'الرباط',
      director_name TEXT DEFAULT '',
      supervisor_name TEXT DEFAULT '',
      founder_name TEXT DEFAULT '',
      authorization_number TEXT DEFAULT '',
      academic_year TEXT DEFAULT '2025/2026',
      logo_data TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      address TEXT DEFAULT '',
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 2. جدول التلاميذ (Students Table)
    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      massar_code TEXT UNIQUE,
      first_name TEXT,
      last_name TEXT,
      gender TEXT,
      birth_date TEXT,
      class_name TEXT,
      status TEXT DEFAULT 'متمدرس',
      origin_school TEXT,
      destination_school TEXT,
      photo_url TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 3. جدول تحويلات وإرسال الملفات (File Transfers)
    CREATE TABLE IF NOT EXISTS file_transfers (
      id TEXT PRIMARY KEY,
      student_id TEXT,
      student_name TEXT,
      massar_code TEXT,
      class_name TEXT,
      destination_school TEXT,
      destination_directorate TEXT,
      send_date TEXT,
      dispatch_number TEXT,
      status TEXT DEFAULT 'مرسل',
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 4. جدول طلبات الملفات المدرسية (File Requests)
    CREATE TABLE IF NOT EXISTS file_requests (
      id TEXT PRIMARY KEY,
      student_id TEXT,
      student_name TEXT,
      massar_code TEXT,
      class_name TEXT,
      origin_school TEXT,
      origin_directorate TEXT,
      request_date TEXT,
      request_number TEXT,
      status TEXT DEFAULT 'في الانتظار',
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 5. جدول الأطر والأساتذة (Staff Members)
    CREATE TABLE IF NOT EXISTS staff_members (
      id TEXT PRIMARY KEY,
      full_name TEXT,
      cin TEXT,
      som TEXT,
      role TEXT,
      subject TEXT,
      phone TEXT,
      email TEXT,
      status TEXT DEFAULT 'مزاول',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 6. جدول غيابات ورخص الأساتذة (Staff Absences)
    CREATE TABLE IF NOT EXISTS staff_absences (
      id TEXT PRIMARY KEY,
      staff_id TEXT,
      staff_name TEXT,
      absence_type TEXT,
      start_date TEXT,
      end_date TEXT,
      days_count INTEGER,
      status TEXT DEFAULT 'مبرر',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- 7. جدول التخزين العام السريع للمفاتيح والوثائق والمجالس والأندية (Key-Value Document Store)
    CREATE TABLE IF NOT EXISTS key_value_store (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `;

  db.run(schema);

  // إدخال الإعدادات الافتراضية إذا لم تكن موجودة
  const countRow = queryOne(db, 'SELECT COUNT(*) as c FROM school_settings');
  if (!countRow || countRow.c === 0) {
    db.run(
      'INSERT INTO school_settings (id, institution_name, institution_type, academy, directorate, city, academic_year) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [1, '', 'خصوصي', 'الدار البيضاء - سطات', 'إقليم: الرباط', 'الرباط', '2025/2026']
    );
  }
}

function migrateExistingJsonData(db, databaseDir) {
  const dir = databaseDir || path.dirname(currentDbPath);
  const jsonFiles = [
    path.join(dir, 'mouain_store_ar.json'),
    path.join(dir, 'mouain_store.json'),
  ];

  let storeData = null;
  for (const fp of jsonFiles) {
    if (fs.existsSync(fp)) {
      try {
        const raw = fs.readFileSync(fp, 'utf8');
        if (raw && raw.trim().length > 0) {
          storeData = JSON.parse(raw);
          break;
        }
      } catch (err) {
        console.warn('[SQLite] Error reading legacy json file:', fp, err);
      }
    }
  }

  if (!storeData) return;

  const countStudentsRow = queryOne(db, 'SELECT COUNT(*) as c FROM students');
  const countStudents = countStudentsRow ? countStudentsRow.c : 0;
  if (countStudents === 0 && Array.isArray(storeData.mouain_students_v1) && storeData.mouain_students_v1.length > 0) {
    console.log(`[SQLite] Migrating ${storeData.mouain_students_v1.length} students into laaraari_database.sqlite...`);
    for (const s of storeData.mouain_students_v1) {
      db.run(
        `INSERT OR REPLACE INTO students (
          id, massar_code, first_name, last_name, gender, birth_date, class_name, status, origin_school, destination_school, photo_url, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          s.id || `STU-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          s.massarCode || s.massar_code || `D${Math.floor(Math.random() * 9000000 + 1000000)}`,
          s.firstName || s.first_name || '',
          s.lastName || s.last_name || '',
          s.gender || 'ذكر',
          s.birthDate || s.birth_date || '',
          s.className || s.class_name || '',
          s.status || 'متمدرس',
          s.originSchool || s.origin_school || '',
          s.destinationSchool || s.destination_school || '',
          s.photo || s.photo_url || '',
          s.notes || ''
        ]
      );
    }
    console.log('[SQLite] Students migration complete.');
  }

  if (storeData.mouain_school_info_v1 && typeof storeData.mouain_school_info_v1 === 'object') {
    const s = storeData.mouain_school_info_v1;
    db.run(
      `UPDATE school_settings SET
        institution_name = COALESCE(?, institution_name),
        institution_type = COALESCE(?, institution_type),
        academy = COALESCE(?, academy),
        directorate = COALESCE(?, directorate),
        city = COALESCE(?, city),
        director_name = COALESCE(?, director_name),
        supervisor_name = COALESCE(?, supervisor_name),
        founder_name = COALESCE(?, founder_name),
        authorization_number = COALESCE(?, authorization_number),
        logo_data = COALESCE(?, logo_data)
      WHERE id = 1`,
      [
        s.institution || s.institution_name || null,
        s.institutionType || s.institution_type || null,
        s.academy || null,
        s.directorate || null,
        s.city || null,
        s.directorName || s.director_name || null,
        s.supervisorName || s.supervisor_name || null,
        s.founderName || s.founder_name || null,
        s.authorizationNumber || s.authorization_number || null,
        s.logo || s.logo_data || null
      ]
    );
  }

  if (Array.isArray(storeData.mouain_file_requests_v1) && storeData.mouain_file_requests_v1.length > 0) {
    for (const r of storeData.mouain_file_requests_v1) {
      db.run(
        `INSERT OR REPLACE INTO file_requests (
          id, student_id, student_name, massar_code, class_name, origin_school, origin_directorate, request_date, request_number, status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          r.id, r.studentId || '', r.studentName || '', r.massarCode || '', r.className || '',
          r.originSchool || '', r.originDirectorate || '', r.requestDate || '', r.requestNumber || '', r.status || 'في الانتظار', r.notes || ''
        ]
      );
    }
  }

  if (Array.isArray(storeData.mouain_file_transfers_v1) && storeData.mouain_file_transfers_v1.length > 0) {
    for (const t of storeData.mouain_file_transfers_v1) {
      db.run(
        `INSERT OR REPLACE INTO file_transfers (
          id, student_id, student_name, massar_code, class_name, destination_school, destination_directorate, send_date, dispatch_number, status, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          t.id, t.studentId || '', t.studentName || '', t.massarCode || '', t.className || '',
          t.destinationSchool || '', t.destinationDirectorate || '', t.sendDate || '', t.dispatchNumber || '', t.status || 'مرسل', t.notes || ''
        ]
      );
    }
  }

  for (const [k, v] of Object.entries(storeData)) {
    db.run(
      'INSERT OR REPLACE INTO key_value_store (key, value) VALUES (?, ?)',
      [k, JSON.stringify(v)]
    );
  }
}

function getSchoolSettings(db, lang = 'ar') {
  const activeDb = resolveDb(db);
  if (!activeDb) return null;
  const targetId = lang === 'fr' ? 2 : 1;
  let row = queryOne(activeDb, 'SELECT * FROM school_settings WHERE id = ?', [targetId]);
  if (!row) {
    row = queryOne(activeDb, 'SELECT * FROM school_settings WHERE id = 1');
  }
  if (!row) return null;
  return {
    institution: row.institution_name,
    institutionType: row.institution_type,
    academy: row.academy,
    directorate: row.directorate,
    city: row.city,
    directorName: row.director_name,
    supervisorName: row.supervisor_name,
    founderName: row.founder_name,
    authorizationNumber: row.authorization_number,
    academicYear: row.academic_year,
    logo: row.logo_data,
    phone: row.phone,
    email: row.email,
    address: row.address,
    updatedAt: row.updated_at,
  };
}

function saveSchoolSettings(dbOrInfo, info, lang = 'ar') {
  let activeDb = dbInstance;
  let targetInfo = info;
  let targetLang = lang;

  if (dbOrInfo && typeof dbOrInfo.prepare === 'function') {
    activeDb = dbOrInfo;
  } else if (dbOrInfo && typeof dbOrInfo === 'object') {
    targetInfo = dbOrInfo;
  }

  if (!targetInfo || !activeDb) return null;

  const targetId = targetLang === 'fr' ? 2 : 1;
  const existing = queryOne(activeDb, 'SELECT id FROM school_settings WHERE id = ?', [targetId]);
  if (!existing) {
    runSql(
      activeDb,
      'INSERT INTO school_settings (id, institution_name, institution_type, academy, directorate, city, academic_year) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [targetId, '', 'خصوصي', '', '', '', '']
    );
  }

  runSql(
    activeDb,
    `UPDATE school_settings SET
      institution_name = COALESCE(?, institution_name),
      institution_type = COALESCE(?, institution_type),
      academy = COALESCE(?, academy),
      directorate = COALESCE(?, directorate),
      city = COALESCE(?, city),
      director_name = COALESCE(?, director_name),
      supervisor_name = COALESCE(?, supervisor_name),
      founder_name = COALESCE(?, founder_name),
      authorization_number = COALESCE(?, authorization_number),
      academic_year = COALESCE(?, academic_year),
      logo_data = COALESCE(?, logo_data),
      phone = COALESCE(?, phone),
      email = COALESCE(?, email),
      address = COALESCE(?, address)
    WHERE id = ?`,
    [
      targetInfo.institution || targetInfo.institution_name || null,
      targetInfo.institutionType || targetInfo.institution_type || null,
      targetInfo.academy || null,
      targetInfo.directorate || null,
      targetInfo.city || null,
      targetInfo.directorName || targetInfo.director_name || null,
      targetInfo.supervisorName || targetInfo.supervisor_name || null,
      targetInfo.founderName || targetInfo.founder_name || null,
      targetInfo.authorizationNumber || targetInfo.authorization_number || null,
      targetInfo.academicYear || targetInfo.academic_year || null,
      targetInfo.logo || targetInfo.logo_data || null,
      targetInfo.phone || null,
      targetInfo.email || null,
      targetInfo.address || null,
      targetId
    ]
  );

  return getSchoolSettings(activeDb, targetLang);
}

function getItem(dbOrKey, key, lang = 'ar') {
  let activeDb = dbInstance;
  let targetKey = key;

  if (dbOrKey && typeof dbOrKey.prepare === 'function') {
    activeDb = dbOrKey;
  } else {
    targetKey = dbOrKey;
  }

  if (targetKey === 'mouain_school_info_v1') {
    return getSchoolSettings(activeDb, lang);
  }
  const scopedKey = `${lang}_${targetKey}`;
  let row = queryOne(activeDb, 'SELECT value FROM key_value_store WHERE key = ?', [scopedKey]);
  if (!row) {
    row = queryOne(activeDb, 'SELECT value FROM key_value_store WHERE key = ?', [targetKey]);
  }
  if (row) {
    try {
      return JSON.parse(row.value);
    } catch {
      return row.value;
    }
  }
  return null;
}

function setItem(dbOrKey, keyOrValue, value, lang = 'ar') {
  let activeDb = dbInstance;
  let targetKey = keyOrValue;
  let targetVal = value;
  let targetLang = lang;

  if (dbOrKey && typeof dbOrKey.prepare === 'function') {
    activeDb = dbOrKey;
  } else {
    targetKey = dbOrKey;
    targetVal = keyOrValue;
  }

  if (!activeDb) return;

  if (targetKey === 'mouain_school_info_v1' && typeof targetVal === 'object' && targetVal !== null) {
    saveSchoolSettings(activeDb, targetVal, targetLang);
  }

  const scopedKey = `${targetLang}_${targetKey}`;
  const jsonVal = JSON.stringify(targetVal);
  activeDb.run(
    'INSERT OR REPLACE INTO key_value_store (key, value) VALUES (?, ?)',
    [scopedKey, jsonVal]
  );
  activeDb.run(
    'INSERT OR REPLACE INTO key_value_store (key, value) VALUES (?, ?)',
    [targetKey, jsonVal]
  );
  schedulePersistDb();
}

function getAllStore(db, lang = 'ar') {
  const activeDb = resolveDb(db);
  if (!activeDb) return {};

  const store = {};
  const prefix = `${lang}_`;
  const rows = queryAll(activeDb, 'SELECT key, value FROM key_value_store');
  for (const r of rows) {
    if (r.key.startsWith(prefix)) {
      const cleanKey = r.key.slice(prefix.length);
      try {
        store[cleanKey] = JSON.parse(r.value);
      } catch {
        store[cleanKey] = r.value;
      }
    } else if (!r.key.startsWith('ar_') && !r.key.startsWith('fr_') && !(r.key in store)) {
      try {
        store[r.key] = JSON.parse(r.value);
      } catch {
        store[r.key] = r.value;
      }
    }
  }

  const schoolSettings = getSchoolSettings(activeDb, lang);
  if (schoolSettings) {
    store['mouain_school_info_v1'] = schoolSettings;
  }

  return store;
}

function saveAll(dbOrData, data, lang = 'ar') {
  let activeDb = dbInstance;
  let targetData = data;
  let targetLang = lang;

  if (dbOrData && typeof dbOrData.prepare === 'function') {
    activeDb = dbOrData;
  } else {
    targetData = dbOrData;
  }

  if (!targetData || typeof targetData !== 'object' || !activeDb) return;

  try {
    activeDb.run('BEGIN TRANSACTION;');
    for (const [key, value] of Object.entries(targetData)) {
      if (key === 'mouain_school_info_v1' && typeof value === 'object' && value !== null) {
        saveSchoolSettings(activeDb, value, targetLang);
      }
      const scopedKey = `${targetLang}_${key}`;
      const jsonVal = JSON.stringify(value);
      activeDb.run(
        'INSERT OR REPLACE INTO key_value_store (key, value) VALUES (?, ?)',
        [scopedKey, jsonVal]
      );
      activeDb.run(
        'INSERT OR REPLACE INTO key_value_store (key, value) VALUES (?, ?)',
        [key, jsonVal]
      );
    }
    activeDb.run('COMMIT;');
  } catch (txErr) {
    try { activeDb.run('ROLLBACK;'); } catch {}
    console.error('[SQLite] Transaction error in saveAll:', txErr);
  }
  schedulePersistDb();
}

function backupDatabase(dbOrDest, destinationPath) {
  let activeDb = dbInstance;
  let dest = destinationPath;

  if (dbOrDest && typeof dbOrDest.prepare === 'function') {
    activeDb = dbOrDest;
  } else {
    dest = dbOrDest;
  }

  if (!activeDb) return { success: false, error: 'Database not initialized' };

  try {
    const data = activeDb.export();
    fs.writeFileSync(dest, Buffer.from(data));
    return { success: true, path: dest };
  } catch (err) {
    console.error('[SQLite] Backup failed:', err);
    return { success: false, error: err.message };
  }
}

function getDatabaseStats(db) {
  const activeDb = resolveDb(db);
  if (!activeDb) {
    return {
      databaseName: 'laaraari_database.sqlite',
      databasePath: currentDbPath,
      sizeBytes: 0,
      sizeKb: 0,
      studentsCount: 0,
      transfersCount: 0,
      requestsCount: 0,
      staffCount: 0,
    };
  }

  const studentsRow = queryOne(activeDb, 'SELECT COUNT(*) as c FROM students');
  const transfersRow = queryOne(activeDb, 'SELECT COUNT(*) as c FROM file_transfers');
  const requestsRow = queryOne(activeDb, 'SELECT COUNT(*) as c FROM file_requests');
  const staffRow = queryOne(activeDb, 'SELECT COUNT(*) as c FROM staff_members');
  const sizeBytes = fs.existsSync(currentDbPath) ? fs.statSync(currentDbPath).size : 0;

  return {
    databaseName: 'laaraari_database.sqlite',
    databasePath: currentDbPath,
    sizeBytes,
    sizeKb: Math.round(sizeBytes / 1024),
    studentsCount: studentsRow ? studentsRow.c : 0,
    transfersCount: transfersRow ? transfersRow.c : 0,
    requestsCount: requestsRow ? requestsRow.c : 0,
    staffCount: staffRow ? staffRow.c : 0,
  };
}

module.exports = {
  initDatabase,
  getDbInstance,
  getSchoolSettings,
  saveSchoolSettings,
  getItem,
  setItem,
  getAllStore,
  saveAll,
  backupDatabase,
  getDatabaseStats,
  queryOne,
  queryAll,
  runSql,
  flushSync,
  schedulePersistDb,
};
