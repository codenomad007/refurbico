import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";

const { Pool } = pg;

let _pool: pg.Pool | null = null;
let _db: ReturnType<typeof drizzle> | null = null;

let _readPool: pg.Pool | null = null;
let _readDb: ReturnType<typeof drizzle> | null = null;

export function getPool() {
  if (_pool) return _pool;
  if (!process.env.DATABASE_URL) return null;
  _pool = new Pool({ connectionString: process.env.DATABASE_URL });
  return _pool;
}

export function getDb() {
  if (_db) return _db;
  const pool = getPool();
  if (!pool) return null;
  _db = drizzle(pool);
  return _db;
}

/** Optional read replica for heavy SELECT paths (lists, message history). Falls back to primary. */
export function getPoolRead() {
  const readUrl = process.env.DATABASE_READ_URL?.trim();
  if (!readUrl) return getPool();
  if (_readPool) return _readPool;
  if (!process.env.DATABASE_URL) return null;
  _readPool = new Pool({ connectionString: readUrl });
  return _readPool;
}

export function getDbRead() {
  if (!process.env.DATABASE_READ_URL?.trim()) return getDb();
  if (_readDb) return _readDb;
  const pool = getPoolRead();
  if (!pool) return getDb();
  _readDb = drizzle(pool);
  return _readDb;
}

export async function closeDb() {
  if (_readPool) {
    await _readPool.end();
    _readPool = null;
    _readDb = null;
  }
  const pool = getPool();
  if (!pool) return;
  await pool.end();
  _pool = null;
  _db = null;
}
