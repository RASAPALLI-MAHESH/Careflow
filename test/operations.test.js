"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../server");

test("health identifies the release and metrics report completed requests", async () => {
  const server = createApp(":memory:", { version: "build-test" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const health = await (await fetch(base + "/health")).json();
    assert.equal(health.status, "ok");
    assert.equal(health.database, "connected");
    assert.equal(health.version, "build-test");
    assert.ok(health.uptimeSeconds >= 0);
    const response = await fetch(base + "/metrics");
    const metrics = await response.text();
    assert.match(response.headers.get("content-type"), /version=0.0.4/);
    assert.match(metrics, /hospital_requests_total 2\n/);
    assert.match(metrics, /hospital_request_duration_seconds_count 1\n/);
    assert.match(metrics, /hospital_errors_total 0\n/);
    assert.match(metrics, /hospital_memory_bytes \d+/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("built React assets are served with the correct types and unknown paths are rejected", async () => {
  const server = createApp(":memory:");
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const html = await (await fetch(base)).text();
    const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^\"]+)"/g)].map(
      (match) => match[1],
    );
    assert.ok(assets.some((asset) => asset.endsWith(".js")));
    assert.ok(assets.some((asset) => asset.endsWith(".css")));
    for (const asset of assets) {
      const response = await fetch(base + asset);
      assert.equal(response.status, 200);
      assert.match(
        response.headers.get("content-type"),
        /text\/(javascript|css)/,
      );
    }
    assert.equal((await fetch(base + "/assets/missing.js")).status, 404);
    assert.equal((await fetch(base + "/server.js")).status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
