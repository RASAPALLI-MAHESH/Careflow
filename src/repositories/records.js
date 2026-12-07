"use strict";
const schema = require("../database/schema");
exports.createRepository = (db, table) => {
  if (!Object.hasOwn(schema, table)) throw Error("Unknown table");
  const fields = schema[table];
  const list = db.prepare(`SELECT * FROM ${table} ORDER BY id DESC`),
    get = db.prepare(`SELECT * FROM ${table} WHERE id=?`),
    insert = db.prepare(
      `INSERT INTO ${table} (${fields.join(",")}) VALUES (${fields.map(() => "?").join(",")})`,
    ),
    update = db.prepare(
      `UPDATE ${table} SET ${fields.map((f) => f + "=?").join(",")} WHERE id=?`,
    ),
    remove = db.prepare(`DELETE FROM ${table} WHERE id=?`),
    count = db.prepare(`SELECT COUNT(*) AS n FROM ${table}`);
  return {
    list: () => list.all(),
    get: (id) => get.get(id),
    create: (values) => Number(insert.run(...values).lastInsertRowid),
    update: (id, values) => Boolean(update.run(...values, id).changes),
    remove: (id) => Boolean(remove.run(id).changes),
    count: () => count.get().n,
  };
};
