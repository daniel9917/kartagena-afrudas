"use client";

import { useActionState, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { productCategories } from "@/lib/commerce/mock-data";
import type { ProductActionState } from "@/lib/admin/products";
import { AdminDialog } from "@/components/admin/AdminDialog";

type ProductInitial = {
  id?: string;
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  materials: string[];
  priceCop: number;
  stock: number;
  status: string;
  imageUrl?: string | null;
  imageAlt: string;
};

const empty: ProductInitial = {
  name: "", slug: "", categoryId: "bolsos-mochilas", description: "", materials: [],
  priceCop: 0, stock: 0, status: "active", imageUrl: null, imageAlt: "",
};

const DEFAULT_IMAGE_FALLBACK = "/assets/img/image-fallback.svg";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_MB = 5;
const MAX_IMAGES = 5;

function imageSizeMessage(file: File) {
  const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
  return `La imagen "${file.name}" pesa ${sizeMb} MB y supera el límite de ${MAX_IMAGE_MB} MB. Elige una imagen más liviana (máximo ${MAX_IMAGE_MB} MB).`;
}

function isImageErrorMessage(message: string) {
  const m = message.toLowerCase();
  return m.includes("imagen") || m.includes("mb") || m.includes("jpg") || m.includes("png") || m.includes("webp") || m.includes("avif");
}

export function ProductForm({
  action,
  initial,
  submitLabel,
  showImageManager = false,
}: {
  action: (prev: ProductActionState | null, formData: FormData) => Promise<ProductActionState>;
  initial?: Partial<ProductInitial>;
  submitLabel: string;
  showImageManager?: boolean;
}) {
  const [state, formAction, isPending] = useActionState(action, null);
  const [dialog, setDialog] = useState<{ title: string; message: string } | null>(null);
  const [previews, setPreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastHandledMessageRef = useRef<string | null>(null);
  const v = { ...empty, ...initial };
  const err = state?.fieldErrors ?? {};

  useEffect(() => {
    if (!state || state.ok) return;
    const key = `${state.message}|${state.fieldErrors?.image ?? ""}`;
    if (lastHandledMessageRef.current === key) return;
    if (state.fieldErrors?.image || isImageErrorMessage(state.message)) {
      lastHandledMessageRef.current = key;
      setDialog({ title: "No se pudo cargar la imagen", message: state.fieldErrors?.image ?? state.message });
    }
  }, [state]);

  useEffect(() => () => {
    previews.forEach((url) => URL.revokeObjectURL(url));
  }, [previews]);

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    previews.forEach((url) => URL.revokeObjectURL(url));
    if (files.length === 0) {
      setPreviews([]);
      return;
    }
    if (files.length > MAX_IMAGES) {
      event.target.value = "";
      setPreviews([]);
      setDialog({ title: "Demasiadas imágenes", message: `Puedes seleccionar máximo ${MAX_IMAGES} imágenes.` });
      return;
    }
    const tooBig = files.find((file) => file.size > MAX_IMAGE_BYTES);
    if (tooBig) {
      event.target.value = "";
      setPreviews([]);
      setDialog({ title: "Imagen demasiado grande", message: imageSizeMessage(tooBig) });
      return;
    }
    setPreviews(files.map((file) => URL.createObjectURL(file)));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const files = Array.from(fileInputRef.current?.files ?? []);
    if (files.length > MAX_IMAGES) {
      event.preventDefault();
      fileInputRef.current!.value = "";
      previews.forEach((url) => URL.revokeObjectURL(url));
      setPreviews([]);
      setDialog({ title: "Demasiadas imágenes", message: `Puedes seleccionar máximo ${MAX_IMAGES} imágenes.` });
      return;
    }
    const tooBig = files.find((file) => file.size > MAX_IMAGE_BYTES);
    if (tooBig) {
      event.preventDefault();
      fileInputRef.current!.value = "";
      previews.forEach((url) => URL.revokeObjectURL(url));
      setPreviews([]);
      setDialog({ title: "Imagen demasiado grande", message: imageSizeMessage(tooBig) });
    }
  }

  return (
    <>
      <form action={formAction} onSubmit={handleSubmit} className="form-grid" style={{ marginTop: "1rem" }}>
        {state && !state.ok && <p className="checkout-error" role="alert">{state.message}</p>}
        <div className="form-grid form-grid--two">
          <div className="field">
            <label htmlFor="name">Nombre</label>
            <input id="name" name="name" defaultValue={v.name} required />
            {err.name && <span className="field-error">{err.name}</span>}
          </div>
          <div className="field">
            <label htmlFor="slug">Slug</label>
            <input id="slug" name="slug" defaultValue={v.slug} placeholder="auto-desde-nombre" />
            {err.slug && <span className="field-error">{err.slug}</span>}
          </div>
        </div>
        <div className="form-grid form-grid--two">
          <div className="field">
            <label htmlFor="categoryId">Categoría</label>
            <select id="categoryId" name="categoryId" defaultValue={v.categoryId}>
              {productCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {err.categoryId && <span className="field-error">{err.categoryId}</span>}
          </div>
          <div className="field">
            <label htmlFor="status">Estado</label>
            <select id="status" name="status" defaultValue={v.status}>
              <option value="active">Activo</option>
              <option value="draft">Borrador</option>
              <option value="archived">Archivado</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label htmlFor="description">Descripción</label>
          <textarea id="description" name="description" rows={4} defaultValue={v.description} required />
          {err.description && <span className="field-error">{err.description}</span>}
        </div>
        <div className="field">
          <label htmlFor="materials">Materiales (separados por coma)</label>
          <input id="materials" name="materials" defaultValue={v.materials.join(", ")} required />
          {err.materials && <span className="field-error">{err.materials}</span>}
        </div>
        <div className="form-grid form-grid--two">
          <div className="field">
            <label htmlFor="priceCop">Precio (COP)</label>
            <input id="priceCop" name="priceCop" type="number" min="1" step="1" defaultValue={v.priceCop || ""} required />
            {err.priceCop && <span className="field-error">{err.priceCop}</span>}
          </div>
          <div className="field">
            <label htmlFor="stock">Stock disponible</label>
            <input id="stock" name="stock" type="number" min="0" step="1" defaultValue={v.stock} required />
            {err.stock && <span className="field-error">{err.stock}</span>}
          </div>
        </div>
        {!showImageManager && (
          <div className="field">
            <label htmlFor="images">Imágenes del producto {v.imageUrl ? "(puedes seleccionar nuevas al crear)" : ""}</label>
            {previews.length > 0 ? (
              <div className="product-form-previews">
                {previews.map((src, index) => (
                  <div className="product-form-preview" key={src}>
                    <img src={src} alt={`Vista previa ${index + 1}`} className="product-form-preview__img" />
                    {index === 0 && <span className="product-form-preview__badge">Principal</span>}
                  </div>
                ))}
              </div>
            ) : v.imageUrl ? (
              <div className="product-form-preview">
                <img
                  src={v.imageUrl || DEFAULT_IMAGE_FALLBACK}
                  alt={v.imageAlt || v.name || "Imagen del producto"}
                  className="product-form-preview__img"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (img.src.endsWith(DEFAULT_IMAGE_FALLBACK)) return;
                    img.src = DEFAULT_IMAGE_FALLBACK;
                  }}
                />
              </div>
            ) : null}
            <input
              ref={fileInputRef}
              id="images"
              name="images"
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,image/avif"
              onChange={handleImageChange}
            />
            <span className="field-hint">Hasta {MAX_IMAGES} imágenes. JPG, PNG, WEBP o AVIF. Máximo 5 MB por imagen. La primera será la principal.</span>
            {err.image && <span className="field-error">{err.image}</span>}
          </div>
        )}
        <div className="field">
          <label htmlFor="imageAlt">Texto alternativo de imagen</label>
          <input id="imageAlt" name="imageAlt" defaultValue={v.imageAlt} />
          <span className="field-hint">Se usa como texto base para las imágenes del producto.</span>
        </div>
        <button type="submit" className="btn btn--primary" disabled={isPending}>
          {isPending ? "Guardando…" : submitLabel}
        </button>
      </form>
      <AdminDialog
        open={dialog !== null}
        title={dialog?.title ?? ""}
        message={dialog?.message ?? ""}
        onClose={() => setDialog(null)}
      />
    </>
  );
}
