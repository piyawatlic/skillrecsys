import { randomUUID } from "crypto";
import { ensureSchema, getPool } from "@/lib/db";
import type {
  Attachment,
  Certification,
  SessionUser,
  SkillRecord,
  SkillRecordInput,
  UserType
} from "@/lib/types";

type RecordRow = {
  id: string;
  full_name: string;
  user_type: UserType;
  major: string;
  has_certification: boolean;
  certifications_json: Certification[] | string | null;
  attachments_json: Attachment[] | string | null;
  submitted_at: Date;
  updated_at: Date;
  created_by: string | null;
  created_by_name: string | null;
};

const allowedUserTypes = new Set(["civil_servant", "government_employee", "special_teacher", "other"]);

export async function listRecords(user: SessionUser) {
  await ensureSchema();
  const adminSql = `
    SELECT r.*, u.display_name AS created_by_name
    FROM skill_records r
    LEFT JOIN app_users u ON u.id = r.created_by
    ORDER BY r.submitted_at DESC
  `;
  const userSql = `
    SELECT r.*, u.display_name AS created_by_name
    FROM skill_records r
    LEFT JOIN app_users u ON u.id = r.created_by
    WHERE r.created_by = $1
    ORDER BY r.submitted_at DESC
  `;
  const result = user.role === "admin"
    ? await getPool().query<RecordRow>(adminSql)
    : await getPool().query<RecordRow>(userSql, [user.id]);
  return result.rows.map(mapRecord);
}

export async function createRecord(user: SessionUser, input: SkillRecordInput) {
  await ensureSchema();
  const clean = normalizeInput(input);
  const id = randomUUID();
  const result = await getPool().query<RecordRow>(
    `INSERT INTO skill_records
      (id, full_name, user_type, major, has_certification, certifications_json, attachments_json, created_by)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8)
     RETURNING *, NULL::text AS created_by_name`,
    [
      id,
      clean.fullName,
      clean.userType,
      clean.major,
      clean.hasCertification,
      JSON.stringify(clean.certifications),
      JSON.stringify(clean.attachments),
      user.id
    ]
  );
  return mapRecord({ ...result.rows[0], created_by_name: user.displayName });
}

export async function updateRecord(user: SessionUser, id: string, input: SkillRecordInput) {
  await ensureSchema();
  const existing = await findRecordOwner(id);
  if (!existing) return null;
  if (user.role !== "admin" && existing.created_by !== user.id) return "forbidden" as const;

  const clean = normalizeInput(input);
  const result = await getPool().query<RecordRow>(
    `UPDATE skill_records
     SET full_name = $2,
         user_type = $3,
         major = $4,
         has_certification = $5,
         certifications_json = $6::jsonb,
         attachments_json = $7::jsonb,
         updated_at = now()
     WHERE id = $1
     RETURNING *,
       (SELECT display_name FROM app_users WHERE app_users.id = skill_records.created_by) AS created_by_name`,
    [
      id,
      clean.fullName,
      clean.userType,
      clean.major,
      clean.hasCertification,
      JSON.stringify(clean.certifications),
      JSON.stringify(clean.attachments)
    ]
  );
  return result.rows[0] ? mapRecord(result.rows[0]) : null;
}

export async function deleteRecord(user: SessionUser, id: string) {
  await ensureSchema();
  if (user.role !== "admin") return "forbidden" as const;
  const result = await getPool().query("DELETE FROM skill_records WHERE id = $1", [id]);
  return (result.rowCount || 0) > 0;
}

async function findRecordOwner(id: string) {
  const result = await getPool().query<{ created_by: string | null }>(
    "SELECT created_by FROM skill_records WHERE id = $1",
    [id]
  );
  return result.rows[0] || null;
}

export function normalizeInput(input: SkillRecordInput): SkillRecordInput {
  const fullName = String(input.fullName || "").trim();
  const major = String(input.major || "").trim();
  const userType = allowedUserTypes.has(input.userType) ? input.userType : "other";
  const hasCertification = Boolean(input.hasCertification);

  if (!fullName) throw new Error("กรุณากรอกชื่อ-นามสกุล");
  if (!major) throw new Error("กรุณากรอกสาขาวิชา");

  const certifications = hasCertification
    ? (Array.isArray(input.certifications) ? input.certifications : [])
        .map((item) => ({
          occupation: String(item.occupation || "").trim(),
          branch: String(item.branch || "").trim(),
          level: String(item.level || "").trim()
        }))
        .filter((item) => item.occupation || item.branch || item.level)
    : [];

  const attachments = (Array.isArray(input.attachments) ? input.attachments : [])
    .slice(0, 8)
    .map((item) => ({
      name: String(item.name || "file"),
      type: String(item.type || "application/octet-stream"),
      dataUrl: String(item.dataUrl || "")
    }))
    .filter((item) => item.dataUrl.startsWith("data:"));

  return {
    fullName,
    major,
    userType,
    hasCertification,
    certifications,
    attachments
  };
}

function mapRecord(row: RecordRow): SkillRecord {
  return {
    id: row.id,
    fullName: row.full_name,
    userType: row.user_type,
    major: row.major,
    hasCertification: row.has_certification,
    certifications: parseJsonArray<Certification>(row.certifications_json),
    attachments: parseJsonArray<Attachment>(row.attachments_json),
    submittedAt: row.submitted_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
    createdBy: row.created_by,
    createdByName: row.created_by_name
  };
}

function parseJsonArray<T>(value: T[] | string | null): T[] {
  if (Array.isArray(value)) return value;
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
