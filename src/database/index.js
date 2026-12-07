"use strict";
const { DatabaseSync } = require("node:sqlite");
const fs = require("node:fs");
const path = require("node:path");
const schema = require("./schema");
exports.openDatabase = (file) => {
  if (file !== ":memory:")
    fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(
    "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON",
  );
  db.exec("BEGIN");
  try {
    for (const [table, fields] of Object.entries(schema))
      db.exec(
        `CREATE TABLE IF NOT EXISTS ${table}(id INTEGER PRIMARY KEY AUTOINCREMENT, ${fields.map((f) => `${f} TEXT NOT NULL`).join(",")})`,
      );
    db.exec(
      "CREATE TABLE IF NOT EXISTS sessions (digest TEXT PRIMARY KEY, expires_at INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at); CREATE INDEX IF NOT EXISTS appointments_date ON appointments(date); PRAGMA user_version=1; COMMIT",
    );
  } catch (e) {
    db.exec("ROLLBACK");
    db.close();
    throw e;
  }
  return db;
};
