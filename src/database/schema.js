"use strict";
module.exports = Object.freeze({
  patients: ["name", "age", "phone", "condition"],
  doctors: ["name", "specialization", "phone"],
  appointments: ["patient", "doctor", "date", "status"],
  bills: ["patient", "amount", "status"],
});
