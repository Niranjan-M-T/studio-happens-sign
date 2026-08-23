/**
 * Shared size/quota limits. Used both for client-side hints and enforced
 * server-side in the upload routes.
 */

/** Per-file upload cap, enforced in the upload routes. */
export const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

/** Per-agency total storage quota. */
export const STORAGE_LIMIT_BYTES = 250 * 1024 * 1024; // 250 MB

/** Only PDFs are accepted. Enforced in the upload routes. */
export const ALLOWED_MIME_TYPES = ["application/pdf"];
