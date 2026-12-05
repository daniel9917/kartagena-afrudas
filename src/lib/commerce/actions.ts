"use server";

import { revalidatePath } from "next/cache";
import { placeOrder } from "@/lib/commerce/checkout";
import type { CheckoutResult } from "@/lib/commerce/types";
import {
  parseCartLines,
  validatePaymentMethod,
} from "@/lib/commerce/validation";

export async function submitOrderAction(
  _previousState: CheckoutResult | null,
  formData: FormData,
): Promise<CheckoutResult> {
  let parsedCart: unknown = [];
  try {
    parsedCart = JSON.parse(String(formData.get("cart") ?? "[]"));
  } catch {
    return { ok: false, message: "El carrito no es válido." };
  }

  const cart = parseCartLines(parsedCart);
  if (!cart) {
    return { ok: false, message: "El carrito no es válido." };
  }

  const rawPaymentMethod = formData.get("paymentMethod");
  if (!validatePaymentMethod(rawPaymentMethod)) {
    return {
      ok: false,
      message: "Revisa los datos de pago y entrega.",
      fieldErrors: { paymentMethod: "Selecciona un método de pago." },
    };
  }

  const result = await placeOrder({
    cart,
    customer: {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      address: String(formData.get("address") ?? ""),
    },
    paymentMethod: rawPaymentMethod,
  });

  if (result.ok) {
    revalidatePath("/linea-creacion");
  }

  return result;
}
