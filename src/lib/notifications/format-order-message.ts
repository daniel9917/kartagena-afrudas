import type { Order } from "@/lib/commerce/types";
import { formatCop } from "@/lib/format";

export function formatSellerOrderMessage(order: Order) {
  const items = order.items
    .map((item) => {
      const color = item.color ? ` (${item.color})` : "";
      return `- ${item.quantity} × ${item.name}${color} — ${formatCop(item.lineTotalCop)}`;
    })
    .join("\n");

  const method =
    order.providerPaymentMethod ?? order.paymentMethod ?? "Pendiente";

  const message = [
    "Nuevo pedido pagado · Kartagena Afrudas",
    "",
    `Pedido: ${order.reference}`,
    `Total: ${formatCop(order.totalCop)}`,
    `Método: ${method}`,
    `Referencia Wompi: ${order.providerTransactionId ?? "Pendiente"}`,
    "",
    "Productos:",
    items,
    "",
    "Entrega:",
    `Nombre: ${order.customer.name}`,
    `Teléfono: ${order.customer.phone}`,
    `Correo: ${order.customer.email}`,
    `Dirección: ${order.customer.address}`,
  ].join("\n");

  return message.length > 3900 ? `${message.slice(0, 3890)}…` : message;
}
