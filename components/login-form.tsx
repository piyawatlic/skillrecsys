"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LogIn, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("Root1234");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setMessage("");

    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });

    setIsLoading(false);

    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      setMessage(body.message || "เข้าสู่ระบบไม่สำเร็จ");
      return;
    }

    router.replace("/");
    router.refresh();
  }

  return (
    <Card className="apple-panel w-full max-w-md overflow-hidden">
      <div className="brand-glass h-2" />
      <CardHeader className="space-y-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1d1d1f] text-white shadow-[0_14px_35px_rgba(0,0,0,0.2)]">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <CardTitle className="text-2xl">เข้าสู่ระบบ</CardTitle>
          <CardDescription>
            วิทยาลัยการอาชีพลอง Long Industrial and Community Education College
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="username">ชื่อผู้ใช้</Label>
            <Input
              id="username"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">รหัสผ่าน</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
          {message ? <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{message}</p> : null}
          <Button className="w-full" type="submit" disabled={isLoading}>
            <LogIn className="h-4 w-4" aria-hidden="true" />
            {isLoading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
          </Button>
        </form>
        <div className="mt-4 rounded-md border border-black/[0.06] bg-[#f5f5f7] p-3 text-xs text-muted-foreground">
          บัญชีเริ่มต้น: admin / Root1234 และ user / User1234
        </div>
      </CardContent>
    </Card>
  );
}
