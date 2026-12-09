import type { Order } from "@/lib/commerce/types";
import { formatSellerOrderMessage } from "@/lib/notifications/format-order-message";
import { sendWhatsAppMessage } from "@/lib/notifications/whatsapp-cloud";

export type NotificationResult = {
  sent: number;
  failed: number;
  errors: string[];
};

export async function sendSellerOrderNotification(
  order: Order,
): Promise<NotificationResult> {
  return sendWhatsAppMessage(formatSellerOrderMessage(order));
}
