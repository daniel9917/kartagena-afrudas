import { createHash, timingSafeEqual } from "node:crypto";
import type { Order } from "@/lib/commerce/types";

export type WompiEnvironment = "sandbox" | "production";

export type WompiTransaction = {
  id: string;
  reference: string;
  status: "PENDING" | "APPROVED" | "DECLINED" | "VOIDED" | "ERROR" | string;
  amount_in_cents: number;
  currency: string;
  payment_method_type?: string | null;
  status_message?: string | null;
  customer_email?: string | null;
};

export type WompiEvent = {
  event: string;
  data: {
    transaction?: WompiTransaction;
  };
  environment?: string;
  timestamp?: number | string;
  signature?: {
    properties?: string[];
    checksum?: string;
  };
};

type WompiConfig = {
  environment: WompiEnvironment;
  checkoutUrl: string;
  publicKey: string;
  privateKey: string;
  integritySecret: string;
  eventsSecret: string;
};

const DEFAULT_CHECKOUT_URL = "https://checkout.wompi.co/p/";

function required(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta configurar ${name} para procesar pagos con Wompi.`);
  }
  return value;
}

export function getWompiConfig(): WompiConfig {
  return {
    environment: process.env.WOMPI_ENV === "production" ? "production" : "sandbox",
    checkoutUrl: process.env.WOMPI_CHECKOUT_URL?.trim() || DEFAULT_CHECKOUT_URL,
    publicKey: required("WOMPI_PUBLIC_KEY"),
    privateKey: required("WOMPI_PRIVATE_KEY"),
    integritySecret: required("WOMPI_INTEGRITY_SECRET"),
    eventsSecret: required("WOMPI_EVENTS_SECRET"),
  };
}

export function wompiAmountInCents(amountCop: number) {
  const cents = Math.round(amountCop * 100);
  if (!Number.isSafeInteger(cents) || cents <= 0) {
    throw new Error("El monto del pedido no es válido para Wompi.");
  }
  return cents;
}

export function createIntegritySignature(
  reference: string,
  amountInCents: number,
  currency: "COP",
  integritySecret: string,
) {
  return createHash("sha256")
    .update(`${reference}${amountInCents}${currency}${integritySecret}`)
    .digest("hex");
}

function getSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
    /\/$/,
    "",
  );
}

export function buildWompiCheckoutUrl(order: Order) {
  const config = getWompiConfig();
  const amountInCents = wompiAmountInCents(order.totalCop);
  const signature = createIntegritySignature(
    order.reference,
    amountInCents,
    "COP",
    config.integritySecret,
  );

  const params = new URLSearchParams({
    "public-key": config.publicKey,
    currency: "COP",
    "amount-in-cents": String(amountInCents),
    reference: order.reference,
    "signature:integrity": signature,
    "redirect-url": `${getSiteUrl()}/checkout/result`,
    "customer-data:email": order.customer.email,
    "customer-data:full-name": order.customer.name,
  });

  let checkoutUrl: URL;
  try {
    checkoutUrl = new URL(config.checkoutUrl);
  } catch {
    throw new Error("WOMPI_CHECKOUT_URL no es una URL válida.");
  }

  params.forEach((value, key) => checkoutUrl.searchParams.set(key, value));
  return checkoutUrl.toString();
}

function getByPath(value: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((current, segment) => {
    if (typeof current !== "object" || current === null) return undefined;
    return (current as Record<string, unknown>)[segment];
  }, value);
}

export function verifyWompiEventSignature(
  payload: WompiEvent,
  headerChecksum: string | null,
) {
  const config = getWompiConfig();
  const properties = payload.signature?.properties;
  const provided = headerChecksum || payload.signature?.checksum;
  if (!Array.isArray(properties) || properties.length === 0 || !provided) {
    return false;
  }

  const dataValues = properties
    .map((property) => {
      const value = getByPath(payload.data, property);
      return value === undefined || value === null ? "" : String(value);
    })
    .join("");

  const expected = createHash("sha256")
    .update(`${dataValues}${payload.timestamp ?? ""}${config.eventsSecret}`)
    .digest("hex");

  const expectedBuffer = Buffer.from(expected.toLowerCase(), "utf8");
  const providedBuffer = Buffer.from(provided.toLowerCase(), "utf8");

  if (expectedBuffer.length !== providedBuffer.length) return false;
  return timingSafeEqual(expectedBuffer, providedBuffer);
}

export function isWompiEnvironmentMatch(environment: string | undefined) {
  const config = getWompiConfig();
  const expected = config.environment === "production" ? "prod" : "test";
  return environment === expected;
}

export async function fetchWompiTransaction(
  transactionId: string,
): Promise<WompiTransaction> {
  const config = getWompiConfig();
  const base =
    config.environment === "production"
      ? "https://production.wompi.co/v1"
      : "https://sandbox.wompi.co/v1";

  const response = await fetch(
    `${base}/transactions/${encodeURIComponent(transactionId)}`,
    {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${config.privateKey}`,
      },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new Error(
      `Wompi no pudo consultar la transacción ${transactionId} (${response.status}).`,
    );
  }

  const body = (await response.json()) as { data?: WompiTransaction };
  if (!body.data) {
    throw new Error("Wompi devolvió una transacción vacía.");
  }
  return body.data;
}
