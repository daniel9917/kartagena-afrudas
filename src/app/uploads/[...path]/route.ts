import { readFile } from "node:fs/promises";
import path from "node:path";
import { getObject, guessContentTypeFromKey } from "@/lib/storage/object-storage";
import { resolveUploadPath } from "@/lib/storage/uploads";

export const runtime = "nodejs";

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

function fallback() {
  return new Response(null, {
    status: 307,
    headers: { Location: "/assets/img/image-fallback.svg", "Cache-Control": "public, max-age=60" },
  });
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path: segments } = await context.params;
  if (!segments || segments.length === 0) return fallback();
  if (segments.some((s) => !s || s === "." || s === ".." || s.includes("\\"))) return fallback();

  const key = segments.join("/");

  try {
    const obj = await getObject(key);
    if (obj) {
      return new Response(Buffer.from(obj.bytes), {
        headers: {
          "Content-Type": obj.contentType || guessContentTypeFromKey(key),
          "Content-Length": String(obj.size),
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }
  } catch {
    // fall through to local fallback
  }

  const filePath = resolveUploadPath(segments);
  if (!filePath) return fallback();
  try {
    const data = await readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    return new Response(Buffer.from(data), {
      headers: {
        "Content-Type": MIME[ext] ?? "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return fallback();
  }
}
