"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { whatsappUrl } from "@/lib/whatsapp";

type PaymentStatus =
  | "loading"
  | "PENDING_PAYMENT"
  | "PAYMENT_CONFIRMED"
  | "PAYMENT_FAILED"
  | "COMPLETED"
  | "error"
  | "timeout";

const POLL_INTERVAL_MS = 3000;
const MAX_ATTEMPTS = 40;

export function PaymentResult({ transactionId }: { transactionId: string | null }) {
  const [status, setStatus] = useState<PaymentStatus>("loading");
  const [reference, setReference] = useState<string | null>(null);
  const [attemptKey, setAttemptKey] = useState(0);
  const cancelledRef = useRef(false);

  const retry = useCallback(() => {
    setStatus("loading");
    setAttemptKey((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!transactionId) {
      setStatus("error");
      return;
    }

    cancelledRef.current = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;

    async function poll() {
      attempts += 1;
      try {
        const response = await fetch(
          `/api/payments/wompi/status?id=${encodeURIComponent(transactionId ?? "")}`,
          { cache: "no-store" },
        );

        if (response.status === 404) {
          if (!cancelledRef.current) setStatus("error");
          return;
        }
        if (!response.ok) {
          throw new Error("No se pudo consultar el pago.");
        }

        const data = (await response.json()) as {
          status?: PaymentStatus;
          reference?: string;
        };

        if (cancelledRef.current) return;
        if (data.reference) setReference(data.reference);

        const nextStatus = data.status ?? "PENDING_PAYMENT";
        setStatus(nextStatus);

        if (nextStatus === "PENDING_PAYMENT") {
          if (attempts >= MAX_ATTEMPTS) {
            setStatus("timeout");
            return;
          }
          timer = setTimeout(poll, POLL_INTERVAL_MS);
        }
      } catch {
        if (!cancelledRef.current) {
          setStatus(attempts >= MAX_ATTEMPTS ? "timeout" : "error");
        }
      }
    }

    poll();

    return () => {
      cancelledRef.current = true;
      if (timer) clearTimeout(timer);
    };
  }, [transactionId, attemptKey]);

  const ownMessage = reference
    ? `Hola Kartagena Afrudas, quiero consultar el pedido ${reference}.`
    : "Hola Kartagena Afrudas, quiero consultar el estado de mi pago.";

  return (
    <div className="payment-card" aria-live="polite">
      {status === "loading" && (
        <>
          <p className="eyebrow">Procesando pago</p>
          <h2 className="h2">Estamos confirmando tu pago.</h2>
          <p className="body-copy">
            Esto puede tardar unos segundos. No cierres esta página.
          </p>
        </>
      )}

      {(status === "PAYMENT_CONFIRMED" || status === "COMPLETED") && (
        <>
          <p className="eyebrow">Pago confirmado</p>
          <h2 className="h2">¡Gracias por tu pedido!</h2>
          <p className="body-copy">
            Ya avisamos a las personas de Kartagena Afrudas. Pronto se pondrán
            en contacto contigo para coordinar la entrega.
          </p>
          {reference && (
            <p className="payment-card__reference">
              Referencia del pedido: <strong>{reference}</strong>
            </p>
          )}
        </>
      )}

      {status === "PENDING_PAYMENT" && (
        <>
          <p className="eyebrow">Pago en proceso</p>
          <h2 className="h2">Tu pago está pendiente.</h2>
          <p className="body-copy">
            Algunos medios como PSE o Nequi pueden tardar unos minutos. Esta
            página se actualizará automáticamente; también puedes volver más
            tarde con tu referencia.
          </p>
          {reference && (
            <p className="payment-card__reference">
              Referencia del pedido: <strong>{reference}</strong>
            </p>
          )}
        </>
      )}

      {status === "PAYMENT_FAILED" && (
        <>
          <p className="eyebrow">Pago no completado</p>
          <h2 className="h2">No pudimos confirmar el pago.</h2>
          <p className="body-copy">
            No se realizó ningún cobro confirmado. Puedes volver al catálogo e
            intentarlo de nuevo o escribirnos por WhatsApp.
          </p>
        </>
      )}

      {status === "timeout" && (
        <>
          <p className="eyebrow">Seguimos revisando</p>
          <h2 className="h2">El pago aún está en proceso.</h2>
          <p className="body-copy">
            No cierres tu pedido. Si ya pagaste, escríbenos por WhatsApp con tu
            referencia y lo verificamos contigo.
          </p>
          {reference && (
            <p className="payment-card__reference">
              Referencia del pedido: <strong>{reference}</strong>
            </p>
          )}
          <button type="button" className="btn btn--secondary" onClick={retry}>
            Verificar de nuevo
          </button>
        </>
      )}

      {status === "error" && (
        <>
          <p className="eyebrow">No pudimos verificar</p>
          <h2 className="h2">No encontramos tu pago.</h2>
          <p className="body-copy">
            Si ya realizaste el pago, escríbenos por WhatsApp y lo revisamos con
            tu referencia. También puedes volver al catálogo.
          </p>
          <button type="button" className="btn btn--secondary" onClick={retry}>
            Intentar de nuevo
          </button>
        </>
      )}

      <div className="payment-card__actions">
        <Link href="/linea-creacion" className="btn btn--primary">
          Volver al catálogo
        </Link>
        <a
          href={whatsappUrl(ownMessage)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn--secondary"
        >
          Escribir por WhatsApp
        </a>
      </div>
    </div>
  );
}
