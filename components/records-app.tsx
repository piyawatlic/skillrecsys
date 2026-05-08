"use client";

import Image from "next/image";
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  LogOut,
  Plus,
  Printer,
  Save,
  Search,
  Shield,
  Trash2,
  UploadCloud,
  UserRound,
  X
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { cn, formatThaiDate } from "@/lib/utils";
import type {
  Attachment,
  Certification,
  SessionUser,
  SkillRecord,
  SkillRecordInput,
  UserType
} from "@/lib/types";
import { userTypeLabels, userTypeOptions } from "@/lib/types";

type TabKey = "form" | "dashboard" | "report";
type FormState = SkillRecordInput & { id: string | null };

const emptyForm: FormState = {
  id: null,
  fullName: "",
  userType: "civil_servant",
  major: "",
  hasCertification: false,
  certifications: [],
  attachments: []
};

type RecordsAppProps = {
  user: SessionUser;
  initialRecords: SkillRecord[];
};

export function RecordsApp({ user, initialRecords }: RecordsAppProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("form");
  const [records, setRecords] = useState(initialRecords);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "passed" | "never">("all");
  const [userTypeFilter, setUserTypeFilter] = useState<"all" | UserType>("all");
  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [preview, setPreview] = useState<Attachment | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isAdmin = user.role === "admin";

  const filteredRecords = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return records.filter((record) => {
      const statusOk =
        statusFilter === "all" ||
        (statusFilter === "passed" ? record.hasCertification : !record.hasCertification);
      const userTypeOk = userTypeFilter === "all" || record.userType === userTypeFilter;
      const text = [
        record.fullName,
        record.major,
        userTypeLabels[record.userType],
        record.createdByName,
        record.submittedAt
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return statusOk && userTypeOk && (!needle || text.includes(needle));
    });
  }, [records, search, statusFilter, userTypeFilter]);

  const stats = useMemo(() => buildStats(records), [records]);

  function flash(text: string) {
    setMessage(text);
    window.setTimeout(() => setMessage(""), 2800);
  }

  function resetForm() {
    setForm(emptyForm);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function updateForm<Key extends keyof FormState>(key: Key, value: FormState[Key]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function setCertification(index: number, field: keyof Certification, value: string) {
    setForm((current) => ({
      ...current,
      certifications: current.certifications.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item
      )
    }));
  }

  function addCertification() {
    setForm((current) => ({
      ...current,
      hasCertification: true,
      certifications: [...current.certifications, { occupation: "", branch: "", level: "" }]
    }));
  }

  function removeCertification(index: number) {
    setForm((current) => ({
      ...current,
      certifications: current.certifications.filter((_, itemIndex) => itemIndex !== index)
    }));
  }

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    const accepted = files.filter((file) => /\.(pdf|jpe?g|png)$/i.test(file.name));
    const attachments = await Promise.all(
      accepted.map(
        (file) =>
          new Promise<Attachment>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({
                name: file.name,
                type: file.type || "application/octet-stream",
                dataUrl: String(reader.result || "")
              });
            reader.onerror = reject;
            reader.readAsDataURL(file);
          })
      )
    );
    setForm((current) => ({
      ...current,
      attachments: [...current.attachments, ...attachments].slice(0, 8)
    }));
    if (accepted.length !== files.length) flash("ระบบรองรับเฉพาะ PDF, JPG และ PNG");
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);

    const payload: SkillRecordInput = {
      fullName: form.fullName,
      userType: form.userType,
      major: form.major,
      hasCertification: form.hasCertification,
      certifications: form.hasCertification ? form.certifications : [],
      attachments: form.attachments
    };

    const response = await fetch(form.id ? `/api/records/${form.id}` : "/api/records", {
      method: form.id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    setIsSaving(false);
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      flash(body.message || "บันทึกข้อมูลไม่สำเร็จ");
      return;
    }

    const saved = body.record as SkillRecord;
    setRecords((current) => {
      const withoutSaved = current.filter((record) => record.id !== saved.id);
      return [saved, ...withoutSaved].sort(
        (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      );
    });
    resetForm();
    flash(form.id ? "บันทึกการแก้ไขเรียบร้อย" : "ส่งข้อมูลเรียบร้อย");
  }

  function startEdit(record: SkillRecord) {
    setForm({
      id: record.id,
      fullName: record.fullName,
      userType: record.userType,
      major: record.major,
      hasCertification: record.hasCertification,
      certifications: record.certifications.length
        ? record.certifications
        : [{ occupation: "", branch: "", level: "" }],
      attachments: record.attachments
    });
    setActiveTab("form");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function removeRecord(record: SkillRecord) {
    if (!isAdmin) return;
    const ok = window.confirm(`ต้องการลบข้อมูลของ "${record.fullName}" ใช่หรือไม่?`);
    if (!ok) return;
    const response = await fetch(`/api/records/${record.id}`, { method: "DELETE" });
    if (!response.ok) {
      flash("ลบข้อมูลไม่สำเร็จ");
      return;
    }
    setRecords((current) => current.filter((item) => item.id !== record.id));
    flash("ลบข้อมูลเรียบร้อย");
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  function exportCsv(source: SkillRecord[]) {
    const rows = source.map((record, index) => ({
      "ลำดับ": index + 1,
      "ชื่อ-นามสกุล": record.fullName,
      "ประเภทผู้ใช้": userTypeLabels[record.userType],
      "สาขาวิชา": record.major,
      "สถานะ": record.hasCertification ? "ผ่านการทดสอบ" : "ไม่เคยทดสอบ",
      "รายละเอียดการทดสอบ": record.certifications
        .map((cert, certIndex) =>
          `${certIndex + 1}. ${cert.occupation} ${cert.branch} ${cert.level}`.trim()
        )
        .join("\n"),
      "จำนวนไฟล์แนบ": record.attachments.length,
      "ผู้บันทึก": record.createdByName || "",
      "วันที่บันทึก": formatThaiDate(record.submittedAt),
      "วันที่แก้ไข": formatThaiDate(record.updatedAt)
    }));
    const headers = Object.keys(rows[0] || {
      "ลำดับ": "",
      "ชื่อ-นามสกุล": "",
      "ประเภทผู้ใช้": "",
      "สาขาวิชา": "",
      "สถานะ": "",
      "รายละเอียดการทดสอบ": "",
      "จำนวนไฟล์แนบ": "",
      "ผู้บันทึก": "",
      "วันที่บันทึก": "",
      "วันที่แก้ไข": ""
    });
    const csv = [
      headers.map(csvCell).join(","),
      ...rows.map((row) => headers.map((header) => csvCell(row[header as keyof typeof row])).join(","))
    ].join("\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `skill-records-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="apple-shell min-h-screen">
      <header className="apple-nav sticky top-0 z-30 border-b">
        <div className="container flex min-h-16 flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-3">
            <Image
              src="/logo-lic.jpg"
              alt=""
              width={52}
              height={52}
              priority
              className="rounded-2xl object-cover object-top shadow-[0_12px_30px_rgba(150,20,25,0.24)] ring-1 ring-white/70"
            />
            <div>
              <p className="text-xs font-medium text-[#8f0d18]">วิทยาลัยการอาชีพลอง Long Industrial and Community Education College</p>
              <h1 className="max-w-[720px] text-base font-semibold leading-snug text-[#1d1d1f] md:text-lg">
                ระบบบันทึกข้อมูลผู้ผ่านการทดสอบมาตรฐานฝีมือแรงงานแห่งชาติ
              </h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={isAdmin ? "default" : "secondary"} className="gap-1">
              {isAdmin ? <Shield className="h-3.5 w-3.5" /> : <UserRound className="h-3.5 w-3.5" />}
              {user.displayName} · {isAdmin ? "Admin" : "User"}
            </Badge>
            <Button variant="outline" size="sm" onClick={logout}>
              <LogOut className="h-4 w-4" />
              ออกจากระบบ
            </Button>
          </div>
        </div>
        <nav className="container flex gap-2 overflow-x-auto pb-3">
          <TabButton active={activeTab === "form"} onClick={() => setActiveTab("form")} icon={ClipboardList}>
            ฟอร์มบันทึก
          </TabButton>
          <TabButton active={activeTab === "dashboard"} onClick={() => setActiveTab("dashboard")} icon={BarChart3}>
            แดชบอร์ด
          </TabButton>
          <TabButton active={activeTab === "report"} onClick={() => setActiveTab("report")} icon={FileText}>
            รายงานราชการ
          </TabButton>
        </nav>
      </header>

      <div className="container py-6 md:py-8">
        {message ? (
          <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#1d1d1f] px-5 py-3 text-sm font-medium text-white shadow-[0_18px_50px_rgba(0,0,0,0.22)]">
            {message}
          </div>
        ) : null}

        {activeTab === "form" ? (
          <section className="mx-auto max-w-3xl">
            <Card className="apple-panel overflow-hidden">
              <div className="brand-glass h-2" />
              <CardHeader className="border-b border-black/[0.06] bg-white/70">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <CardTitle className="text-2xl">ฟอร์มบันทึกข้อมูลผู้ผ่านการทดสอบ</CardTitle>
                    <CardDescription>
                      {form.id ? "โหมดแก้ไขข้อมูลที่บันทึกไว้" : "เพิ่มข้อมูลผู้ผ่านหรือยังไม่เคยทดสอบ"}
                    </CardDescription>
                  </div>
                  {form.id ? (
                    <Button type="button" variant="outline" size="sm" onClick={resetForm}>
                      <X className="h-4 w-4" />
                      ยกเลิกแก้ไข
                    </Button>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <form className="space-y-6" onSubmit={submitForm}>
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field className="md:col-span-2" label="ชื่อ-นามสกุล" htmlFor="fullName">
                      <Input
                        id="fullName"
                        value={form.fullName}
                        onChange={(event) => updateForm("fullName", event.target.value)}
                        placeholder="กรอกชื่อ-นามสกุล"
                        required
                      />
                    </Field>
                    <Field label="ประเภทผู้ใช้" htmlFor="userType">
                      <Select
                        id="userType"
                        value={form.userType}
                        onChange={(event) => updateForm("userType", event.target.value as UserType)}
                      >
                        {userTypeOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="สาขาวิชา" htmlFor="major">
                      <Input
                        id="major"
                        value={form.major}
                        onChange={(event) => updateForm("major", event.target.value)}
                        placeholder="เช่น ช่างยนต์ / ไฟฟ้ากำลัง"
                        required
                      />
                    </Field>
                  </div>

                  <div className="space-y-3">
                    <Label>สถานะการทดสอบ</Label>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <StatusChoice
                        checked={form.hasCertification}
                        title="ผ่านการทดสอบ"
                        description="มีข้อมูลมาตรฐานฝีมือแรงงาน"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            hasCertification: true,
                            certifications: current.certifications.length
                              ? current.certifications
                              : [{ occupation: "", branch: "", level: "" }]
                          }))
                        }
                      />
                      <StatusChoice
                        checked={!form.hasCertification}
                        title="ไม่เคยทดสอบ"
                        description="บันทึกข้อมูลเพื่อวางแผนทดสอบ"
                        onClick={() => setForm((current) => ({ ...current, hasCertification: false }))}
                      />
                    </div>
                  </div>

                  {form.hasCertification ? (
                    <div className="apple-muted-panel space-y-3 rounded-lg p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <h2 className="font-semibold text-[#1d1d1f]">รายละเอียดการทดสอบ</h2>
                          <p className="text-sm text-muted-foreground">เพิ่มได้หลายรายการตามประกาศนียบัตร</p>
                        </div>
                        <Button type="button" variant="secondary" size="sm" onClick={addCertification}>
                          <Plus className="h-4 w-4" />
                          เพิ่ม
                        </Button>
                      </div>
                      {form.certifications.map((cert, index) => (
                        <div key={index} className="grid gap-3 rounded-md border border-black/[0.06] bg-white/85 p-3 shadow-[0_1px_1px_rgba(0,0,0,0.03)] md:grid-cols-[1fr_1fr_0.8fr_auto]">
                          <Input
                            value={cert.occupation}
                            onChange={(event) => setCertification(index, "occupation", event.target.value)}
                            placeholder="สาขาอาชีพ"
                          />
                          <Input
                            value={cert.branch}
                            onChange={(event) => setCertification(index, "branch", event.target.value)}
                            placeholder="สาขา"
                          />
                          <Input
                            value={cert.level}
                            onChange={(event) => setCertification(index, "level", event.target.value)}
                            placeholder="ระดับ"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeCertification(index)}
                            aria-label="ลบรายการทดสอบ"
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <div className="space-y-3">
                    <Label>ไฟล์แนบประกาศนียบัตร</Label>
                    <button
                      type="button"
                      className="flex w-full flex-col items-center justify-center rounded-lg border border-dashed border-[#f59e0b]/60 bg-gradient-to-br from-white/65 via-[#fff7ed]/70 to-[#eff6ff]/80 px-4 py-8 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.82)] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8102e] focus-visible:ring-offset-2"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <UploadCloud className="mb-2 h-9 w-9 text-[#c8102e]" aria-hidden="true" />
                      <span className="font-semibold">เลือกไฟล์ PDF, JPG หรือ PNG</span>
                      <span className="mt-1 text-xs text-muted-foreground">สูงสุด 8 ไฟล์ต่อรายการ</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      multiple
                      className="hidden"
                      onChange={handleFiles}
                    />
                    {form.attachments.length ? (
                      <div className="space-y-2">
                        {form.attachments.map((attachment, index) => (
                          <div key={`${attachment.name}-${index}`} className="flex items-center gap-3 rounded-md border border-black/[0.06] bg-white/85 px-3 py-2">
                            <FileText className="h-4 w-4 text-primary" />
                            <span className="min-w-0 flex-1 truncate text-sm">{attachment.name}</span>
                            <Button type="button" variant="ghost" size="sm" onClick={() => setPreview(attachment)}>
                              <Eye className="h-4 w-4" />
                              ดู
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setForm((current) => ({
                                  ...current,
                                  attachments: current.attachments.filter((_, itemIndex) => itemIndex !== index)
                                }))
                              }
                              aria-label="ลบไฟล์แนบ"
                            >
                              <X className="h-4 w-4 text-red-600" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Button className="flex-1" size="lg" type="submit" disabled={isSaving}>
                      <Save className="h-4 w-4" />
                      {isSaving ? "กำลังบันทึก..." : form.id ? "บันทึกการแก้ไข" : "ส่งข้อมูล"}
                    </Button>
                    <Button type="button" variant="outline" size="lg" onClick={resetForm}>
                      ล้างฟอร์ม
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </section>
        ) : null}

        {activeTab === "dashboard" ? (
          <section className="space-y-5">
            <StatsGrid stats={stats} />
            <div className="grid gap-5 lg:grid-cols-2">
              <StatusChart stats={stats} />
              <MajorChart majors={stats.majorCounts} total={stats.total} />
            </div>
            <RecordsTable
              title={isAdmin ? "บันทึกทั้งหมด" : "บันทึกของฉัน"}
              records={filteredRecords}
              totalRecords={records.length}
              isAdmin={isAdmin}
              search={search}
              setSearch={setSearch}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              userTypeFilter={userTypeFilter}
              setUserTypeFilter={setUserTypeFilter}
              onEdit={startEdit}
              onDelete={removeRecord}
              onPreview={setPreview}
              onExport={() => exportCsv(filteredRecords)}
            />
          </section>
        ) : null}

        {activeTab === "report" ? (
          <section className="space-y-5">
            <Card className="apple-panel overflow-hidden border-l-4 border-l-[#c8102e]">
              <div className="brand-glass h-2" />
              <CardHeader>
                <CardTitle>รายงานสรุปผลรูปแบบราชการไทย</CardTitle>
                <CardDescription>
                  สำหรับพิมพ์หรือบันทึกเป็น PDF ผ่านหน้าต่าง Print ของเบราว์เซอร์
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-3">
                <Button onClick={() => window.open("/report/print?autoprint=1", "_blank")}>
                  <Printer className="h-4 w-4" />
                  พิมพ์ / Export PDF
                </Button>
                <Button variant="outline" onClick={() => exportCsv(records)}>
                  <FileSpreadsheet className="h-4 w-4" />
                  Export CSV
                </Button>
              </CardContent>
            </Card>
            <StatsGrid stats={stats} />
            <OfficialReportPreview records={records} stats={stats} />
          </section>
        ) : null}
      </div>

      {preview ? <AttachmentModal attachment={preview} onClose={() => setPreview(null)} /> : null}
    </main>
  );
}

function Field({
  label,
  htmlFor,
  className,
  children
}: {
  label: string;
  htmlFor: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

function csvCell(value: unknown) {
  const text = String(value ?? "").replace(/\r?\n/g, " ");
  return `"${text.replace(/"/g, '""')}"`;
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  children
}: {
  active: boolean;
  onClick: () => void;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <button
      className={cn(
        "inline-flex h-9 items-center justify-center gap-2 rounded-full border px-4 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071e3] focus-visible:ring-offset-2",
        active
          ? "border-black/5 bg-[#1d1d1f] text-white shadow-[0_8px_22px_rgba(0,0,0,0.16)]"
          : "border-transparent bg-black/[0.045] text-[#424245] hover:bg-black/[0.075]"
      )}
      onClick={onClick}
      type="button"
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {children}
    </button>
  );
}

function StatusChoice({
  checked,
  title,
  description,
  onClick
}: {
  checked: boolean;
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-lg border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8102e] focus-visible:ring-offset-2",
        checked
          ? "border-[#c8102e]/70 bg-gradient-to-br from-white/80 via-[#fff7ed]/85 to-[#fee2e2]/80 shadow-[0_14px_34px_rgba(200,16,46,0.14)] ring-1 ring-[#c8102e]/70"
          : "border-white/70 bg-white/60 hover:bg-white/90"
      )}
    >
      <div className="mb-1 flex items-center gap-2 font-semibold">
        <CheckCircle2 className={cn("h-5 w-5", checked ? "text-[#c8102e]" : "text-muted-foreground")} />
        {title}
      </div>
      <p className="text-sm text-muted-foreground">{description}</p>
    </button>
  );
}

function buildStats(records: SkillRecord[]) {
  const passed = records.filter((record) => record.hasCertification).length;
  const never = records.length - passed;
  const majorCounts = records.reduce<Record<string, number>>((acc, record) => {
    acc[record.major || "ไม่ระบุ"] = (acc[record.major || "ไม่ระบุ"] || 0) + 1;
    return acc;
  }, {});
  return {
    total: records.length,
    passed,
    never,
    majorCounts,
    majorTotal: Object.keys(majorCounts).length
  };
}

function StatsGrid({ stats }: { stats: ReturnType<typeof buildStats> }) {
  const cards = [
    { label: "จำนวนรวม", value: stats.total, tone: "text-[#8f0d18]", glass: "from-rose-500/20 via-white/60 to-amber-300/20" },
    { label: "ผ่านการทดสอบ", value: stats.passed, tone: "text-emerald-600", glass: "from-emerald-400/20 via-white/60 to-cyan-300/20" },
    { label: "ไม่เคยทดสอบ", value: stats.never, tone: "text-[#0071e3]", glass: "from-blue-400/20 via-white/60 to-indigo-300/20" },
    { label: "จำนวนสาขาวิชา", value: stats.majorTotal, tone: "text-[#bf5b00]", glass: "from-amber-400/25 via-white/60 to-red-300/20" }
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.label} className={cn("overflow-hidden bg-gradient-to-br", card.glass)}>
          <CardContent className="p-5">
            <p className={cn("text-4xl font-semibold tracking-normal", card.tone)}>{card.value}</p>
            <p className="mt-1 text-sm text-muted-foreground">{card.label}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function StatusChart({ stats }: { stats: ReturnType<typeof buildStats> }) {
  const max = Math.max(stats.passed, stats.never, 1);
  return (
    <Card>
      <CardHeader>
        <CardTitle>สถานะการทดสอบ</CardTitle>
        <CardDescription>เทียบจำนวนผ่านการทดสอบและยังไม่เคยทดสอบ</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid h-56 grid-cols-2 items-end gap-6">
          {[
            { label: "ผ่าน", value: stats.passed, className: "bg-gradient-to-t from-emerald-600 to-emerald-300" },
            { label: "ไม่เคย", value: stats.never, className: "bg-gradient-to-t from-[#0071e3] to-[#7cc4ff]" }
          ].map((item) => (
            <div key={item.label} className="flex h-full flex-col justify-end gap-2">
              <div
                className={cn("mx-auto w-full max-w-36 rounded-t-lg shadow-[0_16px_30px_rgba(0,0,0,0.08)]", item.className)}
                style={{ height: `${Math.max(10, (item.value / max) * 100)}%` }}
              />
              <p className="text-center text-sm font-semibold">{item.label}</p>
              <p className="text-center text-xs text-muted-foreground">{item.value} รายการ</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function MajorChart({ majors, total }: { majors: Record<string, number>; total: number }) {
  const rows = Object.entries(majors)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  return (
    <Card>
      <CardHeader>
        <CardTitle>สาขาวิชาชั้นนำ</CardTitle>
        <CardDescription>แสดงสาขาที่มีการบันทึกมากที่สุด</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {rows.length ? (
          rows.map(([major, count]) => (
            <div key={major} className="space-y-1.5">
              <div className="flex justify-between gap-3 text-sm">
                <span className="font-medium">{major}</span>
                <span className="text-muted-foreground">{count}</span>
              </div>
              <div className="h-2 rounded-full bg-white/70 shadow-inner">
                <div
                  className="h-2 rounded-full bg-gradient-to-r from-[#c8102e] via-[#f59e0b] to-[#0071e3]"
                  style={{ width: `${total ? (count / total) * 100 : 0}%` }}
                />
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">ยังไม่มีข้อมูลสาขาวิชา</p>
        )}
      </CardContent>
    </Card>
  );
}

function RecordsTable({
  title,
  records,
  totalRecords,
  isAdmin,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  userTypeFilter,
  setUserTypeFilter,
  onEdit,
  onDelete,
  onPreview,
  onExport
}: {
  title: string;
  records: SkillRecord[];
  totalRecords: number;
  isAdmin: boolean;
  search: string;
  setSearch: (value: string) => void;
  statusFilter: "all" | "passed" | "never";
  setStatusFilter: (value: "all" | "passed" | "never") => void;
  userTypeFilter: "all" | UserType;
  setUserTypeFilter: (value: "all" | UserType) => void;
  onEdit: (record: SkillRecord) => void;
  onDelete: (record: SkillRecord) => void;
  onPreview: (attachment: Attachment) => void;
  onExport: () => void;
}) {
  return (
    <Card>
      <CardHeader className="gap-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>
              แสดง {records.length} จาก {totalRecords} รายการ
            </CardDescription>
          </div>
          <Button variant="outline" onClick={onExport}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
        <div className="grid gap-3 md:grid-cols-[1fr_180px_180px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="ค้นหาชื่อ / สาขา / ประเภท"
            />
          </div>
          <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "all" | "passed" | "never")}>
            <option value="all">สถานะทั้งหมด</option>
            <option value="passed">ผ่านการทดสอบ</option>
            <option value="never">ไม่เคยทดสอบ</option>
          </Select>
          <Select value={userTypeFilter} onChange={(event) => setUserTypeFilter(event.target.value as "all" | UserType)}>
            <option value="all">ประเภททั้งหมด</option>
            {userTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-sm">
            <thead>
              <tr className="border-b border-black/[0.06] bg-[#f5f5f7] text-left text-[#6e6e73]">
                <th className="px-3 py-3 font-semibold">ลำดับ</th>
                <th className="px-3 py-3 font-semibold">ชื่อ-นามสกุล</th>
                <th className="px-3 py-3 font-semibold">ประเภท</th>
                <th className="px-3 py-3 font-semibold">สาขาวิชา</th>
                <th className="px-3 py-3 text-center font-semibold">สถานะ</th>
                <th className="px-3 py-3 font-semibold">ไฟล์แนบ</th>
                {isAdmin ? <th className="px-3 py-3 font-semibold">ผู้บันทึก</th> : null}
                <th className="px-3 py-3 font-semibold">วันที่</th>
                <th className="px-3 py-3 text-center font-semibold">จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {records.length ? (
                records.map((record, index) => (
                  <tr key={record.id} className="border-b border-black/[0.06] align-top hover:bg-white/72">
                    <td className="px-3 py-3 text-muted-foreground">{index + 1}</td>
                    <td className="px-3 py-3 font-semibold">{record.fullName}</td>
                    <td className="px-3 py-3">{userTypeLabels[record.userType]}</td>
                    <td className="px-3 py-3">{record.major}</td>
                    <td className="px-3 py-3 text-center">
                      <Badge variant={record.hasCertification ? "success" : "info"}>
                        {record.hasCertification ? "ผ่าน" : "ไม่เคย"}
                      </Badge>
                    </td>
                    <td className="px-3 py-3">
                      {record.attachments.length ? (
                        <div className="flex flex-col gap-1">
                          {record.attachments.map((attachment, attachmentIndex) => (
                            <button
                              key={`${attachment.name}-${attachmentIndex}`}
                              type="button"
                              className="inline-flex max-w-52 items-center gap-1 truncate text-left text-xs font-medium text-[#0071e3] underline-offset-4 hover:underline"
                              onClick={() => onPreview(attachment)}
                            >
                              <Eye className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{attachment.name}</span>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">ไม่มีไฟล์</span>
                      )}
                    </td>
                    {isAdmin ? <td className="px-3 py-3">{record.createdByName || "-"}</td> : null}
                    <td className="px-3 py-3 text-muted-foreground">{formatThaiDate(record.submittedAt)}</td>
                    <td className="px-3 py-3">
                      <div className="flex justify-center gap-2">
                        <Button variant="outline" size="sm" onClick={() => onEdit(record)}>
                          แก้ไข
                        </Button>
                        {isAdmin ? (
                          <Button variant="destructive" size="sm" onClick={() => onDelete(record)}>
                            ลบ
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={isAdmin ? 9 : 8} className="px-3 py-10 text-center text-muted-foreground">
                    ไม่มีข้อมูลในระบบ
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function OfficialReportPreview({
  records,
  stats
}: {
  records: SkillRecord[];
  stats: ReturnType<typeof buildStats>;
}) {
  return (
    <Card className="thai-official-paper gov-print-font">
      <CardContent className="p-6 md:p-8">
        <div className="mb-6 grid grid-cols-[76px_1fr] gap-4 border-b-4 border-primary pb-4">
          <Image src="/logo-lic.jpg" alt="" width={76} height={76} className="rounded-2xl object-cover object-top" />
          <div>
            <p className="text-sm font-semibold text-amber-700">เอกสารราชการภายใน</p>
            <h2 className="text-2xl font-bold text-slate-950">รายงานสรุปผลการทดสอบมาตรฐานฝีมือแรงงานแห่งชาติ</h2>
            <p className="text-sm text-muted-foreground">วิทยาลัยการอาชีพลอง Long Industrial and Community Education College · วันที่ออกรายงาน {formatThaiDate(new Date())}</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-4">
          <ReportStat label="จำนวนทั้งหมด" value={stats.total} />
          <ReportStat label="ผ่านการทดสอบ" value={stats.passed} />
          <ReportStat label="ไม่เคยทดสอบ" value={stats.never} />
          <ReportStat label="สาขาวิชา" value={stats.majorTotal} />
        </div>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-sm">
            <thead>
              <tr className="bg-primary text-white">
                <th className="border px-2 py-2">ลำดับ</th>
                <th className="border px-2 py-2 text-left">ชื่อ-นามสกุล</th>
                <th className="border px-2 py-2 text-left">ประเภท</th>
                <th className="border px-2 py-2 text-left">สาขาวิชา</th>
                <th className="border px-2 py-2">สถานะ</th>
                <th className="border px-2 py-2">วันที่บันทึก</th>
              </tr>
            </thead>
            <tbody>
              {records.slice(0, 10).map((record, index) => (
                <tr key={record.id} className="odd:bg-white even:bg-slate-50">
                  <td className="border px-2 py-2 text-center">{index + 1}</td>
                  <td className="border px-2 py-2">{record.fullName}</td>
                  <td className="border px-2 py-2">{userTypeLabels[record.userType]}</td>
                  <td className="border px-2 py-2">{record.major}</td>
                  <td className="border px-2 py-2 text-center">{record.hasCertification ? "ผ่าน" : "ไม่เคย"}</td>
                  <td className="border px-2 py-2 text-center">{formatThaiDate(record.submittedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {records.length > 10 ? (
            <p className="mt-3 text-sm text-muted-foreground">ตัวอย่างแสดง 10 รายการแรก เปิดหน้าพิมพ์เพื่อดูรายงานฉบับเต็ม</p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function ReportStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-amber-200 bg-amber-50 p-3">
      <p className="text-2xl font-bold text-amber-900">{value}</p>
      <p className="text-xs text-amber-800">{label}</p>
    </div>
  );
}

function AttachmentModal({ attachment, onClose }: { attachment: Attachment; onClose: () => void }) {
  const isImage = attachment.type.includes("image") || attachment.dataUrl.startsWith("data:image");
  const isPdf = attachment.type.includes("pdf") || attachment.dataUrl.startsWith("data:application/pdf");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <div className="min-w-0">
            <h2 className="truncate font-semibold">{attachment.name}</h2>
            <p className="text-xs text-muted-foreground">{attachment.type}</p>
          </div>
          <div className="flex gap-2">
            <a
              href={attachment.dataUrl}
              download={attachment.name}
              className="inline-flex h-10 items-center justify-center rounded-md border px-3 text-sm font-semibold hover:bg-muted"
            >
              <Download className="mr-2 h-4 w-4" />
              ดาวน์โหลด
            </a>
            <Button variant="outline" size="icon" onClick={onClose} aria-label="ปิด">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="min-h-[60vh] flex-1 overflow-auto bg-slate-100 p-4">
          {isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={attachment.dataUrl} alt={attachment.name} className="mx-auto max-h-[72vh] max-w-full rounded-md bg-white shadow" />
          ) : isPdf ? (
            <iframe src={attachment.dataUrl} className="h-[72vh] w-full rounded-md bg-white" title={attachment.name} />
          ) : (
            <p className="py-10 text-center text-muted-foreground">ไม่สามารถแสดงตัวอย่างไฟล์นี้ได้</p>
          )}
        </div>
      </div>
    </div>
  );
}
