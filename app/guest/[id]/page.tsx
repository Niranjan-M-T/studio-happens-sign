import { notFound } from "next/navigation";
import { GUEST_AGENCY_ID } from "@/lib/agency";
import { getGuestSession } from "@/lib/guest-session";
import { getDocumentForGuest, listFields } from "@/lib/db";
import DocumentEditor from "@/components/DocumentEditor";

export const dynamic = "force-dynamic";

export default async function GuestEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const sessionId = await getGuestSession();
  if (!sessionId) notFound();

  const { id } = await params;
  const document = getDocumentForGuest(id, sessionId, GUEST_AGENCY_ID);
  if (!document) notFound();

  const fields = listFields(id);

  return (
    <DocumentEditor
      docId={document.id}
      agencyId={GUEST_AGENCY_ID}
      initialFields={fields}
      initialToken={document.sign_token}
      initialStatus={document.status}
      initialNotifyEmails={document.notify_emails ?? ""}
      hasAgencySignature={false}
      apiBase="/api/guest/documents"
    />
  );
}
