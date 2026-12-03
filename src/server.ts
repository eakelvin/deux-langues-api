import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { verifyDatabaseConnection } from "./db/index.js";
import { startExpiredAuthCleanup } from "./utils/expired-auth-cleanup.js";

const app = createApp();

verifyDatabaseConnection()
  .then(() => {
    startExpiredAuthCleanup();
    app.listen(env.port, () => {
      console.log(`Listening on http://localhost:${env.port}`);
    });
  })
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "Unknown database error";
    console.error(`Database connection failed: ${message}`);
    process.exit(1);
  });
