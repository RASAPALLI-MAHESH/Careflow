process.env.ADMIN_USER = "admin";
process.env.ADMIN_PASSWORD = "demo1234";
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../server");
let server, base, token;
before(async () => {
  server = createApp(":memory:");
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = "http://127.0.0.1:" + server.address().port;
  const r = await call(
    "/api/login",
    "POST",
    { username: "admin", password: "demo1234" },
    false,
  );
  token = r.body.token;
  assert.equal(r.status, 200);
});
after(() => new Promise((r) => server.close(r)));
async function call(p, method = "GET", data, auth = true) {
  const r = await fetch(base + p, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(auth ? { Authorization: "Bearer " + token } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  return { status: r.status, body: await r.json() };
}
test("health check", async () =>
  assert.equal((await call("/health")).body.status, "ok"));
test("reject unauthenticated records", async () =>
  assert.equal((await call("/api/patients", "GET", null, false)).status, 401));
test("reject incorrect password", async () =>
  assert.equal(
    (
      await call(
        "/api/login",
        "POST",
        { username: "admin", password: "wrong" },
        false,
      )
    ).status,
    401,
  ));
for (const [table, data] of Object.entries({
  patients: {
    name: "Demo Patient",
    age: 25,
    phone: "0000000000",
    condition: "Demo",
  },
  doctors: {
    name: "Demo Doctor",
    specialization: "General",
    phone: "0000000000",
  },
  appointments: {
    patient: "Demo Patient",
    doctor: "Demo Doctor",
    date: "2026-12-08",
    status: "Scheduled",
  },
  bills: { patient: "Demo Patient", amount: 500, status: "Pending" },
}))
  test(table + " CRUD", async () => {
    const p = "/api/" + table;
    const created = await call(p, "POST", data);
    assert.equal(created.status, 201);
    const id = created.body.id;
    assert.equal((await call(p)).body[0].id, id);
    assert.equal((await call(p + "/" + id, "PUT", data)).status, 200);
    assert.equal((await call(p + "/" + id, "DELETE")).status, 200);
    assert.equal((await call(p)).body.length, 0);
  });
test("reject invalid fields", async () =>
  assert.equal(
    (await call("/api/patients", "POST", { name: "X" })).status,
    400,
  ));
test("dashboard statistics", async () =>
  assert.deepEqual((await call("/api/stats")).body, {
    patients: 0,
    doctors: 0,
    appointments: 0,
    bills: 0,
  }));
test("static frontend served", async () =>
  assert.match(await (await fetch(base)).text(), /CareFlow/));
test("monitoring metrics exposed", async () =>
  assert.match(
    await (await fetch(base + "/metrics")).text(),
    /hospital_requests_total/,
  ));
test("logout revokes token", async () => {
  assert.equal((await call("/api/logout", "POST")).status, 200);
  assert.equal((await call("/api/stats")).status, 401);
});
