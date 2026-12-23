import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";
import { randomUUID } from "node:crypto";
import path from "node:path";

export const UPLOADS_BUCKET = process.env.NEON_OBJECT_STORAGE_BUCKET || "uploads";

const REQUIRED_ENV = [
  "AWS_ACCESS_KEY_ID",
  "AWS_SECRET_ACCESS_KEY",
  "AWS_ENDPOINT_URL_S3",
  "AWS_REGION",
] as const;

export type StoredObject = {
  bucket: string;
  key: string;
  mimeType: string;
  size: number;
};

export function isObjectStorageConfigured(): boolean {
  return REQUIRED_ENV.every((name) => {
    const value = process.env[name];
    return typeof value === "string" && value.length > 0;
  });
}

function getFiles() {
  return new Files({ adapter: neon({ bucket: UPLOADS_BUCKET }) });
}

function safeExtFromName(name: string, mimeType: string) {
  const ext = path.extname(name).toLowerCase().replace(/[^a-z0-9.]/g, "");
  if (ext) return ext;
  if (mimeType === "image/png") return ".png";
  if (mimeType === "image/webp") return ".webp";
  if (mimeType === "image/avif") return ".avif";
  if (mimeType === "image/jpeg" || mimeType === "image/jpg") return ".jpg";
  if (mimeType === "video/mp4") return ".mp4";
  if (mimeType === "video/webm") return ".webm";
  if (mimeType === "video/quicktime") return ".mov";
  if (mimeType === "video/ogg") return ".ogv";
  if (mimeType === "text/plain") return ".txt";
  return "";
}

function sanitizeSegment(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "file";
}

export function makeObjectKey(prefix: string, filename: string, mimeType: string) {
  const cleanPrefix = prefix.split("/").map(sanitizeSegment).filter(Boolean).join("/");
  const base = sanitizeSegment(path.basename(filename, path.extname(filename)));
  const ext = safeExtFromName(filename, mimeType);
  return `${cleanPrefix}/${base}-${randomUUID()}${ext}`;
}

export function objectUrlForKey(key: string) {
  // Same-origin proxy; key is URL-encoded per segment.
  return `/api/storage/object?key=${encodeURIComponent(key)}`;
}

export function keyFromObjectUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value, "http://local");
    if (url.pathname !== "/api/storage/object") return null;
    const key = url.searchParams.get("key");
    return key && !key.includes("..") ? key : null;
  } catch {
    return null;
  }
}

export async function putObject(input: {
  key: string;
  body: Buffer | Uint8Array | Blob | string;
  contentType: string;
}): Promise<void> {
  if (!isObjectStorageConfigured()) {
    throw new Error("Object storage is not configured.");
  }
  const files = getFiles();
  await files.upload(input.key, input.body, { contentType: input.contentType });
}

export async function getObject(key: string): Promise<{ bytes: Uint8Array; contentType: string | null; size: number } | null> {
  if (!isObjectStorageConfigured()) return null;
  const files = getFiles();
  try {
    const exists = await files.exists(key);
    if (!exists) return null;
    const file = await files.download(key);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const contentType = (file as unknown as { type?: string }).type || null;
    return { bytes, contentType, size: bytes.byteLength };
  } catch {
    return null;
  }
}

export async function deleteObject(key: string | null | undefined): Promise<void> {
  if (!key || !isObjectStorageConfigured()) return;
  const files = getFiles();
  try {
    await files.delete(key);
  } catch {
    // Best-effort cleanup; DB remains source of truth for references.
  }
}

export async function headObjectExists(key: string): Promise<boolean> {
  if (!isObjectStorageConfigured()) return false;
  const files = getFiles();
  try {
    return await files.exists(key);
  } catch {
    return false;
  }
}

export function guessContentTypeFromKey(key: string): string {
  const ext = path.extname(key).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".avif") return "image/avif";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".mp4") return "video/mp4";
  if (ext === ".webm") return "video/webm";
  if (ext === ".mov") return "video/quicktime";
  if (ext === ".ogv" || ext === ".ogg") return "video/ogg";
  if (ext === ".txt") return "text/plain; charset=utf-8";
  return "application/octet-stream";
}
