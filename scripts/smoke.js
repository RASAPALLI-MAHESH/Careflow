"use strict";

const assert = require("node:assert/strict");
const { loadConfig } = require("../src/config");
const config = loadConfig();
const base = process.env.BASE_URL || `http://127.0.0.1:${config.port}`;

async function request(path, options = {}) {
  const response = await fetch(base + path, {
    ...options,
    signal: AbortSignal.timeout(10000),
  });
  assert.ok(response.ok, `${path} returned HTTP ${response.status}`);
  return response;
}

async function main() {
  const health = await (await request("/health")).json();
  assert.equal(health.status, "ok");
  assert.equal(health.database, "connected");
  assert.match(await (await request("/")).text(), /CareFlow/);
  assert.match(
    await (await request("/metrics")).text(),
    /hospital_requests_total/,
  );
  const login = await request("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: config.username,
      password: config.password,
    }),
  });
  const { token } = await login.json();
  assert.ok(token, "Login must return a session token");
  const headers = { Authorization: `Bearer ${token}` };
  try {
    const stats = await (await request("/api/stats", { headers })).json();
    assert.ok(Number.isInteger(stats.patients));
    for (const table of ["patients", "doctors", "appointments", "bills"]) {
      assert.ok(
        Array.isArray(
          await (await request("/api/" + table, { headers })).json(),
        ),
      );
    }
  } finally {
    await request("/api/logout", { method: "POST", headers });
  }
  console.log(`Smoke test passed against ${base}, version ${health.version}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
