import "server-only";
import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { AgencyRow, DocumentRow, FieldRow, FieldInput } from "./types";

/**
 * The single SQLite database for the whole platform. Every agency's rows are
 * isolated by `agency_id` in one shared file — no more per-agency Supabase
 * connections, no BYO/hosted split.
 */
const DB_PATH = process.env.DATABASE_PATH || "./data/studio-happens-sign.db";

let conn: Database.Database | null = null;

/**
 * Opens the database on first use rather than at import time. `next build`
 * imports every route module across several worker processes to collect page
 * data; opening the file (and running the DDL below) from all of them at once
 * segfaults the build, and a build has no business touching the database
 * anyway.
 */
function db(): Database.Database {
  if (conn) return conn;

  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const opened = new Database(DB_PATH);
  opened.pragma("journal_mode = WAL");
  opened.pragma("foreign_keys = ON");

  opened.exec(`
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
    agency_id           text not null,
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
`);

  conn = opened;
  return conn;
}

// ── agencies ─────────────────────────────────────────────────────────────

export function getAgencyById(id: string): AgencyRow | null {
  const row = db().prepare("select * from agencies where id = ?").get(id);
  return (row as AgencyRow) ?? null;
}

export function getAgencyByEmail(email: string): AgencyRow | null {
  const row = db()
    .prepare("select * from agencies where lower(email) = lower(?)")
    .get(email);
  return (row as AgencyRow) ?? null;
}

export function insertAgency(row: {
  id: string;
  email: string;
  password_hash: string;
  name: string;
}): void {
  db().prepare(
    `insert into agencies (id, email, password_hash, name)
     values (@id, @email, @password_hash, @name)`,
  ).run(row);
}

type AgencyPatch = Partial<Omit<AgencyRow, "id" | "created_at">>;

export function updateAgency(id: string, patch: AgencyPatch): void {
  const keys = Object.keys(patch) as (keyof AgencyPatch)[];
  if (keys.length === 0) return;
  const set = keys.map((k) => `${k} = @${k}`).join(", ");
  db().prepare(`update agencies set ${set} where id = @id`).run({ ...patch, id });
}

export function deleteAgency(id: string): void {
  db().prepare("delete from agencies where id = ?").run(id);
}

export function countAgencies(excludeEmail?: string): number {
  const row = excludeEmail
    ? db()
        .prepare("select count(*) as n from agencies where email != ?")
        .get(excludeEmail)
    : db().prepare("select count(*) as n from agencies").get();
  return (row as { n: number }).n;
}

export function listAgenciesCreatedSince(sinceISO: string, excludeEmail: string): AgencyRow[] {
  return db()
    .prepare("select * from agencies where email != ? and created_at >= ? order by created_at desc")
    .all(excludeEmail, sinceISO) as AgencyRow[];
}

export function listRecentAgencies(excludeEmail: string, limit: number): AgencyRow[] {
  return db()
    .prepare("select * from agencies where email != ? order by created_at desc limit ?")
    .all(excludeEmail, limit) as AgencyRow[];
}

// ── documents ────────────────────────────────────────────────────────────

export function listDocumentsForAgency(agencyId: string): DocumentRow[] {
  return db()
    .prepare("select * from documents where agency_id = ? order by created_at desc")
    .all(agencyId) as DocumentRow[];
}

export function getDocument(id: string): DocumentRow | null {
  const row = db().prepare("select * from documents where id = ?").get(id);
  return (row as DocumentRow) ?? null;
}

export function getDocumentForAgency(id: string, agencyId: string): DocumentRow | null {
  const row = db()
    .prepare("select * from documents where id = ? and agency_id = ?")
    .get(id, agencyId);
  return (row as DocumentRow) ?? null;
}

export function getDocumentForGuest(id: string, guestSessionId: string, guestAgencyId: string): DocumentRow | null {
  const row = db()
    .prepare(
      "select * from documents where id = ? and agency_id = ? and guest_session_id = ?",
    )
    .get(id, guestAgencyId, guestSessionId);
  return (row as DocumentRow) ?? null;
}

export function getDocumentByToken(token: string): DocumentRow | null {
  const row = db().prepare("select * from documents where sign_token = ?").get(token);
  return (row as DocumentRow) ?? null;
}

export function insertDocument(row: {
  id: string;
  agency_id: string;
  guest_session_id?: string | null;
  title: string;
  storage_path: string;
  num_pages: number;
  file_size_bytes?: number;
  status: string;
}): void {
  db().prepare(
    `insert into documents
       (id, agency_id, guest_session_id, title, storage_path, num_pages, file_size_bytes, status)
     values
       (@id, @agency_id, @guest_session_id, @title, @storage_path, @num_pages, @file_size_bytes, @status)`,
  ).run({
    guest_session_id: null,
    file_size_bytes: 0,
    ...row,
  });
}

type DocumentPatch = Partial<Omit<DocumentRow, "id" | "agency_id" | "created_at">>;

export function updateDocument(id: string, patch: DocumentPatch): void {
  const keys = Object.keys(patch) as (keyof DocumentPatch)[];
  if (keys.length === 0) return;
  const set = keys.map((k) => `${k} = @${k}`).join(", ");
  db().prepare(`update documents set ${set} where id = @id`).run({ ...patch, id });
}

export function deleteDocument(id: string): void {
  db().prepare("delete from documents where id = ?").run(id);
}

/** Sum of file_size_bytes for an agency's documents, optionally excluding one doc. */
export function sumFileSizeForAgency(agencyId: string, excludeId?: string): number {
  const row = excludeId
    ? db()
        .prepare(
          "select coalesce(sum(file_size_bytes),0) as total from documents where agency_id = ? and id != ?",
        )
        .get(agencyId, excludeId)
    : db()
        .prepare("select coalesce(sum(file_size_bytes),0) as total from documents where agency_id = ?")
        .get(agencyId);
  return (row as { total: number }).total;
}

/** Selects and deletes documents older than the cutoff (optionally excluding one agency); returns what was removed. */
export function deleteDocumentsOlderThan(cutoffISO: string, excludeAgencyId?: string): DocumentRow[] {
  const old = excludeAgencyId
    ? (db()
        .prepare("select * from documents where created_at < ? and agency_id != ?")
        .all(cutoffISO, excludeAgencyId) as DocumentRow[])
    : (db().prepare("select * from documents where created_at < ?").all(cutoffISO) as DocumentRow[]);
  if (old.length > 0) {
    const placeholders = old.map(() => "?").join(",");
    db().prepare(`delete from documents where id in (${placeholders})`).run(
      ...old.map((d) => d.id),
    );
  }
  return old;
}

/** Per-agency doc count + storage totals, for the super-admin dashboard. */
export function storageStatsByAgency(excludeAgencyId: string): { agency_id: string; doc_count: number; used_bytes: number }[] {
  return db()
    .prepare(
      `select agency_id, count(*) as doc_count, coalesce(sum(file_size_bytes),0) as used_bytes
       from documents where agency_id != ? group by agency_id`,
    )
    .all(excludeAgencyId) as { agency_id: string; doc_count: number; used_bytes: number }[];
}

// ── signature_fields ────────────────────────────────────────────────────

export function listFields(documentId: string): FieldRow[] {
  return db()
    .prepare("select * from signature_fields where document_id = ?")
    .all(documentId) as FieldRow[];
}

export function deleteFields(documentId: string): void {
  db().prepare("delete from signature_fields where document_id = ?").run(documentId);
}

export function replaceFields(documentId: string, fields: FieldInput[]): void {
  const insert = db().prepare(
    `insert into signature_fields (id, document_id, page, type, x, y, width, height)
     values (@id, @document_id, @page, @type, @x, @y, @width, @height)`,
  );
  const tx = db().transaction((rows: FieldInput[]) => {
    db().prepare("delete from signature_fields where document_id = ?").run(documentId);
    for (const f of rows) {
      insert.run({ id: randomUUID(), document_id: documentId, ...f });
    }
  });
  tx(fields);
}

// ── email_otps ───────────────────────────────────────────────────────────

/** True if an OTP for this email+purpose was created in the last `withinMs` ms. */
export function otpRateLimited(email: string, purpose: string, withinMs: number): boolean {
  const cutoff = new Date(Date.now() - withinMs).toISOString();
  const row = db()
    .prepare(
      "select 1 from email_otps where email = ? and purpose = ? and created_at > ? limit 1",
    )
    .get(email, purpose, cutoff);
  return !!row;
}

export function insertOtp(row: {
  email: string;
  code: string;
  purpose: string;
  expiresAtISO: string;
}): void {
  db().prepare(
    `insert into email_otps (id, email, code, purpose, expires_at)
     values (@id, @email, @code, @purpose, @expires_at)`,
  ).run({
    id: randomUUID(),
    email: row.email,
    code: row.code,
    purpose: row.purpose,
    expires_at: row.expiresAtISO,
  });
}

/** Verifies + consumes (deletes) a matching, unexpired OTP. Returns true if valid. */
export function consumeOtp(email: string, code: string, purpose: string): boolean {
  const now = new Date().toISOString();
  const row = db()
    .prepare(
      "select id from email_otps where email = ? and code = ? and purpose = ? and expires_at > ? order by created_at desc limit 1",
    )
    .get(email, code, purpose, now) as { id: string } | undefined;
  if (!row) return false;
  db().prepare("delete from email_otps where id = ?").run(row.id);
  return true;
}
