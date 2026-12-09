type SendResult = {
  sent: number;
  failed: number;
  errors: string[];
};

function getRecipients() {
  return (process.env.SELLER_WHATSAPP_NUMBERS ?? "")
    .split(",")
    .map((number) => number.replace(/[^0-9]/g, ""))
    .filter(Boolean);
}

async function sendMessage(to: string, body: string) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    throw new Error(
      "WhatsApp Cloud API no está configurado. Define WHATSAPP_ACCESS_TOKEN y WHATSAPP_PHONE_NUMBER_ID.",
    );
  }

  const version = process.env.WHATSAPP_API_VERSION ?? "v21.0";
  const templateName = process.env.WHATSAPP_ORDER_TEMPLATE_NAME;

  const payload = templateName
    ? {
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: templateName,
          language: {
            code: process.env.WHATSAPP_ORDER_TEMPLATE_LANG ?? "es",
          },
          components: [
            {
              type: "body",
              parameters: [{ type: "text", text: body }],
            },
          ],
        },
      }
    : {
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { preview_url: false, body },
      };

  const response = await fetch(
    `https://graph.facebook.com/${version}/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `WhatsApp rechazó el mensaje para ${to} (${response.status}): ${detail.slice(0, 400)}`,
    );
  }
}

export async function sendWhatsAppMessage(body: string): Promise<SendResult> {
  const recipients = getRecipients();
  if (recipients.length === 0) {
    return {
      sent: 0,
      failed: 0,
      errors: [
        "No hay destinatarios configurados en SELLER_WHATSAPP_NUMBERS.",
      ],
    };
  }

  const settled = await Promise.allSettled(
    recipients.map((recipient) => sendMessage(recipient, body)),
  );

  const errors = settled
    .filter((result): result is PromiseRejectedResult => result.status === "rejected")
    .map((result) =>
      result.reason instanceof Error ? result.reason.message : String(result.reason),
    );

  return {
    sent: settled.filter((result) => result.status === "fulfilled").length,
    failed: errors.length,
    errors,
  };
}
