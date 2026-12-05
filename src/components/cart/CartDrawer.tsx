"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckoutForm } from "@/components/cart/CheckoutForm";
import { useCart } from "@/components/cart/CartProvider";
import { OrderCreatedDialog } from "@/components/cart/OrderCreatedDialog";
import { QuantityStepper } from "@/components/QuantityStepper";
import { formatCop } from "@/lib/format";

export function CartDrawer() {
  const {
    items,
    count,
    subtotalCop,
    isOpen,
    closeCart,
    setQuantity,
    removeItem,
  } = useCart();
  const [orderCreatedOpen, setOrderCreatedOpen] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const showOrderCreated = useCallback(() => setOrderCreatedOpen(true), []);
  const hideOrderCreated = useCallback(() => setOrderCreatedOpen(false), []);

  useEffect(() => {
    if (!isOpen) return;

    document.body.classList.add("cart-drawer-open");
    drawerRef.current
      ?.querySelector<HTMLElement>("button, a[href], input, select")
      ?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeCart();
        closeButtonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !drawerRef.current) return;

      const focusables = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled])',
        ),
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.classList.remove("cart-drawer-open");
    };
  }, [isOpen, closeCart]);

  return (
    <>
      {isOpen && (
        <div className="cart-layer">
          <button
            type="button"
            className="cart-overlay"
            aria-label="Cerrar carrito"
            onClick={closeCart}
          />
          <aside
            ref={drawerRef}
            className="cart-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Carrito de compras"
          >
            <div className="cart-drawer__header">
              <div>
                <p className="craft-note">Tu selección</p>
                <h2>Carrito</h2>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                className="cart-drawer__close"
                aria-label="Cerrar carrito"
                onClick={closeCart}
              >
                ×
              </button>
            </div>

            <p className="cart-drawer__count" aria-live="polite">
              {count} {count === 1 ? "producto" : "productos"}
            </p>

            {items.length === 0 ? (
              <p className="cart-drawer__empty">
                Todavía no agregas piezas. Explora Línea Creación para elegir las tuyas.
              </p>
            ) : (
              <>
                <ul className="cart-items">
                  {items.map((item) => (
                    <li className="cart-item" key={`${item.productId}-${item.color ?? ""}`}>
                      <div className="cart-item__media">
                        {item.image ? (
                          <Image
                            src={item.image}
                            alt=""
                            fill
                            sizes="80px"
                          />
                        ) : (
                          <span className="cart-item__pattern" aria-hidden="true" />
                        )}
                      </div>
                      <div className="cart-item__body">
                        <p className="cart-item__name">{item.name}</p>
                        <p className="cart-item__meta">
                          {item.color ? `${item.color} · ` : ""}
                          {formatCop(item.priceCop)}
                        </p>
                        <div className="cart-item__controls">
                          <QuantityStepper
                            value={item.quantity}
                            max={item.maxQuantity}
                            label={item.name}
                            onChange={(quantity) =>
                              setQuantity(item.productId, quantity)
                            }
                          />
                          <button
                            type="button"
                            className="cart-item__remove"
                            onClick={() => removeItem(item.productId, item.color)}
                          >
                            Quitar
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <p className="cart-drawer__subtotal">
                  Subtotal: <strong>{formatCop(subtotalCop)}</strong>
                </p>
                <CheckoutForm onSuccess={showOrderCreated} />
              </>
            )}
          </aside>
        </div>
      )}

      <OrderCreatedDialog open={orderCreatedOpen} onClose={hideOrderCreated} />
    </>
  );
}
