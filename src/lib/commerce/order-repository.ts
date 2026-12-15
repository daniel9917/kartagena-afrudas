import { Prisma } from "@prisma/client";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import { mockProducts } from "@/lib/commerce/mock-data";
import {
  ensureInventorySeeded,
  loadInventoryStrict,
} from "@/lib/commerce/inventory";
import { validateCart } from "@/lib/commerce/validation";
import type {
  ConfirmOrderInput,
  ConfirmOrderResult,
  OrderRepository,
  PaymentEventInput,
} from "@/lib/commerce/repository";
import type {
  CartLineInput,
  ColorOption,
  CreatePendingOrderInput,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
} from "@/lib/commerce/types";

const mockProductMap = new Map<string, Product>(
  mockProducts.map((product) => [product.id, structuredClone(product)]),
);

async function loadProductsForCart(ids: string[]): Promise<Map<string, Product>> {
  if (isDatabaseConfigured()) {
    try {
      const rows = await prisma.product.findMany({ where: { id: { in: ids } } });
      if (rows.length > 0) {
        const map = new Map<string, Product>();
        for (const row of rows) {
          map.set(row.id, {
            id: row.id,
            slug: row.slug,
            line: row.line as Product["line"],
            categoryId: row.categoryId as Product["categoryId"],
            name: row.name,
            description: row.description,
            materials: row.materials,
            availableColors: Array.isArray(row.availableColors) ? (row.availableColors as ColorOption[]) : [],
            priceCop: row.priceCop,
            image: row.imageUrl,
            imageAlt: row.imageAlt,
            status: row.status as Product["status"],
          });
        }
        return map;
      }
    } catch {
      // fall back to mock data
    }
  }
  return mockProductMap;
}

type OrderWithItems = Prisma.OrderGetPayload<{ include: { items: true } }>;
type OrderItemRow = OrderWithItems["items"][number];

function toOrder(record: OrderWithItems): Order {
  return {
    id: record.id,
    reference: record.reference,
    items: record.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
      color: item.color ?? undefined,
      name: item.name,
      unitPriceCop: item.unitPriceCop,
      lineTotalCop: item.lineTotalCop,
    })),
    totalCop: record.totalCop,
    currency: "COP",
    createdAt: record.createdAt.toISOString(),
    status: record.status as OrderStatus,
    customer: {
      name: record.customerName,
      email: record.customerEmail,
      phone: record.customerPhone,
      address: record.customerAddress,
    },
    paymentMethod: (record.paymentPreference as PaymentMethod | null) ?? null,
    provider: "wompi",
    providerTransactionId: record.providerTransactionId,
    providerStatus: record.providerStatus,
    providerPaymentMethod: record.providerPaymentMethod,
    paidAt: record.paidAt?.toISOString() ?? null,
    sellerNotifiedAt: record.sellerNotifiedAt?.toISOString() ?? null,
    expiresAt: record.expiresAt?.toISOString() ?? null,
  };
}

function createReference() {
  const stamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomUUID().replaceAll("-", "").slice(0, 8).toUpperCase();
  return `KA-${stamp}-${random}`;
}

function aggregateQuantities(items: readonly { productId: string; quantity: number }[]) {
  const quantities = new Map<string, number>();
  for (const item of items) {
    quantities.set(
      item.productId,
      (quantities.get(item.productId) ?? 0) + item.quantity,
    );
  }
  return quantities;
}

async function reserveStock(
  tx: Prisma.TransactionClient,
  items: readonly { productId: string; quantity: number }[],
) {
  for (const [productId, quantity] of aggregateQuantities(items)) {
    const result = await tx.inventoryItem.updateMany({
      where: { productId, quantityAvailable: { gte: quantity } },
      data: {
        quantityAvailable: { decrement: quantity },
        version: { increment: 1 },
      },
    });

    if (result.count === 0) {
      const product = await tx.product.findUnique({ where: { id: productId }, select: { name: true } });
      const fallback = mockProductMap.get(productId);
      throw new Error(
        `No hay stock suficiente de ${product?.name ?? fallback?.name ?? "una de las piezas"}. Actualiza tu carrito.`,
      );
    }
  }
}

async function releaseStock(
  tx: Prisma.TransactionClient,
  items: readonly { productId: string; quantity: number }[],
) {
  for (const [productId, quantity] of aggregateQuantities(items)) {
    await tx.inventoryItem.updateMany({
      where: { productId },
      data: {
        quantityAvailable: { increment: quantity },
        version: { increment: 1 },
      },
    });
  }
}

async function findOrder(
  reference: string,
): Promise<OrderWithItems | null> {
  return prisma.order.findUnique({
    where: { reference },
    include: { items: true },
  });
}

export const orderRepository: OrderRepository = {
  async quoteCart(cart: CartLineInput[]) {
    await ensureInventorySeeded();
    const inventory = await loadInventoryStrict();
    const products = await loadProductsForCart(cart.map((item) => item.productId));
    const result = validateCart(cart, products, inventory);
    if (!result.ok) {
      throw new Error(result.message);
    }
    return result.quote;
  },

  async createPendingOrder(input: CreatePendingOrderInput) {
    if (!isDatabaseConfigured()) {
      throw new Error(
        "La base de datos no está configurada. Define DATABASE_URL para procesar pedidos.",
      );
    }

    await ensureInventorySeeded();
    const reference = createReference();

    const created = await prisma.$transaction(async (tx) => {
      const productRows = await tx.product.findMany({
        where: { id: { in: input.cart.map((item) => item.productId) } },
      });
      const products = new Map<string, Product>(
        productRows.map((row) => [row.id, {
          id: row.id,
          slug: row.slug,
          line: row.line as Product["line"],
          categoryId: row.categoryId as Product["categoryId"],
          name: row.name,
          description: row.description,
          materials: row.materials,
          availableColors: Array.isArray(row.availableColors) ? (row.availableColors as ColorOption[]) : [],
          priceCop: row.priceCop,
          image: row.imageUrl,
          imageAlt: row.imageAlt,
          status: row.status as Product["status"],
        }]),
      );
      // fallback for environments where products were not seeded yet
      if (products.size === 0) {
        for (const [id, p] of mockProductMap) products.set(id, p);
      }

      const inventoryRows = await tx.inventoryItem.findMany();
      const inventory = new Map(
        inventoryRows.map((row) => [
          row.productId,
          {
            productId: row.productId,
            quantityAvailable: row.quantityAvailable,
            version: row.version,
            updatedAt: row.updatedAt.toISOString(),
          },
        ]),
      );

      const result = validateCart(input.cart, products, inventory);
      if (!result.ok) {
        throw new Error(result.message);
      }

      await reserveStock(tx, result.quote.lines);

      return tx.order.create({
        data: {
          reference,
          status: "PENDING_PAYMENT",
          customerName: input.customer.name.trim(),
          customerEmail: input.customer.email.trim(),
          customerPhone: input.customer.phone.trim(),
          customerAddress: input.customer.address.trim(),
          totalCop: result.quote.totalCop,
          currency: "COP",
          paymentPreference: input.paymentMethod,
          provider: "wompi",
          stockReserved: true,
          expiresAt: input.expiresAt,
          items: {
            create: result.quote.lines.map((line) => ({
              productId: line.productId,
              name: line.name,
              color: line.color ?? null,
              quantity: line.quantity,
              unitPriceCop: line.unitPriceCop,
              lineTotalCop: line.lineTotalCop,
            })),
          },
        },
        include: { items: true },
      });
    });

    return toOrder(created);
  },

  async getOrderByReference(reference) {
    if (!isDatabaseConfigured()) return null;
    const order = await findOrder(reference);
    return order ? toOrder(order) : null;
  },

  async getOrderByProviderTransactionId(id) {
    if (!isDatabaseConfigured()) return null;
    const order = await prisma.order.findUnique({
      where: { providerTransactionId: id },
      include: { items: true },
    });
    return order ? toOrder(order) : null;
  },

  async attachProviderTransaction(reference, input) {
    const order = await prisma.order.update({
      where: { reference },
      data: {
        providerTransactionId: input.providerTransactionId,
        providerStatus: input.providerStatus,
        providerPaymentMethod: input.providerPaymentMethod,
      },
      include: { items: true },
    });
    return toOrder(order);
  },

  async markPaymentConfirmed(input: ConfirmOrderInput): Promise<ConfirmOrderResult> {
    return prisma.$transaction(async (tx) => {
      const current = await tx.order.findUnique({
        where: { reference: input.reference },
        include: { items: true },
      });
      if (!current) {
        throw new Error("No encontramos el pedido asociado al pago.");
      }

      if (current.status === "PAYMENT_CONFIRMED" || current.status === "COMPLETED") {
        return { order: toOrder(current), transitioned: false };
      }
      if (current.status === "CANCELLED") {
        throw new Error("El pedido fue cancelado y no puede confirmarse.");
      }

      if (!current.stockReserved) {
        await reserveStock(tx, current.items);
      }

      const result = await tx.order.updateMany({
        where: {
          id: current.id,
          status: { in: ["PENDING_PAYMENT", "PAYMENT_FAILED"] },
        },
        data: {
          status: "PAYMENT_CONFIRMED",
          paidAt: new Date(),
          providerTransactionId: input.providerTransactionId,
          providerStatus: input.providerStatus,
          providerPaymentMethod: input.providerPaymentMethod,
          stockReserved: true,
        },
      });

      const latest = await tx.order.findUniqueOrThrow({
        where: { id: current.id },
        include: { items: true },
      });

      return { order: toOrder(latest), transitioned: result.count > 0 };
    });
  },

  async markPaymentFailed(input) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.order.findUnique({
        where: { reference: input.reference },
        include: { items: true },
      });
      if (!current) {
        throw new Error("No encontramos el pedido asociado al pago.");
      }

      if (
        current.status === "PAYMENT_CONFIRMED" ||
        current.status === "COMPLETED" ||
        current.status === "CANCELLED"
      ) {
        return { order: toOrder(current), transitioned: false };
      }

      if (current.status === "PAYMENT_FAILED" && !current.stockReserved) {
        return { order: toOrder(current), transitioned: false };
      }

      if (current.stockReserved) {
        await releaseStock(tx, current.items);
      }

      const result = await tx.order.updateMany({
        where: {
          id: current.id,
          status: { in: ["PENDING_PAYMENT", "PAYMENT_FAILED"] },
        },
        data: {
          status: "PAYMENT_FAILED",
          providerTransactionId:
            input.providerTransactionId ?? current.providerTransactionId,
          providerStatus: input.providerStatus,
          stockReserved: false,
        },
      });

      const latest = await tx.order.findUniqueOrThrow({
        where: { id: current.id },
        include: { items: true },
      });

      return { order: toOrder(latest), transitioned: result.count > 0 };
    });
  },

  async markSellerNotified(orderId) {
    await prisma.order.update({
      where: { id: orderId },
      data: { sellerNotifiedAt: new Date(), notificationError: null },
    });
  },

  async recordNotificationError(orderId, message) {
    await prisma.order.update({
      where: { id: orderId },
      data: { notificationError: message.slice(0, 1000) },
    });
  },

  async recordPaymentEvent(input: PaymentEventInput) {
    try {
      await prisma.paymentEvent.create({
        data: {
          transactionId: input.transactionId,
          status: input.status,
          environment: input.environment,
          checksum: input.checksum,
          orderReference: input.orderReference,
          payload: input.payload as Prisma.InputJsonValue,
          processedAt: new Date(),
        },
      });
      return { duplicate: false };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return { duplicate: true };
      }
      throw error;
    }
  },

  async releaseExpiredOrders() {
    if (!isDatabaseConfigured()) return 0;

    const expired = await prisma.order.findMany({
      where: {
        status: "PENDING_PAYMENT",
        providerTransactionId: null,
        expiresAt: { lt: new Date() },
      },
      select: { reference: true, providerTransactionId: true },
    });

    let released = 0;
    for (const order of expired) {
      const result = await orderRepository.markPaymentFailed({
        reference: order.reference,
        providerTransactionId: order.providerTransactionId,
        providerStatus: "EXPIRED",
      });
      if (result.transitioned) released += 1;
    }
    return released;
  },
};
