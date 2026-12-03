import { pool } from "../db/index.js";
import { cleanupExpiredAuthData } from "../services/cleanup.service.js";

async function main() {
  const result = await cleanupExpiredAuthData();
  console.log(result);
  await pool.end();
}

main().catch(async (error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown cleanup error";
  console.error(message);
  await pool.end();
  process.exit(1);
});
