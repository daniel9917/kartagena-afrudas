import { connection } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { LINES, NOSOTRXS, MANIFESTO, type LineKey } from "@/lib/content";
import { siteImageUrl } from "@/lib/admin/site-images";

export const DEFAULT_IMAGE_FALLBACK = "/assets/img/image-fallback.svg";
export const DEFAULT_MISSION_IMAGE = "/assets/brand/ka-primary-transparent_v1.png";

export type HomeLineConfig = {
  line: LineKey;
  description: string;
  tags: string[];
  imageUrl: string;
  imageAlt: string;
};

export type ServiceVideoConfig = {
  id: string;
  kind: "upload" | "youtube" | "tiktok";
  url: string;
  youtubeId: string | null;
  title: string;
};

export type ServiceImageConfig = {
  id: string;
  url: string;
  alt: string;
};

export type ServiceConfig = {
  id: string;
  title: string;
  shortDescription: string;
  imageUrl: string;
  imageAlt: string;
  hasCustomImage: boolean;
  images: ServiceImageConfig[];
  videos: ServiceVideoConfig[];
};

export type TeamMemberConfig = {
  id: string;
  name: string;
  role: string;
  aboutMe: string;
  imageUrl: string;
  imageAlt: string;
  hasCustomImage: boolean;
};

function fallbackHomeLine(line: LineKey): HomeLineConfig {
  const data = LINES[line];
  return {
    line,
    description: data.description,
    tags: [...data.categories],
    imageUrl: DEFAULT_IMAGE_FALLBACK,
    imageAlt: `Imagen de ${data.title}`,
  };
}

function fallbackServices(): ServiceConfig[] {
  return LINES.cuidado.categories.map((title, index) => ({
    id: `default-${index}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    title,
    shortDescription: "Consulta disponibilidad y detalles de esta sesión por canal directo.",
    imageUrl: DEFAULT_IMAGE_FALLBACK,
    imageAlt: title,
    hasCustomImage: false,
    images: [],
    videos: [],
  }));
}

function fallbackTeam(): TeamMemberConfig[] {
  return NOSOTRXS.equipo.map((p, index) => ({
    id: `default-${index}-${p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    name: p.name,
    role: p.role,
    aboutMe: p.aboutMe,
    imageUrl: p.portrait ?? DEFAULT_IMAGE_FALLBACK,
    imageAlt: `Retrato de ${p.name}`,
    hasCustomImage: false,
  }));
}

export async function getHomeLineSettings(): Promise<Record<LineKey, HomeLineConfig>> {
  await connection();
  const defaults = { creacion: fallbackHomeLine("creacion"), cuidado: fallbackHomeLine("cuidado") };
  if (!isDatabaseConfigured()) return defaults;
  try {
    const rows = await prisma.homeLineSetting.findMany({
      select: { line: true, description: true, tags: true, imageId: true, imageAlt: true },
    });
    for (const row of rows) {
      if (row.line !== "creacion" && row.line !== "cuidado") continue;
      defaults[row.line] = {
        line: row.line,
        description: row.description,
        tags: row.tags.length > 0 ? row.tags : defaults[row.line].tags,
        imageUrl: siteImageUrl(row.imageId) ?? DEFAULT_IMAGE_FALLBACK,
        imageAlt: row.imageAlt || `Imagen de ${LINES[row.line].title}`,
      };
    }
  } catch {
    // fallback
  }
  return defaults;
}

export async function getServices(): Promise<ServiceConfig[]> {
  await connection();
  if (!isDatabaseConfigured()) return fallbackServices();
  try {
    const rows = await prisma.service.findMany({
      select: {
        id: true,
        title: true,
        shortDescription: true,
        imageId: true,
        imageAlt: true,
        images: { orderBy: { sortOrder: "asc" }, select: { id: true, url: true, alt: true } },
        videos: { orderBy: { sortOrder: "asc" }, select: { id: true, kind: true, url: true, youtubeId: true, title: true } },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    if (rows.length === 0) return fallbackServices();
    return rows.map((row) => {
      const images = row.images.map((image) => ({ id: image.id, url: image.url, alt: image.alt || row.title }));
      const cover = images[0]?.url ?? siteImageUrl(row.imageId) ?? DEFAULT_IMAGE_FALLBACK;
      return {
        id: row.id,
        title: row.title,
        shortDescription: row.shortDescription,
        imageUrl: cover,
        imageAlt: images[0]?.alt || row.imageAlt || row.title,
        hasCustomImage: images.length > 0 || Boolean(row.imageId),
        images,
        videos: row.videos.map((video) => ({
          id: video.id,
          kind: video.kind === "youtube" ? "youtube" : video.kind === "tiktok" ? "tiktok" : "upload",
          url: video.url,
          youtubeId: video.youtubeId ?? null,
          title: video.title || row.title,
        })),
      };
    });
  } catch {
    return fallbackServices();
  }
}

export async function getTeamMembers(): Promise<TeamMemberConfig[]> {
  await connection();
  if (!isDatabaseConfigured()) return fallbackTeam();
  try {
    const rows = await prisma.teamMember.findMany({
      select: { id: true, name: true, role: true, aboutMe: true, imageId: true, imageAlt: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
    if (rows.length === 0) return fallbackTeam();
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      role: row.role,
      aboutMe: row.aboutMe,
      imageUrl: siteImageUrl(row.imageId) ?? DEFAULT_IMAGE_FALLBACK,
      imageAlt: row.imageAlt || `Retrato de ${row.name}`,
      hasCustomImage: Boolean(row.imageId),
    }));
  } catch {
    return fallbackTeam();
  }
}

export async function getMissionImage(): Promise<{ imageUrl: string; imageAlt: string }> {
  await connection();
  if (!isDatabaseConfigured()) return { imageUrl: DEFAULT_MISSION_IMAGE, imageAlt: MANIFESTO.heading };
  try {
    const row = await prisma.siteSetting.findUnique({
      where: { key: "memoria.misionImage" },
      select: { imageId: true, imageAlt: true },
    });
    if (!row?.imageId) return { imageUrl: DEFAULT_MISSION_IMAGE, imageAlt: MANIFESTO.heading };
    return { imageUrl: siteImageUrl(row.imageId) ?? DEFAULT_MISSION_IMAGE, imageAlt: row.imageAlt || MANIFESTO.heading };
  } catch {
    return { imageUrl: DEFAULT_MISSION_IMAGE, imageAlt: MANIFESTO.heading };
  }
}
