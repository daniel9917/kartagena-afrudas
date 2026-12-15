import { reconcileWompiTransaction } from "@/lib/payments/process-wompi";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id || id.length > 200 || !/^[A-Za-z0-9_-]+$/.test(id)) {
    return Response.json({ error: "Transacción inválida." }, { status: 400 });
  }

  try {
    const result = await reconcileWompiTransaction(id);
    if (!result.handled) {
      return Response.json(
        { error: "No encontramos el pedido asociado al pago." },
        { status: 404 },
      );
    }

    return Response.json(
      {
        status: result.status,
        reference: result.reference,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error(
      "[wompi] Error consultando transacción:",
      error instanceof Error ? error.message : error,
    );
    return Response.json(
      { error: "No pudimos consultar el estado del pago." },
      { status: 502 },
    );
  }
}
