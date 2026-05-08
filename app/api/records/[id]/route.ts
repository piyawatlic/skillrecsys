import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { deleteRecord, updateRecord } from "@/lib/records";
import type { SkillRecordInput } from "@/lib/types";

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function getId(context: RouteContext) {
  const params = await context.params;
  return params.id;
}

export async function PATCH(request: Request, context: RouteContext) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  try {
    const record = await updateRecord(user, await getId(context), (await request.json()) as SkillRecordInput);
    if (record === "forbidden") return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    if (!record) return NextResponse.json({ message: "Not found" }, { status: 404 });
    return NextResponse.json({ record });
  } catch (error) {
    const message = error instanceof Error ? error.message : "แก้ไขข้อมูลไม่สำเร็จ";
    return NextResponse.json({ message }, { status: 400 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

  const result = await deleteRecord(user, await getId(context));
  if (result === "forbidden") return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  if (!result) return NextResponse.json({ message: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
