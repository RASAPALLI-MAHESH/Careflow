"use strict";
const crypto = require("node:crypto");
const { HttpError } = require("../utils/errors");
const digest = (t) => crypto.createHash("sha256").update(t).digest("hex");
const equal = (a, b) =>
  crypto.timingSafeEqual(Buffer.from(digest(a)), Buffer.from(digest(b)));
exports.createAuth = (db, config) => {
  const insert = db.prepare("INSERT INTO sessions VALUES (?,?)"),
    get = db.prepare("SELECT expires_at FROM sessions WHERE digest=?"),
    remove = db.prepare("DELETE FROM sessions WHERE digest=?"),
    purge = db.prepare("DELETE FROM sessions WHERE expires_at<=?");
  const attempts = new Map();
  return {
    login: (b, ip) => {
      const now = Date.now();
      for (const [k, v] of attempts) if (v.until <= now) attempts.delete(k);
      const a = attempts.get(ip) || { count: 0, until: now + 60000 };
      if (a.count >= 10) throw new HttpError(429, "Too many login attempts");
      if (
        typeof b.username !== "string" ||
        typeof b.password !== "string" ||
        !equal(b.username, config.username) ||
        !equal(b.password, config.password)
      ) {
        a.count++;
        attempts.set(ip, a);
        throw new HttpError(401, "Invalid credentials");
      }
      attempts.delete(ip);
      purge.run(now);
      const token = crypto.randomBytes(32).toString("hex");
      insert.run(digest(token), now + config.sessionTtl);
      return { token };
    },
    verify: (token) => {
      if (
        !/^[a-f0-9]{64}$/.test(token) ||
        !(get.get(digest(token))?.expires_at > Date.now())
      )
        throw new HttpError(401, "Please sign in");
    },
    logout: (token) => {
      remove.run(digest(token));
      return { ok: true };
    },
  };
};
