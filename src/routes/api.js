"use strict";
const { readJson, send } = require("../utils/http");
const { HttpError } = require("../utils/errors");
const { authenticate } = require("../middleware/auth");
const { handleRecords } = require("../controllers/records");
exports.createRouter = (auth, repos, services) => async (req, res, p) => {
  if (p === "/api/login" && req.method === "POST")
    return send(
      res,
      200,
      auth.login(await readJson(req), req.socket.remoteAddress),
    );
  const token = authenticate(req, auth);
  if (p === "/api/logout" && req.method === "POST")
    return send(res, 200, auth.logout(token));
  if (p === "/api/stats" && req.method === "GET")
    return send(
      res,
      200,
      Object.fromEntries(Object.entries(repos).map(([k, r]) => [k, r.count()])),
    );
  const m = p.match(
    /^\/api\/(patients|doctors|appointments|bills)(?:\/(\d+))?$/,
  );
  if (!m) throw new HttpError(404, "Not found");
  return handleRecords(req, res, services[m[1]], m[2]);
};
