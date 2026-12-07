"use strict";
const { validate } = require("./validation");
const { HttpError } = require("../utils/errors");
exports.createService = (table, repo) => {
  const missing = () => {
    throw new HttpError(404, "Not found");
  };
  return {
    list: repo.list,
    get: (id) => repo.get(id) || missing(),
    create: (b) => ({ id: repo.create(validate(table, b)) }),
    update: (id, b) => {
      if (!repo.update(id, validate(table, b))) missing();
      return { ok: true };
    },
    remove: (id) => {
      if (!repo.remove(id)) missing();
      return { ok: true };
    },
  };
};
