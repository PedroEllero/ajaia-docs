import { notFound, redirect } from "next/navigation";
import { DocumentShell } from "@/components/DocumentShell";
import { getSessionUser } from "@/lib/auth";
import { canRead, getDocumentAccess } from "@/lib/permissions";

type Props = { params: Promise<{ id: string }> };

export default async function DocumentPage({ params }: Props) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const { level, document } = await getDocumentAccess(id, user.id);
  if (!document || !canRead(level)) {
    notFound();
  }

  return (
    <DocumentShell
      documentId={document.id}
      title={document.title}
      content={document.content}
      access={level}
      ownerName={document.owner.name}
    />
  );
}
