import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createRecord, listRecords } from "@/lib/records";
import type { SkillRecordInput } from "@/lib/types";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  const records = await listRecords(user);
  return NextResponse.json({ records });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    const input = (await request.json()) as SkillRecordInput;
    const record = await createRecord(user, input);
    return NextResponse.json({ record }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "บันทึกข้อมูลไม่สำเร็จ";
    return NextResponse.json({ message }, { status: 400 });
  }
}
