import type {
  CartLineInput,
  CartQuote,
  CreatePendingOrderInput,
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

export type ConfirmOrderInput = {
  reference: string;
  providerTransactionId: string;
  providerStatus: string;
  providerPaymentMethod: string | null;
};

export type ConfirmOrderResult = {
  order: Order;
  transitioned: boolean;
};

export type PaymentEventInput = {
  transactionId: string;
  status: string;
  environment: string | null;
  checksum: string;
  orderReference: string | null;
  payload: unknown;
};

export interface OrderRepository {
  quoteCart(cart: CartLineInput[]): Promise<CartQuote>;
  createPendingOrder(input: CreatePendingOrderInput): Promise<Order>;
  getOrderByReference(reference: string): Promise<Order | null>;
  getOrderByProviderTransactionId(id: string): Promise<Order | null>;
  attachProviderTransaction(
    reference: string,
    input: {
      providerTransactionId: string;
      providerStatus: string;
      providerPaymentMethod: string | null;
    },
  ): Promise<Order>;
  markPaymentConfirmed(input: ConfirmOrderInput): Promise<ConfirmOrderResult>;
  markPaymentFailed(input: {
    reference: string;
    providerTransactionId: string | null;
    providerStatus: string;
  }): Promise<ConfirmOrderResult>;
  markSellerNotified(orderId: string): Promise<void>;
  recordNotificationError(orderId: string, message: string): Promise<void>;
  recordPaymentEvent(input: PaymentEventInput): Promise<{ duplicate: boolean }>;
  releaseExpiredOrders(): Promise<number>;
}
