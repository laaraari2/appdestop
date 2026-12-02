const fs = require('node:fs');
const path = require('node:path');
const initSqlJs = require('sql.js');

const SCHEMA_VERSION = 1;
const DB_FILE_FORMAT = 'mouain-license-db-dpapi';
const DB_FILE_VERSION = 1;

const SCHEMA = `
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS customers (
    customer_id TEXT PRIMARY KEY,
    institution TEXT NOT NULL,
    responsible TEXT NOT NULL,
    contact TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'new',
    migration_reason TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS licenses (
    license_id TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL REFERENCES customers(customer_id),
    device_id TEXT NOT NULL,
    plan TEXT NOT NULL CHECK (plan IN ('trial', 'monthly', 'annual', 'lifetime')),
    issued_at TEXT NOT NULL,
    starts_at TEXT NOT NULL,
    expires_at TEXT,
    max_devices INTEGER NOT NULL CHECK (max_devices BETWEEN 1 AND 1000),
    status TEXT NOT NULL CHECK (status IN ('active', 'cancelled', 'suspended')),
    renewal_sequence INTEGER NOT NULL DEFAULT 0,
    chain_head_hash TEXT NOT NULL,
    signed_license TEXT NOT NULL,
    last_renewed_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS devices (
    license_id TEXT NOT NULL REFERENCES licenses(license_id),
    device_id TEXT NOT NULL,
    label TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL CHECK (status IN ('active', 'released', 'transferred')),
    linked_at TEXT NOT NULL,
    PRIMARY KEY (license_id, device_id)
  );
  CREATE TABLE IF NOT EXISTS license_events (
    event_id TEXT PRIMARY KEY,
    license_id TEXT,
    customer_id TEXT,
    event_type TEXT NOT NULL,
    details_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS signing_key_registry (
    purpose TEXT PRIMARY KEY CHECK (purpose IN ('license', 'update')),
    public_key_pem TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_licenses_customer ON licenses(customer_id);
  CREATE INDEX IF NOT EXISTS idx_licenses_device ON licenses(device_id);
  CREATE INDEX IF NOT EXISTS idx_events_license ON license_events(license_id, created_at);
  PRAGMA user_version = 1;
`;

function atomicWrite(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(tempPath, data);
    fs.renameSync(tempPath, filePath);
  } catch (error) {
    try {
      fs.unlinkSync(tempPath);
    } catch {}
    throw error;
  }
}

function encodeDatabase(data, safeStorage) {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Windows DPAPI encryption is unavailable; refusing to store license data.');
  }
  const encrypted = safeStorage.encryptString(Buffer.from(data).toString('base64'));
  return `${JSON.stringify(
    {
      format: DB_FILE_FORMAT,
      version: DB_FILE_VERSION,
      encryptedData: encrypted.toString('base64'),
    },
    null,
    2
  )}\n`;
}

function decodeDatabase(filePath, safeStorage) {
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Windows DPAPI decryption is unavailable; license data was not opened.');
  }
  const envelope = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  if (
    envelope.format !== DB_FILE_FORMAT ||
    envelope.version !== DB_FILE_VERSION ||
    typeof envelope.encryptedData !== 'string'
  ) {
    throw new Error('License database envelope is invalid.');
  }
  const clearBase64 = safeStorage.decryptString(Buffer.from(envelope.encryptedData, 'base64'));
  return Buffer.from(clearBase64, 'base64');
}

async function openLicenseDatabase(filePath, safeStorage) {
  const SQL = await initSqlJs({
    locateFile: (filename) => path.join(path.dirname(require.resolve('sql.js')), filename),
  });
  let database;
  if (fs.existsSync(filePath)) {
    database = new SQL.Database(new Uint8Array(decodeDatabase(filePath, safeStorage)));
  } else {
    database = new SQL.Database();
  }

  const versionResult = database.exec('PRAGMA user_version');
  const version = versionResult[0]?.values?.[0]?.[0] ?? 0;
  if (version > SCHEMA_VERSION) {
    database.close();
    throw new Error(`License database version ${version} is newer than supported version ${SCHEMA_VERSION}.`);
  }
  database.exec(SCHEMA);
  const check = database.exec('PRAGMA integrity_check');
  if (check[0]?.values?.[0]?.[0] !== 'ok') {
    database.close();
    throw new Error('License database integrity check failed.');
  }
  atomicWrite(filePath, encodeDatabase(database.export(), safeStorage));
  return database;
}

function persistDatabase(database, filePath, safeStorage) {
  atomicWrite(filePath, encodeDatabase(database.export(), safeStorage));
}

function readRows(database, sql, parameters = []) {
  const statement = database.prepare(sql);
  try {
    statement.bind(parameters);
    const rows = [];
    while (statement.step()) rows.push(statement.getAsObject());
    return rows;
  } finally {
    statement.free();
  }
}

async function readBackupRows(data, sql, parameters = []) {
  const SQL = await initSqlJs({
    locateFile: (filename) => path.join(path.dirname(require.resolve('sql.js')), filename),
  });
  const backup = new SQL.Database(new Uint8Array(data));
  try {
    return readRows(backup, sql, parameters);
  } finally {
    backup.close();
  }
}

function runStatement(database, sql, parameters = []) {
  database.run(sql, parameters);
}

function withTransaction(database, filePath, safeStorage, callback) {
  database.run('BEGIN TRANSACTION');
  try {
    const result = callback();
    database.run('COMMIT');
    persistDatabase(database, filePath, safeStorage);
    return result;
  } catch (error) {
    try {
      database.run('ROLLBACK');
    } catch {}
    throw error;
  }
}

function validateBackup(data) {
  const SQL = initSqlJs({
    locateFile: (filename) => path.join(path.dirname(require.resolve('sql.js')), filename),
  });
  return Promise.resolve(SQL).then((sqlModule) => {
    const backup = new sqlModule.Database(new Uint8Array(data));
    try {
      const integrity = backup.exec('PRAGMA integrity_check');
      const version = backup.exec('PRAGMA user_version');
      if (integrity[0]?.values?.[0]?.[0] !== 'ok' || (version[0]?.values?.[0]?.[0] ?? 0) > SCHEMA_VERSION) {
        throw new Error('Database backup failed integrity or version validation.');
      }
      return true;
    } finally {
      backup.close();
    }
  });
}

module.exports = {
  SCHEMA_VERSION,
  atomicWrite,
  decodeDatabase,
  encodeDatabase,
  openLicenseDatabase,
  persistDatabase,
  readBackupRows,
  readRows,
  runStatement,
  validateBackup,
  withTransaction,
};
