export type LineKey = "creacion";

export type ProductCategoryId =
  | "bolsos-mochilas"
  | "ropa-tejida"
  | "accesorios"
  | "turbantes"
  | "piezas-decorativas"
  | "crochet-macramer";

export type ColorOption = {
  name: string;
  hex: string;
};

export type ProductCategory = {
  id: ProductCategoryId;
  slug: string;
  name: string;
  line: LineKey;
  description: string;
  pattern: string;
};

export type Product = {
  id: string;
  slug: string;
  line: LineKey;
  categoryId: ProductCategoryId;
  name: string;
  description: string;
  materials: string[];
  availableColors: ColorOption[];
  priceCop: number;
  image: string | null;
  imageAlt: string;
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
  color?: string;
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

export type PaymentMethod = "card" | "bank-transfer";

export type PaymentIntentInput = {
  amountCop: number;
  currency: "COP";
  method: PaymentMethod;
  customer: CheckoutDetails;
  cart: CartLineInput[];
};

export type PaymentResult = {
  status: "succeeded";
  providerReference: string;
  redirectUrl?: string;
};

export type OrderItem = CartLineInput & {
  name: string;
  unitPriceCop: number;
};

export type Order = {
  id: string;
  items: OrderItem[];
  totalCop: number;
  createdAt: string;
  status: "confirmed";
  customer: CheckoutDetails;
  paymentMethod: PaymentMethod;
  paymentReference: string;
};

export type CartQuote = {
  lines: OrderItem[];
  totalCop: number;
};

export type CreateOrderInput = {
  lines: OrderItem[];
  customer: CheckoutDetails;
  paymentMethod: PaymentMethod;
  paymentReference: string;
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
  | { ok: true; orderId: string; message: "order created" }
  | {
      ok: false;
      message: string;
      fieldErrors?: CheckoutFieldErrors;
    };
