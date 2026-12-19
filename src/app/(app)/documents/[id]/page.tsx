import { notFound } from "next/navigation";
import { getDocument, getCurrentProfile } from "@/lib/actions/documents";
import { DocumentEditor } from "@/components/editor/document-editor";

export const dynamic = "force-dynamic";

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [doc, profile] = await Promise.all([getDocument(id), getCurrentProfile()]);

  if (!doc) {
    notFound();
  }

  return <DocumentEditor document={doc} profile={profile} />;
}
