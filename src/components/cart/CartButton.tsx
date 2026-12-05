"use client";

import { useCart } from "@/components/cart/CartProvider";

export function CartButton() {
  const { count, openCart } = useCart();

  return (
    <button type="button" className="cart-button" onClick={openCart}>
      <span className="cart-button__label">Carrito</span>
      <span className="cart-button__count" aria-label={`${count} productos`}>
        {count}
      </span>
    </button>
  );
}
