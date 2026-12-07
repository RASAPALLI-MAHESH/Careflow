"use strict";
const schema = require("../database/schema");
const { HttpError } = require("../utils/errors");
const fail = (m) => {
  throw new HttpError(400, m);
};
exports.validate = (table, b) => {
  const fields = schema[table];
  if (fields.some((f) => typeof b[f] !== "string" && typeof b[f] !== "number"))
    fail("All fields are required");
  if (Object.keys(b).some((k) => !fields.includes(k))) fail("Unexpected field");
  const v = fields.map((f) => String(b[f]).trim());
  if (v.some((x) => !x || x.length > 200))
    fail("Fields must contain 1–200 characters");
  if (table === "patients" && (!/^\d+$/.test(v[1]) || +v[1] > 130))
    fail("Invalid age");
  if (table === "appointments") {
    const date = v[2];
    const d = new Date(date + "T00:00:00Z");
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(d.valueOf()) ||
      d.toISOString().slice(0, 10) !== date ||
      !["Scheduled", "Completed", "Cancelled"].includes(v[3])
    )
      fail("Invalid appointment");
  }
  if (table === "bills") {
    if (!/^\d+(?:\.\d{1,2})?$/.test(v[1]) || +v[1] > 100000000)
      fail("Invalid amount");
    if (!["Paid", "Pending"].includes(v[2])) fail("Invalid status");
  }
  return v;
};
