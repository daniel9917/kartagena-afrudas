import { connection } from "next/server";
import {
  mockProducts,
  productCategories,
} from "@/lib/commerce/mock-data";
import { loadInventorySafe } from "@/lib/commerce/inventory";
import type { CatalogRepository } from "@/lib/commerce/repository";
import type { Product, ProductWithStock } from "@/lib/commerce/types";

const products = new Map<string, Product>(
  mockProducts.map((product) => [product.id, structuredClone(product)]),
);

export const catalogRepository: CatalogRepository = {
  async listProducts(filters) {
    await connection();
    const inventory = await loadInventorySafe();

    return [...products.values()]
      .filter((product) => !filters?.line || product.line === filters.line)
      .filter(
        (product) =>
          !filters?.categoryId || product.categoryId === filters.categoryId,
      )
      .filter((product) => product.status === "active")
      .map((product) => withStock(product, inventory));
  },

  async getProductBySlug(slug) {
    await connection();
    const inventory = await loadInventorySafe();
    const product = [...products.values()].find(
      (candidate) => candidate.slug === slug && candidate.status === "active",
    );
    return product ? withStock(product, inventory) : null;
  },

  async listCategories(line) {
    await connection();
    return productCategories
      .filter((category) => category.line === line)
      .map((category) => structuredClone(category));
  },
};

function withStock(
  product: Product,
  inventory: Map<string, { quantityAvailable: number }>,
): ProductWithStock {
  const stock = inventory.get(product.id)?.quantityAvailable ?? 0;
  return {
    ...structuredClone(product),
    stock,
    inStock: stock > 0,
  };
}
