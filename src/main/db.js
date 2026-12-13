const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const SCHEMA = require('./schema');
const { seed } = require('./seed');

let SQL = null;
let db = null;
let dbFile = null;
let dirty = false;

function isoNow() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function persist() {
  if (!db || !dbFile) return;
  const data = Buffer.from(db.export());
  const tmp = dbFile + '.tmp';
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, dbFile);
  dirty = false;
}

async function open(userDataDir) {
  fs.mkdirSync(userDataDir, { recursive: true });
  dbFile = path.join(userDataDir, 'shuaa.sqlite');
  const wasm = path.join(require.resolve('sql.js/dist/sql-wasm.wasm'));
  SQL = await initSqlJs({ wasmBinary: fs.readFileSync(wasm) });

  if (fs.existsSync(dbFile)) {
    db = new SQL.Database(new Uint8Array(fs.readFileSync(dbFile)));
    db.run('PRAGMA foreign_keys = ON;');
    const hasSchema = rows("SELECT name FROM sqlite_master WHERE type='table' AND name='appointments'").length > 0;
    if (!hasSchema) {
      db.run(SCHEMA);
      seed(db, helpers);
      persist();
    } else {
      // keep schema current without touching data
      db.run(SCHEMA);
    }
  } else {
    db = new SQL.Database();
    db.run(SCHEMA);
    seed(db, helpers);
    persist();
  }
  return dbFile;
}

function rows(sql, params = []) {
  if (!db) return [];
  const stmt = db.prepare(sql);
  const out = [];
  try {
    stmt.bind(params);
    while (stmt.step()) out.push(stmt.getAsObject());
  } finally {
    stmt.free();
  }
  return out;
}

function one(sql, params = []) {
  const r = rows(sql, params);
  return r.length ? r[0] : null;
}

function run(sql, params = []) {
  db.run(sql, params);
  dirty = true;
}

function lastId() {
  const r = one('SELECT last_insert_rowid() AS id');
  return r ? r.id : null;
}

function tx(fn) {
  db.run('BEGIN');
  try {
    const out = fn();
    db.run('COMMIT');
    persist();
    return out;
  } catch (err) {
    try { db.run('ROLLBACK'); } catch (_) {}
    throw err;
  }
}

function read(fn) {
  return fn();
}

const helpers = {
  rows, one, run, lastId, tx, isoNow,
};

module.exports = { open, rows, one, run, lastId, tx, read, persist, isoNow, get file() { return dbFile; } };
