"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";
import { QuantityStepper } from "@/components/QuantityStepper";
import { useCart } from "@/components/cart/CartProvider";
import type { ProductWithStock } from "@/lib/commerce/types";
import { formatCop } from "@/lib/format";

type ProductCardProps = {
  product: ProductWithStock;
  categoryName: string;
  pattern: string;
};

export function ProductCard({ product, categoryName, pattern }: ProductCardProps) {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [color, setColor] = useState(product.availableColors[0]?.name ?? "");
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (!justAdded) return;
    const timer = window.setTimeout(() => setJustAdded(false), 1400);
    return () => window.clearTimeout(timer);
  }, [justAdded]);

  return (
    <article className="product-card">
      <div
        className="product-card__media"
        style={{ "--pattern": `url("${pattern}")` } as CSSProperties}
      >
        {product.image ? (
          <Image
            src={product.image}
            alt={product.imageAlt}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          />
        ) : (
          <span
            className="product-card__pattern"
            role="img"
            aria-label={`Detalle textil para ${product.name}`}
          />
        )}
      </div>

      <div className="product-card__body">
        <p className="craft-note">{categoryName}</p>
        <h3>{product.name}</h3>
        <p className="product-card__description">{product.description}</p>
        <p className="product-card__materials">
          <strong>Materiales:</strong> {product.materials.join(", ")}
        </p>

        <div
          className="product-card__colors"
          role="group"
          aria-label={`Colores disponibles para ${product.name}`}
        >
          {product.availableColors.map((option) => (
            <button
              key={option.name}
              type="button"
              className="color-swatch"
              style={{ backgroundColor: option.hex }}
              aria-label={option.name}
              aria-pressed={color === option.name}
              title={option.name}
              onClick={() => setColor(option.name)}
            />
          ))}
        </div>

        <p className="product-card__stock">
          {product.inStock ? `${product.stock} disponibles` : "Agotado"}
        </p>
        <p className="product-card__price">{formatCop(product.priceCop)}</p>

        {product.inStock ? (
          <div className="product-card__actions">
            <QuantityStepper
              value={quantity}
              max={product.stock}
              label={product.name}
              onChange={setQuantity}
            />
            <button
              type="button"
              className="btn btn--primary btn--block"
              aria-label={`Agregar ${quantity} ${product.name} al carrito`}
              onClick={() => {
                addItem(product, quantity, color || undefined);
                setJustAdded(true);
              }}
            >
              {justAdded ? "Agregado ✓" : "Agregar al carrito"}
            </button>
            <p className="product-card__feedback" aria-live="polite">
              {justAdded ? "Producto agregado. Abre el carrito cuando quieras." : ""}
            </p>
          </div>
        ) : (
          <button type="button" className="btn btn--secondary btn--block" disabled>
            Agotado
          </button>
        )}
      </div>
    </article>
  );
}
