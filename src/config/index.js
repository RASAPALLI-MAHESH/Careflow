"use strict";

exports.loadConfig = () => ({
  port: Number(process.env.PORT || 3100),
  dbPath: process.env.DB_PATH || "data/hospital.db",
  username: process.env.ADMIN_USER || "admin",
  password: process.env.ADMIN_PASSWORD || "demo1234",
  sessionTtl: 8 * 3600000,
  version: process.env.APP_VERSION || require("../../package.json").version,
  requestLogging: process.env.REQUEST_LOGGING === "true",
});
