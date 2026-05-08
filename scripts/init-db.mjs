import pg from "pg";
import { randomBytes, scryptSync } from "crypto";

const { Client } = pg;

const databaseName = process.env.POSTGRES_DB || "skill_record_app";
const host = process.env.POSTGRES_HOST || "localhost";
const port = process.env.POSTGRES_PORT || "5432";
const user = process.env.POSTGRES_USER || "admin";
const password = process.env.POSTGRES_PASSWORD || "Root1234";
const adminDatabase = process.env.POSTGRES_ADMIN_DB || "postgres";

function hashPassword(value, salt = randomBytes(16).toString("hex")) {
  const hash = scryptSync(value, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

async function withClient(database, fn) {
  const client = new Client({ host, port: Number(port), user, password, database });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

async function main() {
  await withClient(adminDatabase, async (client) => {
    const existing = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [databaseName]);
    if (existing.rowCount === 0) {
      await client.query(`CREATE DATABASE ${quoteIdentifier(databaseName)}`);
      console.log(`Created database ${databaseName}`);
    } else {
      console.log(`Database ${databaseName} already exists`);
    }
  });

  await withClient(databaseName, async (client) => {
    await client.query(`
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

    const users = await client.query("SELECT COUNT(*) FROM app_users");
    if (Number(users.rows[0].count) === 0) {
      await client.query(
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
      console.log("Seeded login users: admin / Root1234 and user / User1234");
    } else {
      console.log("Users already exist; seed skipped");
    }
  });
}

function quoteIdentifier(value) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
