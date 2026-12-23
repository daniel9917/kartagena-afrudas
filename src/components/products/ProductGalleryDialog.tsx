"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type TouchEvent } from "react";
import { createPortal } from "react-dom";
import { QuantityStepper } from "@/components/QuantityStepper";
import { useCart } from "@/components/cart/CartProvider";
import type { ProductWithStock } from "@/lib/commerce/types";
import { formatCop } from "@/lib/format";

type Props = {
  open: boolean;
  product: ProductWithStock;
  categoryName: string;
  onClose: () => void;
};

const FALLBACK = "/assets/img/image-fallback.svg";

function getImages(product: ProductWithStock) {
  if (product.images.length > 0) {
    return product.images
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((image) => ({ src: image.url, alt: image.alt || product.name }));
  }
  return [{ src: product.image || FALLBACK, alt: product.imageAlt || product.name }];
}

export function ProductGalleryDialog({ open, product, categoryName, onClose }: Props) {
  const { addItem } = useCart();
  const [index, setIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [mounted, setMounted] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchStartX = useRef<number | null>(null);
  const titleId = useId();
  const images = getImages(product);
  const safeIndex = Math.min(index, Math.max(images.length - 1, 0));
  const current = images[safeIndex];

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    setIndex(0);
    setQuantity(1);
    closeRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open, product.id]);

  useEffect(() => {
    if (!justAdded) return;
    const timer = window.setTimeout(() => setJustAdded(false), 1400);
    return () => window.clearTimeout(timer);
  }, [justAdded]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (images.length < 2) return;
      if (event.key === "ArrowLeft") setIndex((i) => (i - 1 + images.length) % images.length);
      if (event.key === "ArrowRight") setIndex((i) => (i + 1) % images.length);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, images.length, onClose]);

  if (!open || !mounted) return null;

  const showNav = images.length > 1;
  const goPrev = () => setIndex((i) => (i - 1 + images.length) % images.length);
  const goNext = () => setIndex((i) => (i + 1) % images.length);

  function onTouchStart(event: TouchEvent<HTMLDivElement>) {
    touchStartX.current = event.touches[0]?.clientX ?? null;
  }
  function onTouchEnd(event: TouchEvent<HTMLDivElement>) {
    if (touchStartX.current === null || images.length < 2) return;
    const delta = (event.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta > 0) goPrev();
    else goNext();
  }

  return createPortal(
    <div className="product-dialog-layer" role="presentation">
      <button type="button" className="product-dialog-overlay" aria-label="Cerrar galería" onClick={onClose} />
      <div className="product-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="product-dialog__header">
          <div>
            <p className="eyebrow">{categoryName}</p>
            <h2 className="h3" id={titleId} style={{ margin: 0 }}>{product.name}</h2>
          </div>
          <button ref={closeRef} type="button" className="product-dialog__close" aria-label="Cerrar" onClick={onClose}>×</button>
        </div>

        <div className="product-dialog__layout">
          <div className="product-gallery">
            <div className="product-gallery__stage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
              <Image
                src={current.src || FALLBACK}
                alt={current.alt}
                fill
                sizes="(min-width: 900px) 55vw, 100vw"
                className="product-gallery__image"
                unoptimized
              />
              {showNav && (
                <>
                  <button type="button" className="product-gallery__nav product-gallery__nav--prev" aria-label="Imagen anterior" onClick={goPrev}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
                  </button>
                  <button type="button" className="product-gallery__nav product-gallery__nav--next" aria-label="Imagen siguiente" onClick={goNext}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
                  </button>
                </>
              )}
            </div>
            {showNav && (
              <div className="product-gallery__controls">
                <p className="product-gallery__counter" aria-live="polite">{safeIndex + 1} / {images.length}</p>
                <div className="product-gallery__dots" aria-label="Seleccionar imagen">
                  {images.map((image, i) => (
                    <button
                      key={`${image.src}-${i}`}
                      type="button"
                      className={`product-gallery__dot${i === safeIndex ? " is-active" : ""}`}
                      aria-label={`Ver imagen ${i + 1}`}
                      aria-pressed={i === safeIndex}
                      onClick={() => setIndex(i)}
                    />
                  ))}
                </div>
              </div>
            )}
            {showNav && (
              <div className="product-gallery__thumbs">
                {images.map((image, i) => (
                  <button
                    key={`${image.src}-thumb-${i}`}
                    type="button"
                    className={`product-gallery__thumb${i === safeIndex ? " is-active" : ""}`}
                    aria-label={`Ver imagen ${i + 1}`}
                    aria-pressed={i === safeIndex}
                    onClick={() => setIndex(i)}
                  >
                    <Image src={image.src || FALLBACK} alt="" fill sizes="72px" className="product-gallery__thumb-img" unoptimized />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="product-dialog__details">
            <p className="product-card__description">{product.description}</p>
            <p className="product-card__materials"><strong>Materiales:</strong> {product.materials.join(", ")}</p>
            <p className="product-card__stock">{product.inStock ? `${product.stock} disponibles` : "Agotado"}</p>
            <p className="product-card__price">{formatCop(product.priceCop)}</p>
            {product.inStock ? (
              <div className="product-card__actions">
                <QuantityStepper value={quantity} max={product.stock} label={product.name} onChange={setQuantity} />
                <button
                  type="button"
                  className="btn btn--primary btn--block"
                  aria-label={`Agregar ${quantity} ${product.name} al carrito`}
                  onClick={() => { addItem(product, quantity); setJustAdded(true); }}
                >
                  {justAdded ? "Agregado ✓" : "Agregar al carrito"}
                </button>
                <p className="product-card__feedback" aria-live="polite">
                  {justAdded ? "Producto agregado. Abre el carrito cuando quieras." : ""}
                </p>
              </div>
            ) : (
              <button type="button" className="btn btn--secondary btn--block" disabled>Agotado</button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
