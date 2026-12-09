import { orderRepository } from "@/lib/commerce/order-repository";
import type { CheckoutInput, CheckoutResult } from "@/lib/commerce/types";
import {
  validateCheckoutDetails,
  validatePaymentMethod,
} from "@/lib/commerce/validation";
import { buildWompiCheckoutUrl } from "@/lib/payments/wompi";

const ORDER_EXPIRATION_MS = 30 * 60 * 1000;

export async function placeOrder(input: CheckoutInput): Promise<CheckoutResult> {
  const fieldErrors = validateCheckoutDetails(input.customer);
  if (!validatePaymentMethod(input.paymentMethod)) {
    fieldErrors.paymentMethod = "Selecciona un método de pago.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: "Revisa los datos de pago y entrega.",
      fieldErrors,
    };
  }

  if (!Array.isArray(input.cart) || input.cart.length === 0) {
    return {
      ok: false,
      message: "Agrega al menos un producto al carrito.",
    };
  }

  try {
    const order = await orderRepository.createPendingOrder({
      cart: input.cart,
      customer: input.customer,
      paymentMethod: input.paymentMethod,
      expiresAt: new Date(Date.now() + ORDER_EXPIRATION_MS),
    });

    return {
      ok: true,
      orderId: order.id,
      redirectUrl: buildWompiCheckoutUrl(order),
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "No se pudo crear el pedido.",
    };
  }
}
