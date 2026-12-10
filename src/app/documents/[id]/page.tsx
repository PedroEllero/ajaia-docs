import { DocumentLoader } from "@/components/DocumentLoader";

type Props = { params: Promise<{ id: string }> };

/**
 * Auth is enforced by middleware for /documents/*.
 * Document body is loaded client-side via /api/documents/[id] so create/save
 * and open hit the same Vercel serverless /tmp SQLite surface (SSR pages get
 * a separate copy and used to 404 immediately after POST).
 */
export default async function DocumentPage({ params }: Props) {
  const { id } = await params;
  return <DocumentLoader documentId={id} />;
}
