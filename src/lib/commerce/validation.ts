import type {
  CartLineInput,
  CartQuote,
  CheckoutDetails,
  CheckoutFieldErrors,
  InventoryItem,
  OrderItem,
  PaymentMethod,
  Product,
} from "@/lib/commerce/types";

export type CartValidationResult =
  | { ok: true; quote: CartQuote }
  | { ok: false; message: string };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^[0-9+()\s-]{7,20}$/;

export function parseCartLines(value: unknown): CartLineInput[] | null {
  if (!Array.isArray(value)) return null;

  const lines: CartLineInput[] = [];
  for (const entry of value) {
    if (typeof entry !== "object" || entry === null) return null;
    const candidate = entry as Record<string, unknown>;
    if (typeof candidate.productId !== "string" || candidate.productId.length === 0) {
      return null;
    }
    if (!Number.isInteger(candidate.quantity) || (candidate.quantity as number) < 1) {
      return null;
    }
    if (candidate.color !== undefined && typeof candidate.color !== "string") {
      return null;
    }
    lines.push({
      productId: candidate.productId,
      quantity: candidate.quantity as number,
      color: candidate.color ? (candidate.color as string) : undefined,
    });
  }

  return lines;
}

export function validateCheckoutDetails(
  customer: CheckoutDetails,
): CheckoutFieldErrors {
  const errors: CheckoutFieldErrors = {};

  if (customer.name.trim().length < 2) {
    errors.name = "Escribe tu nombre completo.";
  }
  if (!emailPattern.test(customer.email.trim())) {
    errors.email = "Escribe un correo válido.";
  }
  if (!phonePattern.test(customer.phone.trim())) {
    errors.phone = "Escribe un teléfono válido.";
  }
  if (customer.address.trim().length < 8) {
    errors.address = "Escribe una dirección de entrega.";
  }

  return errors;
}

export function validatePaymentMethod(value: unknown): value is PaymentMethod {
  return value === "card" || value === "bank-transfer" || value === "nequi";
}

export function validateCart(
  lines: readonly CartLineInput[],
  products: ReadonlyMap<string, Product>,
  inventory: ReadonlyMap<string, InventoryItem>,
): CartValidationResult {
  if (lines.length === 0) {
    return { ok: false, message: "Agrega al menos un producto al carrito." };
  }

  const requestedByProduct = new Map<string, number>();
  const pricedLines: OrderItem[] = [];
  let totalCop = 0;

  for (const line of lines) {
    const product = products.get(line.productId);
    if (!product || product.status !== "active") {
      return { ok: false, message: "Uno de los productos ya no está disponible." };
    }

    if (line.color && !product.availableColors.some((color) => color.name === line.color)) {
      return {
        ok: false,
        message: `${product.name} no está disponible en el color seleccionado.`,
      };
    }

    const requested = (requestedByProduct.get(product.id) ?? 0) + line.quantity;
    const available = inventory.get(product.id)?.quantityAvailable ?? 0;
    if (requested > available) {
      return {
        ok: false,
        message: `Solo quedan ${available} unidades disponibles de ${product.name}.`,
      };
    }

    requestedByProduct.set(product.id, requested);
    const lineTotal = product.priceCop * line.quantity;
    totalCop += lineTotal;
    pricedLines.push({
      productId: product.id,
      quantity: line.quantity,
      color: line.color,
      name: product.name,
      unitPriceCop: product.priceCop,
      lineTotalCop: lineTotal,
    });
  }

  return { ok: true, quote: { lines: pricedLines, totalCop } };
}
