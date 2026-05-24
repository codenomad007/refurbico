import "dotenv/config";

import { migrate } from "drizzle-orm/node-postgres/migrator";
import { closeDb, getDb } from "./conn";

const db = getDb();
if (!db) {
  throw new Error("DATABASE_URL not set; cannot run migrations.");
}

await migrate(db, { migrationsFolder: "server/db/migrations" });
await closeDb();

