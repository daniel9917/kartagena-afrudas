import path from "node:path";
import {
  deleteObject,
  isObjectStorageConfigured,
  keyFromObjectUrl,
  makeObjectKey,
  putObject,
} from "@/lib/storage/object-storage";

const ALLOWED_IMAGE = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const ALLOWED_VIDEO = new Set(["video/mp4", "video/webm", "video/quicktime", "video/ogg"]);

export const MAX_SERVICE_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_SERVICE_VIDEO_BYTES = 20 * 1024 * 1024;
export const MAX_SERVICE_IMAGES = 20;
export const MAX_SERVICE_VIDEOS = 3;

export type ServiceVideoKind = "upload" | "youtube" | "tiktok";

export function serviceMediaUrl(key: string) {
  return `/uploads/${key}`;
}

export function keyFromServiceMediaUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value.startsWith("/uploads/")) {
    const key = value.slice("/uploads/".length);
    return key && !key.includes("..") ? key : null;
  }
  return keyFromObjectUrl(value);
}

function extFor(file: File, kind: "image" | "video") {
  const ext = path.extname(file.name).toLowerCase();
  if (ext) return ext;
  if (file.type === "image/png") return ".png";
  if (file.type === "image/webp") return ".webp";
  if (file.type === "image/avif") return ".avif";
  if (file.type === "image/jpeg") return ".jpg";
  if (file.type === "video/mp4") return ".mp4";
  if (file.type === "video/webm") return ".webm";
  if (file.type === "video/quicktime") return ".mov";
  if (file.type === "video/ogg") return ".ogv";
  return kind === "video" ? ".mp4" : ".jpg";
}

function validateImage(file: File) {
  if (!ALLOWED_IMAGE.has(file.type)) throw new Error("La imagen debe ser JPG, PNG, WEBP o AVIF.");
  if (file.size > MAX_SERVICE_IMAGE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    throw new Error(`La imagen "${file.name}" pesa ${sizeMb} MB. El límite es 5 MB.`);
  }
}

function validateVideo(file: File) {
  if (!ALLOWED_VIDEO.has(file.type)) {
    throw new Error("El video debe ser MP4, WEBM, MOV o OGG.");
  }
  if (file.size > MAX_SERVICE_VIDEO_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    throw new Error(`El video "${file.name}" pesa ${sizeMb} MB. El límite es 20 MB.`);
  }
}

async function saveFiles(files: File[], serviceId: string, kind: "image" | "video") {
  const selected = files.filter((file) => file instanceof File && file.size > 0);
  if (selected.length === 0) return [] as string[];
  if (!isObjectStorageConfigured()) {
    throw new Error("Object storage no está configurado. Configura las variables AWS_* de Neon Object Storage.");
  }
  const urls: string[] = [];
  try {
    for (const file of selected) {
      if (kind === "image") validateImage(file);
      else validateVideo(file);
      const key = makeObjectKey(`services/${serviceId}/${kind}s`, `${kind}${extFor(file, kind)}`, file.type);
      const bytes = Buffer.from(await file.arrayBuffer());
      await putObject({ key, body: bytes, contentType: file.type });
      urls.push(serviceMediaUrl(key));
    }
    return urls;
  } catch (error) {
    await Promise.all(urls.map((url) => deleteStoredObjectByUrl(url).catch(() => {})));
    throw error;
  }
}

export async function saveServiceImages(files: File[], serviceId: string) {
  return saveFiles(files, serviceId, "image");
}

export async function saveServiceVideo(file: File, serviceId: string) {
  const [url] = await saveFiles([file], serviceId, "video");
  return url ?? null;
}

export async function deleteStoredObjectByUrl(url: string | null | undefined) {
  const key = keyFromServiceMediaUrl(url);
  if (!key) return;
  await deleteObject(key);
}

export type ParsedVideoLink =
  | { kind: "youtube"; url: string; externalId: string }
  | { kind: "tiktok"; url: string; externalId: string };

export function parseVideoUrl(input: string): ParsedVideoLink | null {
  const raw = input.trim();
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, "").replace(/^m\./, "").toLowerCase();

  // YouTube
  let yt = "";
  if (host === "youtu.be") {
    yt = url.pathname.split("/").filter(Boolean)[0] ?? "";
  } else if (host === "youtube.com" || host === "music.youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") yt = url.searchParams.get("v") ?? "";
    else if (url.pathname.startsWith("/embed/")) yt = url.pathname.split("/")[2] ?? "";
    else if (url.pathname.startsWith("/shorts/")) yt = url.pathname.split("/")[2] ?? "";
    else if (url.pathname.startsWith("/live/")) yt = url.pathname.split("/")[2] ?? "";
  }
  if (/^[A-Za-z0-9_-]{6,20}$/.test(yt)) {
    return { kind: "youtube", url: `https://www.youtube.com/watch?v=${yt}`, externalId: yt };
  }

  // TikTok
  if (host === "tiktok.com" || host === "vt.tiktok.com" || host === "vm.tiktok.com") {
    const parts = url.pathname.split("/").filter(Boolean);
    const videoIdx = parts.indexOf("video");
    const idFromVideo = videoIdx >= 0 ? parts[videoIdx + 1] : undefined;
    const vIdx = parts.indexOf("v");
    const idFromV = vIdx >= 0 ? parts[vIdx + 1] : undefined;
    const candidate = (idFromVideo ?? idFromV ?? "").replace(/\D+$/g, "");
    if (/^\d{8,30}$/.test(candidate)) {
      return { kind: "tiktok", url: `https://www.tiktok.com/video/${candidate}`, externalId: candidate };
    }
    const lastNumeric = [...parts].reverse().find((p) => /^\d{8,30}$/.test(p.replace(/\D+$/g, "")));
    if (lastNumeric) {
      const clean = lastNumeric.replace(/\D+$/g, "");
      return { kind: "tiktok", url: `https://www.tiktok.com/video/${clean}`, externalId: clean };
    }
    // Short/share links (vm.tiktok.com/..., vt.tiktok.com/...) can't be resolved without fetch;
    // accept them and render as external link.
    if (host === "vm.tiktok.com" || host === "vt.tiktok.com" || url.pathname.startsWith("/t/")) {
      return { kind: "tiktok", url: raw, externalId: "" };
    }
    return null;
  }

  return null;
}
