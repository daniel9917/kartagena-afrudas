import { prisma } from "@/lib/db";
import { getObject, guessContentTypeFromKey } from "@/lib/storage/object-storage";

export const runtime = "nodejs";

function fallback() {
  return new Response(null, {
    status: 307,
    headers: {
      Location: "/assets/img/image-fallback.svg",
      "Cache-Control": "public, max-age=60",
    },
  });
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!id) return fallback();

  try {
    const image = await prisma.siteImage.findUnique({
      where: { id },
      select: { key: true, data: true, mimeType: true, size: true },
    });
    if (!image) return fallback();

    if (image.key) {
      const obj = await getObject(image.key);
      if (!obj) return fallback();
      return new Response(Buffer.from(obj.bytes), {
        headers: {
          "Content-Type": image.mimeType || obj.contentType || guessContentTypeFromKey(image.key),
          "Content-Length": String(obj.size),
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    if (image.data) {
      const bytes = new Uint8Array(image.data);
      return new Response(Buffer.from(bytes), {
        headers: {
          "Content-Type": image.mimeType,
          "Content-Length": String(image.size || bytes.byteLength),
          "Cache-Control": "public, max-age=31536000, immutable",
        },
      });
    }

    return fallback();
  } catch {
    return fallback();
  }
}
