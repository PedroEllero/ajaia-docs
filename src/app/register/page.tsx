import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { RegisterForm } from "./RegisterForm";

export const metadata = { title: "Create account · Ajaia Docs" };

/**
 * Mirrors the login redirect (middleware) without touching middleware.ts:
 * an already signed-in user is sent to the dashboard.
 */
export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");
  return <RegisterForm />;
}
