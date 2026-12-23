"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";
import { ProductGalleryDialog } from "@/components/products/ProductGalleryDialog";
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
  const [justAdded, setJustAdded] = useState(false);
  const [open, setOpen] = useState(false);
  const imageCount = product.images.length > 0 ? product.images.length : 1;

  useEffect(() => {
    if (!justAdded) return;
    const timer = window.setTimeout(() => setJustAdded(false), 1400);
    return () => window.clearTimeout(timer);
  }, [justAdded]);

  return (
    <article className="product-card">
      <button
        type="button"
        className="product-card__media-button"
        aria-label={`Ver fotos de ${product.name}`}
        onClick={() => setOpen(true)}
      >
        <div
          className="product-card__media"
          style={{ "--pattern": `url("${pattern}")` } as CSSProperties}
        >
          <Image
            src={product.image || "/assets/img/image-fallback.svg"}
            alt={product.imageAlt || product.name}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            unoptimized
          />
          {imageCount > 1 && <span className="product-card__photo-count">{imageCount} fotos</span>}
        </div>
      </button>

      <div className="product-card__body">
        <p className="craft-note">{categoryName}</p>
        <button type="button" className="product-card__title-btn" onClick={() => setOpen(true)}>
          <h3>{product.name}</h3>
        </button>
        <p className="product-card__description">{product.description}</p>
        <p className="product-card__materials">
          <strong>Materiales:</strong> {product.materials.join(", ")}
        </p>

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
                addItem(product, quantity);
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
      <ProductGalleryDialog
        open={open}
        product={product}
        categoryName={categoryName}
        onClose={() => setOpen(false)}
      />
    </article>
  );
}
