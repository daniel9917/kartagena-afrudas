import path from "node:path";

export const UPLOADS_ROOT = path.join(process.cwd(), "data", "uploads");
export const PRODUCT_IMAGES_DIR = path.join(UPLOADS_ROOT, "products");

export function resolveUploadPath(segments: string[]) {
  if (segments.length === 0) return null;
  if (
    segments.some(
      (segment) =>
        !segment || segment === "." || segment === ".." || segment.includes("\\") || path.isAbsolute(segment),
    )
  ) {
    return null;
  }

  const resolved = path.resolve(UPLOADS_ROOT, ...segments);
  const root = path.resolve(UPLOADS_ROOT);
  if (resolved === root || !resolved.startsWith(root + path.sep)) return null;
  return resolved;
}
