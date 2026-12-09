import { orderRepository } from "@/lib/commerce/order-repository";
import type { Order } from "@/lib/commerce/types";
import { sendSellerOrderNotification } from "@/lib/notifications/notifier";
import {
  fetchWompiTransaction,
  isWompiEnvironmentMatch,
  verifyWompiEventSignature,
  wompiAmountInCents,
  type WompiEvent,
  type WompiTransaction,
} from "@/lib/payments/wompi";

export class InvalidWompiSignatureError extends Error {
  constructor() {
    super("La firma del evento de Wompi no es válida.");
    this.name = "InvalidWompiSignatureError";
  }
}

export class WompiPaymentMismatchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WompiPaymentMismatchError";
  }
}

type ProcessResult = {
  handled: boolean;
  status?: string;
  reference?: string;
  reason?: string;
};

async function notifySeller(order: Order) {
  if (order.sellerNotifiedAt) return;

  try {
    const result = await sendSellerOrderNotification(order);
    if (result.sent > 0 && result.failed === 0) {
      await orderRepository.markSellerNotified(order.id);
      return;
    }

    const detail =
      result.errors.join("; ") ||
      "No se pudo entregar la notificación a ningún vendedor.";
    await orderRepository.recordNotificationError(order.id, detail);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error desconocido de WhatsApp.";
    await orderRepository.recordNotificationError(order.id, message).catch(() => {});
  }
}

async function applyWompiTransaction(
  transaction: WompiTransaction,
): Promise<ProcessResult> {
  const order = await orderRepository.getOrderByReference(transaction.reference);
  if (!order) {
    return {
      handled: false,
      reason: "No existe un pedido con la referencia de la transacción.",
    };
  }

  const expectedCents = wompiAmountInCents(order.totalCop);
  if (transaction.amount_in_cents !== expectedCents) {
    throw new WompiPaymentMismatchError(
      `El monto de Wompi (${transaction.amount_in_cents}) no coincide con el pedido (${expectedCents}).`,
    );
  }
  if (transaction.currency !== "COP") {
    throw new WompiPaymentMismatchError(
      `La moneda de Wompi (${transaction.currency}) no coincide con COP.`,
    );
  }

  if (transaction.status === "APPROVED") {
    const result = await orderRepository.markPaymentConfirmed({
      reference: order.reference,
      providerTransactionId: transaction.id,
      providerStatus: transaction.status,
      providerPaymentMethod: transaction.payment_method_type ?? null,
    });

    if (result.transitioned) {
      await notifySeller(result.order);
    }

    return {
      handled: true,
      status: result.order.status,
      reference: result.order.reference,
    };
  }

  if (
    transaction.status === "DECLINED" ||
    transaction.status === "ERROR" ||
    transaction.status === "VOIDED"
  ) {
    const result = await orderRepository.markPaymentFailed({
      reference: order.reference,
      providerTransactionId: transaction.id,
      providerStatus: transaction.status,
    });
    return {
      handled: true,
      status: result.order.status,
      reference: result.order.reference,
    };
  }

  const updated = await orderRepository.attachProviderTransaction(order.reference, {
    providerTransactionId: transaction.id,
    providerStatus: transaction.status,
    providerPaymentMethod: transaction.payment_method_type ?? null,
  });

  return {
    handled: true,
    status: updated.status,
    reference: updated.reference,
  };
}

export async function processWompiEvent(
  payload: WompiEvent,
  headerChecksum: string | null,
): Promise<ProcessResult> {
  if (!verifyWompiEventSignature(payload, headerChecksum)) {
    throw new InvalidWompiSignatureError();
  }

  if (!isWompiEnvironmentMatch(payload.environment)) {
    return { handled: false, reason: "El evento pertenece a otro ambiente." };
  }

  if (payload.event !== "transaction.updated") {
    return { handled: false, reason: "Evento no soportado." };
  }

  const transaction = payload.data.transaction;
  if (!transaction) {
    return { handled: false, reason: "El evento no contiene una transacción." };
  }

  const checksum =
    headerChecksum || payload.signature?.checksum || transaction.id;

  await orderRepository.recordPaymentEvent({
    transactionId: transaction.id,
    status: transaction.status,
    environment: payload.environment ?? null,
    checksum,
    orderReference: transaction.reference,
    payload,
  });

  return applyWompiTransaction(transaction);
}

export async function reconcileWompiTransaction(
  transactionId: string,
): Promise<ProcessResult> {
  const existing =
    await orderRepository.getOrderByProviderTransactionId(transactionId);
  if (existing && (existing.status === "PAYMENT_CONFIRMED" || existing.status === "COMPLETED")) {
    return {
      handled: true,
      status: existing.status,
      reference: existing.reference,
    };
  }

  const transaction = await fetchWompiTransaction(transactionId);
  return applyWompiTransaction(transaction);
}
