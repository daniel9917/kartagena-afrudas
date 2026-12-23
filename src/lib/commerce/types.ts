export type LineKey = "creacion";

export type ProductCategoryId =
  | "bolsos-mochilas"
  | "ropa-tejida"
  | "accesorios"
  | "turbantes"
  | "piezas-decorativas"
  | "crochet-macramer";

export type ProductCategory = {
  id: ProductCategoryId;
  slug: string;
  name: string;
  line: LineKey;
  description: string;
  pattern: string;
};

export type ProductImage = {
  id: string;
  url: string;
  alt: string;
  sortOrder: number;
};

export type Product = {
  id: string;
  slug: string;
  line: LineKey;
  categoryId: ProductCategoryId;
  name: string;
  description: string;
  materials: string[];
  priceCop: number;
  image: string | null;
  imageAlt: string;
  images: ProductImage[];
  status: "active" | "draft" | "archived";
};

export type InventoryItem = {
  productId: string;
  quantityAvailable: number;
  version: number;
  updatedAt: string;
};

export type ProductWithStock = Product & {
  stock: number;
  inStock: boolean;
};

export type CartLineInput = {
  productId: string;
  quantity: number;
};

export type CartItem = CartLineInput & {
  slug: string;
  name: string;
  image: string | null;
  priceCop: number;
  maxQuantity: number;
};

export type CheckoutDetails = {
  name: string;
  email: string;
  phone: string;
  address: string;
};

export type PaymentMethod = "card" | "bank-transfer" | "nequi";

export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PAYMENT_CONFIRMED"
  | "PAYMENT_FAILED"
  | "COMPLETED"
  | "CANCELLED";

export type OrderItem = CartLineInput & {
  name: string;
  unitPriceCop: number;
  lineTotalCop: number;
};

export type Order = {
  id: string;
  reference: string;
  items: OrderItem[];
  totalCop: number;
  currency: "COP";
  createdAt: string;
  status: OrderStatus;
  customer: CheckoutDetails;
  paymentMethod: PaymentMethod | null;
  provider: "wompi";
  providerTransactionId: string | null;
  providerStatus: string | null;
  providerPaymentMethod: string | null;
  paidAt: string | null;
  sellerNotifiedAt: string | null;
  expiresAt: string | null;
};

export type CartQuote = {
  lines: OrderItem[];
  totalCop: number;
};

export type CreatePendingOrderInput = {
  cart: CartLineInput[];
  customer: CheckoutDetails;
  paymentMethod: PaymentMethod;
  expiresAt: Date;
};

export type CheckoutInput = {
  cart: CartLineInput[];
  customer: CheckoutDetails;
  paymentMethod: PaymentMethod;
};

export type CheckoutFieldErrors = Partial<
  Record<keyof CheckoutDetails | "paymentMethod", string>
>;

export type CheckoutResult =
  | { ok: true; orderId: string; redirectUrl: string }
  | {
      ok: false;
      message: string;
      fieldErrors?: CheckoutFieldErrors;
    };
