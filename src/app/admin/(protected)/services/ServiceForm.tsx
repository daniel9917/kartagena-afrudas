"use client";

import { useActionState, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import type { ServiceActionState } from "@/lib/admin/services";
import { AdminDialog } from "@/components/admin/AdminDialog";

type ServiceInitial = {
  title: string;
  shortDescription: string;
  imageAlt: string;
};

type PickedFile = { id: string; file: File; preview: string };
const empty: ServiceInitial = { title: "", shortDescription: "", imageAlt: "" };
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGES = 20;

function syncInputFiles(input: HTMLInputElement | null, files: File[]) {
  if (!input) return;
  const dt = new DataTransfer();
  files.forEach((file) => dt.items.add(file));
  input.files = dt.files;
}

export function ServiceForm({
  action,
  initial,
  submitLabel,
  showImageManager = false,
}: {
  action: (prev: ServiceActionState | null, formData: FormData) => Promise<ServiceActionState>;
  initial?: Partial<ServiceInitial>;
  submitLabel: string;
  showImageManager?: boolean;
}) {
  const [state, formAction, isPending] = useActionState(action, null);
  const [dialog, setDialog] = useState<{ title: string; message: string } | null>(null);
  const [picked, setPicked] = useState<PickedFile[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const v = { ...empty, ...initial };
  const err = state?.fieldErrors ?? {};

  useEffect(() => () => { picked.forEach((p) => URL.revokeObjectURL(p.preview)); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function onImagesChange(event: ChangeEvent<HTMLInputElement>) {
    const incoming = Array.from(event.target.files ?? []);
    if (incoming.length === 0) return;
    const available = MAX_IMAGES - picked.length;
    const accepted: PickedFile[] = [];
    for (const file of incoming) {
      if (accepted.length >= Math.max(0, available)) break;
      if (file.size > MAX_IMAGE_BYTES) {
        setDialog({ title: "Imagen demasiado grande", message: `La imagen "${file.name}" supera el límite de 5 MB.` });
        continue;
      }
      accepted.push({ id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`, file, preview: URL.createObjectURL(file) });
    }
    if (incoming.length > available) {
      setDialog({ title: "Demasiadas imágenes", message: `Puedes seleccionar máximo ${MAX_IMAGES} imágenes.` });
    }
    const next = [...picked, ...accepted];
    setPicked(next);
    syncInputFiles(fileRef.current, next.map((p) => p.file));
  }

  function removePicked(id: string) {
    const next = picked.filter((p) => p.id !== id);
    const removed = picked.find((p) => p.id === id);
    if (removed) URL.revokeObjectURL(removed.preview);
    setPicked(next);
    syncInputFiles(fileRef.current, next.map((p) => p.file));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const files = Array.from(fileRef.current?.files ?? []);
    const tooBig = files.find((file) => file.size > MAX_IMAGE_BYTES);
    if (files.length > MAX_IMAGES || tooBig) {
      event.preventDefault();
      setDialog({
        title: tooBig ? "Imagen demasiado grande" : "Demasiadas imágenes",
        message: tooBig ? `La imagen "${tooBig.name}" supera el límite de 5 MB.` : `Puedes seleccionar máximo ${MAX_IMAGES} imágenes.`,
      });
    }
  }

  return (
    <>
      <form action={formAction} onSubmit={onSubmit} className="form-grid" style={{ marginTop: "1rem" }}>
        {state && !state.ok && <p className="checkout-error" role="alert">{state.message}</p>}
        {state?.ok && <p className="form-success" role="status">{state.message}</p>}
        <div className="field">
          <label htmlFor="title">Nombre del servicio</label>
          <input id="title" name="title" defaultValue={v.title} required />
          {err.title && <span className="field-error">{err.title}</span>}
        </div>
        <div className="field">
          <label htmlFor="shortDescription">Descripción corta</label>
          <textarea id="shortDescription" name="shortDescription" rows={4} defaultValue={v.shortDescription} required />
          {err.shortDescription && <span className="field-error">{err.shortDescription}</span>}
        </div>
        <div className="field">
          <label htmlFor="imageAlt">Texto alternativo de imagen</label>
          <input id="imageAlt" name="imageAlt" defaultValue={v.imageAlt} placeholder="Opcional" />
        </div>
        {!showImageManager && (
          <div className="field">
            <label htmlFor="images">Imágenes del servicio (opcional)</label>
            <input ref={fileRef} id="images" name="images" type="file" multiple accept="image/png,image/jpeg,image/webp,image/avif" onChange={onImagesChange} />
            <span className="field-hint">Hasta {MAX_IMAGES} imágenes. JPG, PNG, WEBP o AVIF. Máximo 5 MB por imagen. Puedes seleccionar varias y quitar alguna antes de guardar.</span>
            {picked.length > 0 && (
              <div className="admin-upload-list" aria-label="Imágenes seleccionadas">
                {picked.map((item, index) => (
                  <div key={item.id} className="admin-upload-list__item">
                    <img src={item.preview} alt="" className="admin-upload-list__thumb" />
                    <div className="admin-upload-list__meta">
                      <span className="admin-upload-list__name">{item.file.name}</span>
                      <span className="admin-upload-list__size">{(item.file.size / (1024 * 1024)).toFixed(2)} MB{index === 0 ? " · Principal" : ""}</span>
                    </div>
                    <button type="button" className="admin-icon-btn admin-icon-btn--danger" aria-label={`Quitar ${item.file.name}`} onClick={() => removePicked(item.id)}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
            {err.image && <span className="field-error">{err.image}</span>}
          </div>
        )}
        <button type="submit" className="btn btn--primary" disabled={isPending}>{isPending ? "Guardando…" : submitLabel}</button>
      </form>
      <AdminDialog open={dialog !== null} title={dialog?.title ?? ""} message={dialog?.message ?? ""} onClose={() => setDialog(null)} />
    </>
  );
}
