import { prisma } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!id) return new Response("Not found", { status: 404 });

  const image = await prisma.siteImage.findUnique({
    where: { id },
    select: { data: true, mimeType: true, size: true },
  });
  if (!image) return new Response("Not found", { status: 404 });

  const bytes = new Uint8Array(image.data);
  const res = new Response(bytes, {
    headers: {
      "Content-Type": image.mimeType,
      "Content-Length": String(image.size),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
  void res; // keep type clear
  return new Response(bytes, {
    headers: {
      "Content-Type": image.mimeType,
      "Content-Length": String(image.size),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
