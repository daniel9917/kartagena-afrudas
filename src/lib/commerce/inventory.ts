import { prisma, isDatabaseConfigured } from "@/lib/db";
import { initialInventory } from "@/lib/commerce/mock-data";
import type { InventoryItem } from "@/lib/commerce/types";

type InventoryRow = {
  productId: string;
  quantityAvailable: number;
  version: number;
  updatedAt: Date;
};

function toInventoryItem(row: InventoryRow): InventoryItem {
  return {
    productId: row.productId,
    quantityAvailable: row.quantityAvailable,
    version: row.version,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function initialMap(): Map<string, InventoryItem> {
  return new Map(
    initialInventory.map((item) => [item.productId, structuredClone(item)]),
  );
}

export async function loadInventorySafe(): Promise<Map<string, InventoryItem>> {
  if (!isDatabaseConfigured()) {
    return initialMap();
  }

  try {
    const rows = await prisma.inventoryItem.findMany();
    if (rows.length === 0) {
      return initialMap();
    }
    return new Map(rows.map((row) => [row.productId, toInventoryItem(row)]));
  } catch {
    return initialMap();
  }
}

export async function ensureInventorySeeded(): Promise<void> {
  if (!isDatabaseConfigured()) return;
  const count = await prisma.inventoryItem.count();
  if (count > 0) return;
  // legacy fallback: seed from static catalog only when DB has no inventory rows
  await prisma.inventoryItem.createMany({
    data: initialInventory.map((item) => ({
      productId: item.productId,
      quantityAvailable: item.quantityAvailable,
      version: item.version,
      updatedAt: new Date(item.updatedAt),
    })),
    skipDuplicates: true,
  });
}

export async function loadInventoryStrict(): Promise<Map<string, InventoryItem>> {
  if (!isDatabaseConfigured()) {
    throw new Error(
      "La base de datos no está configurada. Define DATABASE_URL para procesar pedidos.",
    );
  }

  await ensureInventorySeeded();
  const rows = await prisma.inventoryItem.findMany();
  return new Map(rows.map((row) => [row.productId, toInventoryItem(row)]));
}
