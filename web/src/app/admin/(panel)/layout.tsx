import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { pollData } from "@/lib/admin-data";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Адмінка", template: "%s · Адмінка TABUN" }, robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <AdminShell initial={pollData()}>{children}</AdminShell>;
}
