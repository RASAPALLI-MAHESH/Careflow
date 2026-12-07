"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { loadConfig } = require("./config");
const { openDatabase } = require("./database");
const schema = require("./database/schema");
const { createRepository } = require("./repositories/records");
const { createService } = require("./services/records");
const { createAuth } = require("./services/auth");
const { createRouter } = require("./routes/api");
const { send } = require("./utils/http");
const { HttpError } = require("./utils/errors");

exports.createApp = (file, overrides = {}) => {
  const config = { ...loadConfig(), ...overrides };
  const db = openDatabase(file || config.dbPath);
  const repositories = Object.fromEntries(
    Object.keys(schema).map((table) => [table, createRepository(db, table)]),
  );
  const services = Object.fromEntries(
    Object.entries(repositories).map(([table, repository]) => [
      table,
      createService(table, repository),
    ]),
  );
  const router = createRouter(createAuth(db, config), repositories, services);
  const startedAt = Date.now();
  let requests = 0;
  let completed = 0;
  let failures = 0;
  let durationSeconds = 0;
  const frontendDirectory = path.join(__dirname, "../dist");
  const contentTypes = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".svg": "image/svg+xml",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
  };

  const server = http.createServer(async (req, res) => {
    requests++;
    const started = process.hrtime.bigint();
    res.on("finish", () => {
      const duration = Number(process.hrtime.bigint() - started) / 1e9;
      durationSeconds += duration;
      completed++;
      if (res.statusCode >= 500) failures++;
      if (config.requestLogging) {
        // Exclude bodies, credentials and query strings from operational logs.
        console.log(
          JSON.stringify({
            time: new Date().toISOString(),
            method: req.method,
            path: req.url.split("?")[0],
            status: res.statusCode,
            durationMs: Math.round(duration * 1000),
          }),
        );
      }
    });

    try {
      const pathname = new URL(req.url, "http://localhost").pathname;
      if (pathname === "/health" && req.method === "GET") {
        db.prepare("SELECT 1").get();
        return send(res, 200, {
          status: "ok",
          database: "connected",
          version: config.version,
          uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
        });
      }
      if (pathname === "/metrics" && req.method === "GET") {
        const metrics = [
          "# HELP hospital_requests_total Total HTTP requests received.",
          "# TYPE hospital_requests_total counter",
          `hospital_requests_total ${requests}`,
          "# HELP hospital_errors_total Total HTTP responses with server errors.",
          "# TYPE hospital_errors_total counter",
          `hospital_errors_total ${failures}`,
          "# HELP hospital_request_duration_seconds Duration of completed requests.",
          "# TYPE hospital_request_duration_seconds summary",
          `hospital_request_duration_seconds_sum ${durationSeconds}`,
          `hospital_request_duration_seconds_count ${completed}`,
          "# HELP hospital_uptime_seconds Time since application startup.",
          "# TYPE hospital_uptime_seconds gauge",
          `hospital_uptime_seconds ${(Date.now() - startedAt) / 1000}`,
          "# HELP hospital_memory_bytes Node.js resident memory usage.",
          "# TYPE hospital_memory_bytes gauge",
          `hospital_memory_bytes ${process.memoryUsage().rss}`,
          "",
        ].join("\n");
        return send(
          res,
          200,
          metrics,
          "text/plain; version=0.0.4; charset=utf-8",
        );
      }
      if (pathname.startsWith("/api/")) return await router(req, res, pathname);
      if (
        req.method !== "GET" ||
        (pathname !== "/" && !/^\/assets\/[a-zA-Z0-9_.-]+$/.test(pathname))
      ) {
        throw new HttpError(404, "Not found");
      }
      const name = pathname === "/" ? "index.html" : pathname.slice(1);
      const file = path.join(frontendDirectory, name);
      const type = contentTypes[path.extname(file)];
      if (!type || !fs.existsSync(file)) throw new HttpError(404, "Not found");
      return send(res, 200, fs.readFileSync(file), type);
    } catch (error) {
      if (!error.status || error.status >= 500)
        console.error("Request failed:", error.code || error.name);
      if (!res.headersSent && !res.destroyed) {
        send(res, error.status || 500, {
          error: error.status ? error.message : "Internal server error",
        });
      } else if (!res.writableEnded) {
        res.destroy();
      }
    }
  });
  server.requestTimeout = 15000;
  server.headersTimeout = 10000;
  server.on("close", () => db.close());
  return server;
};
