import { connection } from "next/server";
import {
  initialInventory,
  mockProducts,
  productCategories,
} from "@/lib/commerce/mock-data";
import type {
  CatalogRepository,
  OrderRepository,
} from "@/lib/commerce/repository";
import type {
  CartLineInput,
  CreateOrderInput,
  InventoryItem,
  Order,
  Product,
  ProductWithStock,
} from "@/lib/commerce/types";
import { validateCart } from "@/lib/commerce/validation";

const products = new Map<string, Product>(
  mockProducts.map((product) => [product.id, structuredClone(product)]),
);
const inventory = new Map<string, InventoryItem>(
  initialInventory.map((item) => [item.productId, structuredClone(item)]),
);
const orders = new Map<string, Order>();

export const mockRepository: CatalogRepository & OrderRepository = {
  async listProducts(filters) {
    await connection();
    return [...products.values()]
      .filter((product) => !filters?.line || product.line === filters.line)
      .filter(
        (product) => !filters?.categoryId || product.categoryId === filters.categoryId,
      )
      .filter((product) => product.status === "active")
      .map((product) => withStock(product));
  },

  async getProductBySlug(slug) {
    await connection();
    const product = [...products.values()].find(
      (candidate) => candidate.slug === slug && candidate.status === "active",
    );
    return product ? withStock(product) : null;
  },

  async listCategories(line) {
    await connection();
    return productCategories
      .filter((category) => category.line === line)
      .map((category) => structuredClone(category));
  },

  async quoteCart(cart: CartLineInput[]) {
    const result = validateCart(cart, products, inventory);
    if (!result.ok) {
      throw new Error(result.message);
    }
    return result.quote;
  },

  async createOrder(input: CreateOrderInput) {
    const cart: CartLineInput[] = input.lines.map((line) => ({
      productId: line.productId,
      quantity: line.quantity,
      color: line.color,
    }));
    const result = validateCart(cart, products, inventory);
    if (!result.ok) {
      throw new Error(result.message);
    }

    const now = new Date().toISOString();
    const order: Order = {
      id: crypto.randomUUID(),
      items: result.quote.lines.map((line) => ({
        ...line,
        name: products.get(line.productId)?.name ?? line.name,
        unitPriceCop: products.get(line.productId)?.priceCop ?? line.unitPriceCop,
      })),
      totalCop: result.quote.totalCop,
      createdAt: now,
      status: "confirmed",
      customer: structuredClone(input.customer),
      paymentMethod: input.paymentMethod,
      paymentReference: input.paymentReference,
    };

    for (const line of result.quote.lines) {
      const current = inventory.get(line.productId);
      if (!current) continue;
      inventory.set(line.productId, {
        ...current,
        quantityAvailable: current.quantityAvailable - line.quantity,
        version: current.version + 1,
        updatedAt: now,
      });
    }

    orders.set(order.id, order);
    return structuredClone(order);
  },
};

function withStock(product: Product): ProductWithStock {
  const stock = inventory.get(product.id)?.quantityAvailable ?? 0;
  return {
    ...structuredClone(product),
    stock,
    inStock: stock > 0,
  };
}
