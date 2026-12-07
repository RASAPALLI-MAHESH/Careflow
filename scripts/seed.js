"use strict";

const { openDatabase } = require("../src/database");
const { loadConfig } = require("../src/config");
const { createRepository } = require("../src/repositories/records");

const config = loadConfig();
const db = openDatabase(config.dbPath);
const date = new Date().toISOString().slice(0, 10);
const samples = {
  patients: [
    ["Asha Demo", "28", "0000000001", "Routine checkup"],
    ["Ravi Example", "42", "0000000002", "Follow-up"],
    ["Meera Sample", "35", "0000000003", "Consultation"],
  ],
  doctors: [
    ["Dr. Anil Demo", "General Medicine", "0000000011"],
    ["Dr. Priya Example", "Orthopedics", "0000000012"],
  ],
  appointments: [
    ["Asha Demo", "Dr. Anil Demo", date, "Scheduled"],
    ["Ravi Example", "Dr. Priya Example", date, "Completed"],
    ["Meera Sample", "Dr. Anil Demo", date, "Cancelled"],
  ],
  bills: [
    ["Asha Demo", "750.00", "Pending"],
    ["Ravi Example", "1200.00", "Paid"],
  ],
};

try {
  db.exec("BEGIN IMMEDIATE");
  const populated = Object.keys(samples).some(
    (table) => createRepository(db, table).count() > 0,
  );
  if (populated) {
    console.log("Database already contains records. Seed skipped.");
  } else {
    for (const [table, rows] of Object.entries(samples)) {
      const repository = createRepository(db, table);
      for (const row of rows) repository.create(row);
    }
    console.log(`Synthetic demo records added to ${config.dbPath}`);
  }
  db.exec("COMMIT");
} catch (error) {
  db.exec("ROLLBACK");
  throw error;
} finally {
  db.close();
}
