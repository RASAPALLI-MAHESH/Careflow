"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../server");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
async function start(file = ":memory:", opts = {}) {
  const s = createApp(file, opts);
  await new Promise((r) => s.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + s.address().port;
  let token;
  return {
    close: () => new Promise((r) => s.close(r)),
    setToken: (t) => (token = t),
    call: async (p, method = "GET", body, headers = {}) => {
      const r = await fetch(base + p, {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: "Bearer " + token } : {}),
          ...headers,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return { status: r.status, body: await r.json(), headers: r.headers };
    },
    login: async function () {
      const r = await this.call("/api/login", "POST", {
        username: "admin",
        password: "demo1234",
      });
      token = r.body.token;
      return token;
    },
  };
}
test("strict API validation and individual record retrieval", async () => {
  const a = await start();
  try {
    await a.login();
    const p = { name: "Demo", age: 25, phone: "123", condition: "Demo" };
    const r = await a.call("/api/patients", "POST", p);
    assert.equal(r.status, 201);
    assert.equal(
      (await a.call("/api/patients/" + r.body.id)).body.name,
      "Demo",
    );
    assert.equal((await a.call("/api/patients/999")).status, 404);
    assert.equal((await a.call("/api/patients/0")).status, 400);
    assert.equal(
      (await a.call("/api/patients", "POST", { ...p, extra: true })).status,
      400,
    );
    assert.equal((await a.call("/api/patients", "POST", null)).status, 400);
    assert.equal(
      (
        await a.call("/api/patients", "POST", p, {
          "Content-Type": "text/plain",
        })
      ).status,
      415,
    );
    assert.equal(
      (
        await a.call("/api/appointments", "POST", {
          patient: "Demo",
          doctor: "Demo",
          date: "2026-02-30",
          status: "Scheduled",
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await a.call("/api/bills", "POST", {
          patient: "Demo",
          amount: "1.001",
          status: "Paid",
        })
      ).status,
      400,
    );
    assert.equal((await a.call("/api/patients", "PATCH")).status, 405);
    assert.equal(
      (await a.call("/api/patients", "POST", { ...p, name: "x".repeat(33000) }))
        .status,
      413,
    );
  } finally {
    await a.close();
  }
});
test("login rate limit", async () => {
  const a = await start();
  try {
    for (let i = 0; i < 10; i++)
      assert.equal(
        (
          await a.call("/api/login", "POST", {
            username: "admin",
            password: "wrong",
          })
        ).status,
        401,
      );
    assert.equal(
      (
        await a.call("/api/login", "POST", {
          username: "admin",
          password: "wrong",
        })
      ).status,
      429,
    );
  } finally {
    await a.close();
  }
});
test("session expiry", async () => {
  const a = await start(":memory:", { sessionTtl: -1 });
  try {
    await a.login();
    assert.equal((await a.call("/api/stats")).status, 401);
  } finally {
    await a.close();
  }
});
test("database and hashed sessions survive restart", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "careflow-"));
  const file = path.join(dir, "test.db");
  let a = await start(file);
  try {
    const token = await a.login();
    await a.call("/api/patients", "POST", {
      name: "Demo",
      age: 20,
      phone: "123",
      condition: "Demo",
    });
    await a.close();
    a = await start(file);
    a.setToken(token);
    assert.equal((await a.call("/api/stats")).body.patients, 1);
    assert.equal((await a.call("/api/logout", "POST")).status, 200);
    assert.equal((await a.call("/api/stats")).status, 401);
  } finally {
    await a.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
test("security headers and injection input stored as data", async () => {
  const a = await start();
  try {
    await a.login();
    const name = "Robert'); DROP TABLE patients;--";
    assert.equal(
      (
        await a.call("/api/patients", "POST", {
          name,
          age: 20,
          phone: "123",
          condition: "Demo",
        })
      ).status,
      201,
    );
    const r = await a.call("/api/patients");
    assert.equal(r.body[0].name, name);
    assert.equal(r.headers.get("x-frame-options"), "DENY");
    assert.ok(r.headers.get("content-security-policy"));
  } finally {
    await a.close();
  }
});
