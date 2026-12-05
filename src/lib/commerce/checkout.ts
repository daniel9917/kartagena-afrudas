import { mockRepository } from "@/lib/commerce/mock-repository";
import { paymentGateway } from "@/lib/commerce/payment-gateway";
import type { CheckoutInput, CheckoutResult } from "@/lib/commerce/types";
import {
  validateCheckoutDetails,
  validatePaymentMethod,
} from "@/lib/commerce/validation";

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
    const quote = await mockRepository.quoteCart(input.cart);
    const payment = await paymentGateway.createPayment({
      amountCop: quote.totalCop,
      currency: "COP",
      method: input.paymentMethod,
      customer: input.customer,
      cart: input.cart,
    });

    const order = await mockRepository.createOrder({
      lines: quote.lines,
      customer: input.customer,
      paymentMethod: input.paymentMethod,
      paymentReference: payment.providerReference,
    });

    return { ok: true, orderId: order.id, message: "order created" };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "No se pudo crear el pedido.",
    };
  }
}
