import type {
  CartLineInput,
  CartQuote,
  CreateOrderInput,
  LineKey,
  Order,
  ProductCategory,
  ProductCategoryId,
  ProductWithStock,
} from "@/lib/commerce/types";

export interface CatalogRepository {
  listProducts(filters?: {
    line?: LineKey;
    categoryId?: ProductCategoryId;
  }): Promise<ProductWithStock[]>;
  getProductBySlug(slug: string): Promise<ProductWithStock | null>;
  listCategories(line: LineKey): Promise<ProductCategory[]>;
}

export interface OrderRepository {
  quoteCart(cart: CartLineInput[]): Promise<CartQuote>;
  createOrder(input: CreateOrderInput): Promise<Order>;
}
