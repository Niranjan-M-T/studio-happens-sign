import { notFound, redirect } from "next/navigation";
import { getSessionAgency } from "@/lib/agency";
import { getDocumentForAgency, listFields } from "@/lib/db";
import DocumentEditor from "@/components/DocumentEditor";

export const dynamic = "force-dynamic";

export default async function DocumentEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const agency = await getSessionAgency();
  if (!agency) redirect("/admin/login");

  const { id } = await params;

  const document = getDocumentForAgency(id, agency.id);
  if (!document) notFound();

  const fields = listFields(id);

  return (
    <DocumentEditor
      docId={document.id}
      agencyId={agency.id}
      initialFields={fields}
      initialToken={document.sign_token}
      initialStatus={document.status}
      initialNotifyEmails={document.notify_emails ?? ""}
      hasAgencySignature={!!agency.signature_png}
    />
  );
}
