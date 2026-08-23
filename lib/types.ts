export type DocStatus = "draft" | "sent" | "viewed" | "signed";
export type FieldType = "signature" | "name" | "date" | "agency_sig";

export interface DocumentRow {
  id: string;
  agency_id: string;
  guest_session_id: string | null;
  title: string;
  storage_path: string;
  signed_storage_path: string | null;
  num_pages: number;
  file_size_bytes: number;
  status: DocStatus;
  sign_token: string | null;
  signer_name: string | null;
  signed_at: string | null;
  viewed_at: string | null;
  signer_ip: string | null;
  signer_user_agent: string | null;
  notify_emails: string | null;
  created_at: string;
}

export interface AgencyRow {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  resend_key_enc: string | null;
  resend_from: string | null;
  always_cc: string | null;
  signature_png: string | null;
  created_at: string;
}

/** Coordinates are normalized 0..1 relative to each page's size. */
export interface FieldRow {
  id: string;
  document_id: string;
  page: number;
  type: FieldType;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Shape posted from the admin field-placement UI. */
export interface FieldInput {
  page: number;
  type: FieldType;
  x: number;
  y: number;
  width: number;
  height: number;
}
