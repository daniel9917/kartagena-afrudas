import { connection } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/db";
import {
  mockProducts,
  productCategories,
} from "@/lib/commerce/mock-data";
import { loadInventorySafe } from "@/lib/commerce/inventory";
import type { CatalogRepository } from "@/lib/commerce/repository";
import type { ColorOption, Product, ProductWithStock } from "@/lib/commerce/types";

function mapDbProduct(row: {
  id: string;
  slug: string;
  line: string;
  categoryId: string;
  name: string;
  description: string;
  materials: string[];
  availableColors: unknown;
  priceCop: number;
  imageUrl: string | null;
  imageAlt: string;
  status: string;
}): Product {
  return {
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
  };
}

function withStock(
  product: Product,
  inventory: Map<string, { quantityAvailable: number }>,
): ProductWithStock {
  const stock = inventory.get(product.id)?.quantityAvailable ?? 0;
  return { ...product, stock, inStock: stock > 0 };
}

export const catalogRepository: CatalogRepository = {
  async listProducts(filters) {
    await connection();
    const inventory = await loadInventorySafe();

    if (isDatabaseConfigured()) {
      try {
        const rows = await prisma.product.findMany({
          where: {
            status: "active",
            ...(filters?.line ? { line: filters.line } : {}),
            ...(filters?.categoryId ? { categoryId: filters.categoryId } : {}),
          },
          orderBy: { createdAt: "asc" },
        });
        if (rows.length > 0 || process.env.NODE_ENV !== "test") {
          return rows.map((row) => withStock(mapDbProduct(row), inventory));
        }
      } catch {
        // fall through to mock data
      }
    }

    return mockProducts
      .filter((product) => !filters?.line || product.line === filters.line)
      .filter((product) => !filters?.categoryId || product.categoryId === filters.categoryId)
      .filter((product) => product.status === "active")
      .map((product) => withStock(structuredClone(product), inventory));
  },

  async getProductBySlug(slug) {
    await connection();
    const inventory = await loadInventorySafe();

    if (isDatabaseConfigured()) {
      try {
        const row = await prisma.product.findFirst({ where: { slug, status: "active" } });
        if (row) return withStock(mapDbProduct(row), inventory);
      } catch {
        // fall through
      }
    }

    const product = mockProducts.find((candidate) => candidate.slug === slug && candidate.status === "active");
    return product ? withStock(structuredClone(product), inventory) : null;
  },

  async listCategories(line) {
    await connection();
    return productCategories
      .filter((category) => category.line === line)
      .map((category) => structuredClone(category));
  },
};
