-- Studio Happens — Sign : database schema (SQLite)
--
-- This is a reference copy of the schema that lib/db.ts creates automatically
-- on boot (CREATE TABLE IF NOT EXISTS) — you don't need to run this by hand.
-- One shared database file holds every agency's data, isolated by agency_id.

create table if not exists agencies (
  id             text primary key,
  email          text not null unique,
  password_hash  text not null,
  name           text not null,
  resend_key_enc text,
  resend_from    text,
  always_cc      text,
  signature_png  text,
  created_at     text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

create table if not exists documents (
  id                  text primary key,
  -- Real agency id, or the fixed GUEST_AGENCY_ID for no-signup guest docs.
  agency_id           text not null,
  -- Set only for guest documents (ties a doc to its anonymous cookie session).
  guest_session_id    text,
  title               text not null,
  storage_path        text not null,
  signed_storage_path text,
  num_pages           integer not null default 1,
  file_size_bytes     integer not null default 0,
  status              text not null default 'draft'
                        check (status in ('draft','sent','viewed','signed')),
  sign_token          text unique,
  signer_name         text,
  signed_at           text,
  viewed_at           text,
  signer_ip           text,
  signer_user_agent   text,
  notify_emails       text,
  created_at          text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

create table if not exists signature_fields (
  id          text primary key,
  document_id text not null references documents(id) on delete cascade,
  page        integer not null default 0,
  type        text not null
                check (type in ('signature','name','date','agency_sig')),
  -- normalized 0..1 relative to the page size (top-left origin)
  x           real not null,
  y           real not null,
  width       real not null,
  height      real not null,
  created_at  text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

create table if not exists email_otps (
  id         text primary key,
  email      text not null,
  code       text not null,
  purpose    text not null check (purpose in ('signup','password_change','password_reset')),
  expires_at text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

create index if not exists agencies_email_idx on agencies (email);
create index if not exists documents_agency_id_idx on documents (agency_id);
create index if not exists documents_sign_token_idx on documents (sign_token);
create index if not exists documents_guest_session_idx on documents (guest_session_id);
create index if not exists signature_fields_document_id_idx on signature_fields (document_id);
create index if not exists email_otps_email_purpose_idx on email_otps (email, purpose);
