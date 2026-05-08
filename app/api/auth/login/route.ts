import { NextResponse } from "next/server";
import { login } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const user = await login(String(body.username || ""), String(body.password || ""));
    if (!user) {
      return NextResponse.json({ message: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" }, { status: 401 });
    }
    return NextResponse.json({ user });
  } catch (error) {
    const message = error instanceof Error ? error.message : "เข้าสู่ระบบไม่สำเร็จ";
    return NextResponse.json({ message }, { status: 500 });
  }
}
