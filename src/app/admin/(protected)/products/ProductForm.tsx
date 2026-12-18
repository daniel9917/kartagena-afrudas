"use client";

import { useActionState } from "react";
import { productCategories } from "@/lib/commerce/mock-data";
import { formatColors } from "@/lib/admin/validation";
import type { ProductActionState } from "@/lib/admin/products";

type ProductInitial = {
  id?: string;
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  materials: string[];
  availableColors: { name: string; hex: string }[];
  priceCop: number;
  stock: number;
  status: string;
  imageUrl?: string | null;
  imageAlt: string;
};

const empty: ProductInitial = {
  name: "", slug: "", categoryId: "bolsos-mochilas", description: "", materials: [],
  availableColors: [], priceCop: 0, stock: 0, status: "active", imageUrl: null, imageAlt: "",
};

export function ProductForm({
  action,
  initial,
  submitLabel,
}: {
  action: (prev: ProductActionState | null, formData: FormData) => Promise<ProductActionState>;
  initial?: Partial<ProductInitial>;
  submitLabel: string;
}) {
  const [state, formAction, isPending] = useActionState(action, null);
  const v = { ...empty, ...initial };
  const err = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="form-grid" style={{ marginTop: "1rem", maxWidth: 820 }}>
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
      <div className="field">
        <label htmlFor="availableColors">Colores (formato Nombre:#hex, separados por coma)</label>
        <input id="availableColors" name="availableColors" defaultValue={formatColors(v.availableColors)} placeholder="Terracota:#b55a2a, Crema:#f3e3d0" />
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
      <div className="field">
        <label htmlFor="image">Imagen del producto {v.imageUrl ? "(deja vacío para conservar la actual)" : ""}</label>
        <input id="image" name="image" type="file" accept="image/png,image/jpeg,image/webp,image/avif" />
        {v.imageUrl && <p className="field-hint">Imagen actual: {v.imageUrl}</p>}
        {err.image && <span className="field-error">{err.image}</span>}
      </div>
      <div className="field">
        <label htmlFor="imageAlt">Texto alternativo de imagen</label>
        <input id="imageAlt" name="imageAlt" defaultValue={v.imageAlt} />
      </div>
      <button type="submit" className="btn btn--primary" disabled={isPending}>
        {isPending ? "Guardando…" : submitLabel}
      </button>
    </form>
  );
}
