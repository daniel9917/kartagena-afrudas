import { readFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path: segments } = await context.params;
  if (!segments || segments.some((s) => !s || s.includes("..") || s.includes("\\") || path.isAbsolute(s))) {
    return new Response("Not found", { status: 404 });
  }

  const rel = path.join(...segments);
  const candidates = [
    path.join(process.cwd(), "uploads", rel),
    path.join(process.cwd(), "public", "uploads", rel),
  ];

  for (const filePath of candidates) {
    const resolved = path.resolve(filePath);
    const allowed = [path.resolve(process.cwd(), "uploads"), path.resolve(process.cwd(), "public", "uploads")];
    if (!allowed.some((base) => resolved.startsWith(base + path.sep))) continue;
    try {
      const data = await readFile(resolved);
      const ext = path.extname(resolved).toLowerCase();
      return new Response(new Uint8Array(data), {
        headers: {
          "Content-Type": MIME[ext] ?? "application/octet-stream",
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    } catch {
      // try next candidate
    }
  }

  return new Response("Not found", { status: 404 });
}
