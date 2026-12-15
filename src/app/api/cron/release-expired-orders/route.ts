import { orderRepository } from "@/lib/commerce/order-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return Response.json(
      { error: "CRON_SECRET no está configurado." },
      { status: 503 },
    );
  }

  const authorization = request.headers.get("authorization");
  if (authorization !== `Bearer ${secret}`) {
    return Response.json({ error: "No autorizado." }, { status: 401 });
  }

  const released = await orderRepository.releaseExpiredOrders();
  return Response.json({ released }, { headers: { "Cache-Control": "no-store" } });
}
