import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import { ensureSchema, getPool } from "@/lib/db";
import { tokenHash, verifyPassword } from "@/lib/password";
import type { Role, SessionUser } from "@/lib/types";

const sessionCookieName = "skill_record_session";
const sessionMaxAgeSeconds = 60 * 60 * 8;

type UserRow = {
  id: string;
  username: string;
  password_hash: string;
  role: Role;
  display_name: string;
};

export async function login(username: string, password: string) {
  await ensureSchema();
  const normalized = username.trim().toLowerCase();
  const result = await getPool().query<UserRow>(
    "SELECT id, username, password_hash, role, display_name FROM app_users WHERE username = $1",
    [normalized]
  );
  const user = result.rows[0];
  if (!user || !verifyPassword(password, user.password_hash)) return null;

  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + sessionMaxAgeSeconds * 1000);
  await getPool().query(
    "INSERT INTO app_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)",
    [tokenHash(token), user.id, expires]
  );

  const cookieStore = await cookies();
  cookieStore.set(sessionCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionMaxAgeSeconds
  });

  return toSessionUser(user);
}

export async function logout() {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookieName)?.value;
  if (token) {
    await ensureSchema();
    await getPool().query("DELETE FROM app_sessions WHERE token_hash = $1", [tokenHash(token)]);
  }
  cookieStore.delete(sessionCookieName);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookieName)?.value;
  if (!token) return null;

  await ensureSchema();
  const result = await getPool().query<UserRow>(
    `SELECT u.id, u.username, u.password_hash, u.role, u.display_name
     FROM app_sessions s
     JOIN app_users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [tokenHash(token)]
  );
  const user = result.rows[0];
  return user ? toSessionUser(user) : null;
}

function toSessionUser(user: UserRow): SessionUser {
  return {
    id: user.id,
    username: user.username,
    displayName: user.display_name,
    role: user.role
  };
}
