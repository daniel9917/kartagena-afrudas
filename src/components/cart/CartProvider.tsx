"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { CartItem, ProductWithStock } from "@/lib/commerce/types";

const STORAGE_KEY = "ka-cart-v1";

type CartContextValue = {
  items: CartItem[];
  count: number;
  subtotalCop: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: ProductWithStock, quantity: number, color?: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string, color?: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.productId === "string" &&
    typeof item.slug === "string" &&
    typeof item.name === "string" &&
    Number.isInteger(item.priceCop) &&
    Number.isInteger(item.maxQuantity) &&
    Number.isInteger(item.quantity) &&
    (item.image === null || typeof item.image === "string") &&
    (item.color === undefined || typeof item.color === "string")
  );
}

function readStoredCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isCartItem).map((item) => ({
      ...item,
      quantity: Math.max(1, Math.min(item.quantity, item.maxQuantity)),
    }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    setItems(readStoredCart());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const addItem = useCallback(
    (product: ProductWithStock, quantity: number, color?: string) => {
      if (!product.inStock) return;
      const safeQuantity = Math.max(1, Math.min(quantity, product.stock));

      setItems((current) => {
        const index = current.findIndex(
          (item) => item.productId === product.id && item.color === color,
        );
        if (index === -1) {
          return [
            ...current,
            {
              productId: product.id,
              slug: product.slug,
              name: product.name,
              image: product.image,
              priceCop: product.priceCop,
              maxQuantity: product.stock,
              quantity: safeQuantity,
              color,
            },
          ];
        }

        return current.map((item, itemIndex) =>
          itemIndex === index
            ? {
                ...item,
                maxQuantity: product.stock,
                quantity: Math.min(item.quantity + safeQuantity, product.stock),
              }
            : item,
        );
      });
    },
    [],
  );

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setItems((current) =>
      current.map((item) =>
        item.productId === productId
          ? {
              ...item,
              quantity: Math.max(1, Math.min(quantity, item.maxQuantity)),
            }
          : item,
      ),
    );
  }, []);

  const removeItem = useCallback((productId: string, color?: string) => {
    setItems((current) =>
      current.filter(
        (item) => !(item.productId === productId && item.color === color),
      ),
    );
  }, []);

  const clear = useCallback(() => {
    setItems([]);
  }, []);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((total, item) => total + item.quantity, 0),
      subtotalCop: items.reduce(
        (total, item) => total + item.priceCop * item.quantity,
        0,
      ),
      isOpen,
      openCart,
      closeCart,
      addItem,
      setQuantity,
      removeItem,
      clear,
    }),
    [
      items,
      isOpen,
      openCart,
      closeCart,
      addItem,
      setQuantity,
      removeItem,
      clear,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }
  return context;
}
