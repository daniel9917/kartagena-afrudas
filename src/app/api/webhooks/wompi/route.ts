import type { WompiEvent } from "@/lib/payments/wompi";
import {
  InvalidWompiSignatureError,
  WompiPaymentMismatchError,
  processWompiEvent,
} from "@/lib/payments/process-wompi";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let payload: WompiEvent;
  try {
    payload = (await request.json()) as WompiEvent;
  } catch {
    return Response.json({ error: "JSON inválido." }, { status: 400 });
  }

  try {
    const result = await processWompiEvent(
      payload,
      request.headers.get("x-event-checksum"),
    );
    return Response.json({ received: true, ...result });
  } catch (error) {
    if (error instanceof InvalidWompiSignatureError) {
      return Response.json({ error: error.message }, { status: 401 });
    }
    if (error instanceof WompiPaymentMismatchError) {
      console.error("[wompi] Pago no coincide con el pedido:", error.message);
      return Response.json({ error: error.message }, { status: 422 });
    }

    console.error(
      "[wompi] Error procesando evento:",
      error instanceof Error ? error.message : error,
    );
    return Response.json(
      { error: "No se pudo procesar el evento." },
      { status: 500 },
    );
  }
}
