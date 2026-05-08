import { Pool } from "pg";
import { hashPassword } from "@/lib/password";

const defaultDatabaseUrl = "postgresql://admin:Root1234@localhost:5432/skill_record_app";

declare global {
  // eslint-disable-next-line no-var
  var skillRecordPool: Pool | undefined;
  // eslint-disable-next-line no-var
  var skillRecordSchemaReady: Promise<void> | undefined;
}

export function getDatabaseUrl() {
  return process.env.DATABASE_URL || defaultDatabaseUrl;
}

export function getPool() {
  if (!global.skillRecordPool) {
    global.skillRecordPool = new Pool({
      connectionString: getDatabaseUrl(),
      max: 10
    });
  }
  return global.skillRecordPool;
}

export async function ensureSchema() {
  if (!global.skillRecordSchemaReady) {
    global.skillRecordSchemaReady = createSchema();
  }
  return global.skillRecordSchemaReady;
}

async function createSchema() {
  const pool = getPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('user', 'admin')),
      display_name TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS app_sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS skill_records (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      user_type TEXT NOT NULL,
      major TEXT NOT NULL,
      has_certification BOOLEAN NOT NULL DEFAULT false,
      certifications_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      attachments_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_by TEXT REFERENCES app_users(id) ON DELETE SET NULL,
      submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS skill_records_created_by_idx ON skill_records(created_by);
    CREATE INDEX IF NOT EXISTS skill_records_submitted_at_idx ON skill_records(submitted_at DESC);
    CREATE INDEX IF NOT EXISTS app_sessions_expires_at_idx ON app_sessions(expires_at);
  `);

  await seedUsers();
}

async function seedUsers() {
  const pool = getPool();
  const existing = await pool.query<{ count: string }>("SELECT COUNT(*) FROM app_users");
  if (Number(existing.rows[0]?.count || 0) > 0) return;

  await pool.query(
    `INSERT INTO app_users (id, username, password_hash, role, display_name)
     VALUES ($1, $2, $3, $4, $5), ($6, $7, $8, $9, $10)`,
    [
      "admin-local",
      "admin",
      hashPassword("Root1234"),
      "admin",
      "ผู้ดูแลระบบ",
      "user-local",
      "user",
      hashPassword("User1234"),
      "user",
      "ผู้ใช้งานทั่วไป"
    ]
  );
}
