export const modules = {
  patients: {
    title: "Patients",
    singular: "patient",
    description: "Patient registrations and care details.",
    fields: ["name", "age", "phone", "condition"],
  },
  doctors: {
    title: "Doctors",
    singular: "doctor",
    description: "Your medical team and their specialties.",
    fields: ["name", "specialization", "phone"],
  },
  appointments: {
    title: "Appointments",
    singular: "appointment",
    description: "Schedule visits and keep track of their status.",
    fields: ["patient", "doctor", "date", "status"],
  },
  bills: {
    title: "Billing",
    singular: "bill",
    description: "Invoices, payments and outstanding balances.",
    fields: ["patient", "amount", "status"],
  },
};

export const statuses = (module) =>
  module === "appointments"
    ? ["Scheduled", "Completed", "Cancelled"]
    : ["Pending", "Paid"];
export const label = (field) =>
  field === "amount"
    ? "Amount (INR)"
    : field.charAt(0).toUpperCase() + field.slice(1);
export const money = (value) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    Number(value),
  );
