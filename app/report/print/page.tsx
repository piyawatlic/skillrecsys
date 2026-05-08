import Image from "next/image";
import { redirect } from "next/navigation";
import { PrintActions } from "@/components/print-actions";
import { getSessionUser } from "@/lib/auth";
import { listRecords } from "@/lib/records";
import { formatThaiDate, formatThaiLongDate } from "@/lib/utils";
import { userTypeLabels } from "@/lib/types";

export default async function PrintReportPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const records = await listRecords(user);
  const total = records.length;
  const passed = records.filter((record) => record.hasCertification).length;
  const never = total - passed;
  const majors = new Set(records.map((record) => record.major).filter(Boolean)).size;
  const issueDate = formatThaiLongDate(new Date());

  return (
    <main className="min-h-screen bg-slate-100 py-0 gov-print-font">
      <PrintActions />
      <article className="print-page thai-official-paper mx-auto my-6 max-w-7xl border bg-white p-8 shadow-gov">
        <header className="grid grid-cols-[92px_1fr_160px] items-start gap-5 border-b-4 border-primary pb-5">
          <Image src="/logo-lic.jpg" alt="" width={92} height={92} priority className="rounded-2xl object-cover object-top" />
          <div>
            <p className="text-sm font-semibold text-amber-700">บันทึกข้อความ / รายงานสรุปผล</p>
            <h1 className="mt-1 text-3xl font-bold leading-tight text-slate-950">
              ระบบบันทึกข้อมูลผู้ผ่านการทดสอบมาตรฐานฝีมือแรงงานแห่งชาติ
            </h1>
            <p className="mt-2 text-base text-slate-700">
              วิทยาลัยการอาชีพลอง Long Industrial and Community Education College
            </p>
          </div>
          <div className="text-right text-sm text-slate-700">
            <p>เลขที่เอกสาร</p>
            <p className="font-semibold">LICEC-SKILL/{new Date().getFullYear()}</p>
            <p className="mt-3">วันที่ {issueDate}</p>
          </div>
        </header>

        <section className="mt-6 grid gap-3 md:grid-cols-4">
          <Summary label="จำนวนผู้เข้าร่วมทั้งหมด" value={total} />
          <Summary label={`ผ่านการทดสอบ ${total ? Math.round((passed / total) * 100) : 0}%`} value={passed} />
          <Summary label={`ไม่เคยทดสอบ ${total ? Math.round((never / total) * 100) : 0}%`} value={never} />
          <Summary label="จำนวนสาขาวิชา" value={majors} />
        </section>

        <section className="mt-7">
          <h2 className="text-lg font-bold text-slate-950">รายละเอียดข้อมูลรายบุคคล</h2>
          <table className="mt-3 w-full border-collapse text-sm">
            <thead>
              <tr className="bg-primary text-white">
                <th className="border border-primary px-2 py-2">ลำดับ</th>
                <th className="border border-primary px-2 py-2 text-left">ชื่อ-นามสกุล</th>
                <th className="border border-primary px-2 py-2 text-left">ประเภทผู้ใช้</th>
                <th className="border border-primary px-2 py-2 text-left">สาขาวิชา</th>
                <th className="border border-primary px-2 py-2">สถานะ</th>
                <th className="border border-primary px-2 py-2 text-left">รายละเอียดทดสอบ</th>
                <th className="border border-primary px-2 py-2">วันที่บันทึก</th>
              </tr>
            </thead>
            <tbody>
              {records.length ? (
                records.map((record, index) => (
                  <tr key={record.id} className="break-inside-avoid odd:bg-white even:bg-slate-50">
                    <td className="border px-2 py-2 text-center">{index + 1}</td>
                    <td className="border px-2 py-2">{record.fullName}</td>
                    <td className="border px-2 py-2">{userTypeLabels[record.userType]}</td>
                    <td className="border px-2 py-2">{record.major}</td>
                    <td className="border px-2 py-2 text-center">
                      {record.hasCertification ? "ผ่านการทดสอบ" : "ไม่เคยทดสอบ"}
                    </td>
                    <td className="border px-2 py-2">
                      {record.certifications.length
                        ? record.certifications
                            .map((cert, certIndex) =>
                              `${certIndex + 1}. ${cert.occupation} ${cert.branch} ${cert.level}`.trim()
                            )
                            .join(" / ")
                        : "-"}
                    </td>
                    <td className="border px-2 py-2 text-center">{formatThaiDate(record.submittedAt)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="border px-2 py-8 text-center text-slate-500" colSpan={7}>
                    ไม่มีข้อมูลในระบบ
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        <footer className="mt-10 grid grid-cols-2 gap-12 text-center text-sm">
          <div>
            <div className="mx-auto mb-2 h-14 w-72 border-b border-slate-400" />
            <p>ผู้จัดทำรายงาน</p>
            <p className="text-slate-500">({user.displayName})</p>
          </div>
          <div>
            <div className="mx-auto mb-2 h-14 w-72 border-b border-slate-400" />
            <p>ผู้รับรองข้อมูล</p>
            <p className="text-slate-500">(................................................)</p>
          </div>
        </footer>
      </article>
    </main>
  );
}

function Summary({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3">
      <p className="text-3xl font-bold text-amber-900">{value}</p>
      <p className="text-sm text-amber-900">{label}</p>
    </div>
  );
}
