import { redirect } from "next/navigation";
import { DashboardList } from "@/components/DashboardList";
import { getSessionUser } from "@/lib/auth";
import { DEFAULT_LIST_LIMIT, listDocumentsForUser, parseListQuery } from "@/lib/list-documents";

type PageProps = {
  searchParams: Promise<{ q?: string | string[] }>;
};

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export default async function DashboardPage({ searchParams }: PageProps) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;
  const q = parseListQuery(firstParam(params.q));
  const list = await listDocumentsForUser(user.id, { q, limit: DEFAULT_LIST_LIMIT });

  return (
    <DashboardList
      userName={user.name}
      userEmail={user.email}
      initialQ={q}
      initialOwned={list.owned}
      initialShared={list.shared}
      initialNextCursorOwned={list.nextCursorOwned}
      initialNextCursorShared={list.nextCursorShared}
    />
  );
}
