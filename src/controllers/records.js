"use strict";
const { readJson, send } = require("../utils/http");
const { HttpError } = require("../utils/errors");
exports.handleRecords = async (req, res, service, id) => {
  if (id !== undefined && (!Number.isSafeInteger(Number(id)) || Number(id) < 1))
    throw new HttpError(400, "Invalid record ID");
  switch (req.method) {
    case "GET":
      return send(res, 200, id ? service.get(id) : service.list());
    case "POST":
      if (!id) return send(res, 201, service.create(await readJson(req)));
      break;
    case "PUT":
      if (id) return send(res, 200, service.update(id, await readJson(req)));
      break;
    case "DELETE":
      if (id) return send(res, 200, service.remove(id));
      break;
  }
  throw new HttpError(405, "Method not allowed");
};
