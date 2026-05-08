import { redirect } from "next/navigation";
import { RecordsApp } from "@/components/records-app";
import { getSessionUser } from "@/lib/auth";
import { listRecords } from "@/lib/records";

export default async function HomePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const records = await listRecords(user);
  return <RecordsApp user={user} initialRecords={records} />;
}
