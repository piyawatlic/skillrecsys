import Image from "next/image";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { getSessionUser } from "@/lib/auth";

export default async function LoginPage() {
  const user = await getSessionUser();
  if (user) redirect("/");

  return (
    <main className="apple-shell min-h-screen">
      <div className="container flex min-h-screen items-center justify-center py-10">
        <div className="grid w-full items-center gap-8 lg:grid-cols-[1fr_420px]">
          <section className="max-w-2xl">
            <div className="mb-6 flex items-center gap-4">
              <Image
                src="/logo-lic.jpg"
                alt="Long Industrial and Community Education College"
                width={104}
                height={104}
                priority
                className="rounded-3xl object-cover shadow-[0_18px_50px_rgba(150,20,25,0.25)] ring-1 ring-white/70"
              />
              <div>
                <p className="text-sm font-medium text-[#8f0d18]">วิทยาลัยการอาชีพลอง Long Industrial and Community Education College</p>
                <h1 className="text-3xl font-semibold leading-tight text-[#1d1d1f] md:text-5xl">
                  ระบบบันทึกข้อมูลผู้ผ่านการทดสอบมาตรฐานฝีมือแรงงานแห่งชาติ
                </h1>
              </div>
            </div>
            <p className="max-w-xl text-lg leading-8 text-[#6e6e73]">
              ฟอร์มบันทึกข้อมูลผู้ผ่านการทดสอบมาตรฐานฝีมือแรงงานแห่งชาติ พร้อมแดชบอร์ดสำหรับผู้ดูแลระบบ และรายงานรูปแบบเอกสารราชการไทย
            </p>
          </section>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
