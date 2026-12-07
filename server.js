"use strict";
const { createApp } = require("./src/app");
const { loadConfig } = require("./src/config");

if (require.main === module) {
  const config = loadConfig();
  if (process.env.NODE_ENV === "production" && config.password === "demo1234") {
    console.error("Set a non-default ADMIN_PASSWORD for production");
    process.exit(1);
  }
  const server = createApp();
  server.on("error", (error) => {
    console.error(`Cannot start CareFlow: ${error.message}`);
    process.exit(1);
  });
  server.listen(config.port, "0.0.0.0", () => {
    console.log(`CareFlow ${config.version} listening on port ${config.port}`);
  });
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => {
      console.log(`Received ${signal}, finishing active requests`);
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(1), 10000).unref();
    });
  }
}

module.exports = { createApp };
