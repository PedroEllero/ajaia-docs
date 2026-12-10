import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SettingsClient } from "@/components/SettingsClient";
import { getSessionUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Account settings · Ajaia Docs" };

export default async function SettingsPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  return <SettingsClient initialName={user.name} initialEmail={user.email} />;
}
