"use strict";
exports.authenticate = (req, auth) => {
  const token = (req.headers.authorization || "").replace(/^Bearer /, "");
  auth.verify(token);
  return token;
};
