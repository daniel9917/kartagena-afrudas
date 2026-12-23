"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { AdminDialog } from "@/components/admin/AdminDialog";
import {
  addProductImagesAction,
  deleteProductImageAction,
  reorderProductImagesAction,
  type ProductImageActionState,
} from "@/lib/admin/product-images";

export type ProductImageItem = { id: string; url: string; alt: string; sortOrder: number };

const MAX_IMAGES = 5;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
type PickedFile = { id: string; file: File; preview: string };

function syncInputFiles(input: HTMLInputElement | null, files: File[]) {
  if (!input) return;
  const dt = new DataTransfer();
  files.forEach((file) => dt.items.add(file));
  input.files = dt.files;
}

export function ProductImagesManager({
  productId,
  productName,
  initialImages,
}: {
  productId: string;
  productName: string;
  initialImages: ProductImageItem[];
}) {
  const [images, setImages] = useState(initialImages);
  const [savedImages, setSavedImages] = useState(initialImages);
  const [message, setMessage] = useState<ProductImageActionState | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [addState, addAction, addPending] = useActionState(addProductImagesAction.bind(null, productId), null);
  const [picked, setPicked] = useState<PickedFile[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const dirty = JSON.stringify(images.map((i) => i.id)) !== JSON.stringify(savedImages.map((i) => i.id));

  useEffect(() => { setImages(initialImages); setSavedImages(initialImages); }, [initialImages]);
  useEffect(() => {
    if (addState) setMessage(addState);
    if (addState?.ok) {
      picked.forEach((p) => URL.revokeObjectURL(p.preview));
      setPicked([]);
      if (inputRef.current) inputRef.current.value = "";
    }
  }, [addState]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { picked.forEach((p) => URL.revokeObjectURL(p.preview)); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function move(id: string, direction: -1 | 1) {
    setImages((current) => {
      const index = current.findIndex((item) => item.id === id);
      const next = index + direction;
      if (index < 0 || next < 0 || next >= current.length) return current;
      const copy = [...current];
      const [item] = copy.splice(index, 1);
      copy.splice(next, 0, item);
      return copy.map((image, i) => ({ ...image, sortOrder: i }));
    });
  }

  function onDrop(targetId: string) {
    if (!draggingId || draggingId === targetId) return;
    setImages((current) => {
      const from = current.findIndex((item) => item.id === draggingId);
      const to = current.findIndex((item) => item.id === targetId);
      if (from < 0 || to < 0) return current;
      const copy = [...current];
      const [item] = copy.splice(from, 1);
      copy.splice(to, 0, item);
      return copy.map((image, i) => ({ ...image, sortOrder: i }));
    });
    setDraggingId(null);
  }

  function saveOrder() {
    startTransition(async () => {
      const result = await reorderProductImagesAction(productId, images.map((image) => image.id));
      setMessage(result);
      if (result.ok) setSavedImages(images);
    });
  }

  function confirmDelete() {
    if (!confirmId) return;
    startTransition(async () => {
      const result = await deleteProductImageAction(productId, confirmId);
      setMessage(result);
      if (result.ok) {
        setImages((current) => current.filter((image) => image.id !== confirmId).map((image, i) => ({ ...image, sortOrder: i })));
        setSavedImages((current) => current.filter((image) => image.id !== confirmId).map((image, i) => ({ ...image, sortOrder: i })));
      }
      setConfirmId(null);
    });
  }

  function onPickFiles(files: FileList | null) {
    const incoming = Array.from(files ?? []);
    if (incoming.length === 0) return;
    const available = MAX_IMAGES - images.length - picked.length;
    if (available <= 0) { setMessage({ ok: false, message: `Máximo ${MAX_IMAGES} imágenes por producto.` }); if (inputRef.current) inputRef.current.value = ""; return; }
    const accepted: PickedFile[] = [];
    for (const file of incoming) {
      if (accepted.length >= available) break;
      if (file.size > MAX_IMAGE_BYTES) { setMessage({ ok: false, message: `La imagen "${file.name}" supera 5 MB.` }); continue; }
      accepted.push({ id: `${file.name}-${file.size}-${file.lastModified}-${Math.random()}`, file, preview: URL.createObjectURL(file) });
    }
    const next = [...picked, ...accepted];
    setPicked(next);
    syncInputFiles(inputRef.current, next.map((p) => p.file));
  }
  function removePicked(id: string) {
    const next = picked.filter((p) => p.id !== id);
    const removed = picked.find((p) => p.id === id);
    if (removed) URL.revokeObjectURL(removed.preview);
    setPicked(next);
    syncInputFiles(inputRef.current, next.map((p) => p.file));
  }
  function validateBeforeUpload(formData: FormData): boolean {
    const files = formData.getAll("images").filter((v): v is File => v instanceof File && v.size > 0);
    if (files.length === 0) { setMessage({ ok: false, message: "Selecciona al menos una imagen." }); return false; }
    if (images.length + files.length > MAX_IMAGES) { setMessage({ ok: false, message: `Máximo ${MAX_IMAGES} imágenes por producto.` }); return false; }
    const tooBig = files.find((file) => file.size > MAX_IMAGE_BYTES);
    if (tooBig) { setMessage({ ok: false, message: `La imagen "${tooBig.name}" supera 5 MB.` }); return false; }
    return true;
  }

  const remaining = MAX_IMAGES - images.length - picked.length;

  return (
    <section className="admin-card admin-images" aria-labelledby="product-images-title">
      <div className="admin-images__header">
        <div>
          <p className="eyebrow">Galería</p>
          <h2 className="h3" id="product-images-title">Imágenes del producto</h2>
          <p className="body-copy" style={{ marginBottom: 0 }}>
            Hasta {MAX_IMAGES} imágenes. La primera es la imagen principal del catálogo. Arrastra para ordenar o usa las flechas.
          </p>
        </div>
        <p className="admin-images__count">{images.length}/{MAX_IMAGES}</p>
      </div>

      {message && <p className={message.ok ? "form-success" : "checkout-error"} role="status">{message.message}</p>}

      <div className="admin-images__grid">
        {images.map((image, index) => (
          <article
            key={image.id}
            className={`admin-images__item${draggingId === image.id ? " is-dragging" : ""}`}
            draggable
            onDragStart={() => setDraggingId(image.id)}
            onDragOver={(e) => { e.preventDefault(); }}
            onDrop={() => onDrop(image.id)}
            onDragEnd={() => setDraggingId(null)}
          >
            <div className="admin-images__thumb-wrap">
              <img src={image.url} alt={image.alt || productName} className="admin-images__thumb" loading="lazy" />
              {index === 0 && <span className="admin-images__badge">Principal</span>}
              <span className="admin-images__order">{index + 1}</span>
            </div>
            <div className="admin-images__actions">
              <button type="button" className="admin-icon-btn" aria-label={`Mover imagen ${index + 1} a la izquierda`} title="Mover izquierda" disabled={index === 0 || isPending} onClick={() => move(image.id, -1)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
              </button>
              <button type="button" className="admin-icon-btn" aria-label={`Mover imagen ${index + 1} a la derecha`} title="Mover derecha" disabled={index === images.length - 1 || isPending} onClick={() => move(image.id, 1)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
              </button>
              <button type="button" className="admin-icon-btn admin-icon-btn--danger" aria-label={`Eliminar imagen ${index + 1}`} title="Eliminar imagen" disabled={isPending} onClick={() => setConfirmId(image.id)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>
              </button>
            </div>
          </article>
        ))}
        {images.length === 0 && <p className="catalog-empty admin-images__empty">Este producto no tiene imágenes. Agrega hasta {MAX_IMAGES}.</p>}
      </div>

      <div className="admin-images__footer">
        <form action={addAction} className="admin-images__upload" onSubmit={(e) => { const fd = new FormData(e.currentTarget); if (!validateBeforeUpload(fd)) e.preventDefault(); }}>
          <label className="field" style={{ margin: 0 }}>
            <span className="admin-images__upload-label">Agregar imágenes ({Math.max(0, remaining)} disponible{remaining === 1 ? "" : "s"})</span>
            <input ref={inputRef} name="images" type="file" multiple accept="image/png,image/jpeg,image/webp,image/avif" disabled={images.length + picked.length >= MAX_IMAGES || addPending} onChange={(e) => onPickFiles(e.target.files)} />
            <span className="field-hint">Puedes seleccionar varias imágenes a la vez.</span>
          </label>
          {picked.length > 0 && (
            <div className="admin-upload-list" aria-label="Imágenes seleccionadas">
              {picked.map((item, index) => (
                <div key={item.id} className="admin-upload-list__item">
                  <img src={item.preview} alt="" className="admin-upload-list__thumb" />
                  <div className="admin-upload-list__meta">
                    <span className="admin-upload-list__name">{item.file.name}</span>
                    <span className="admin-upload-list__size">{(item.file.size / (1024 * 1024)).toFixed(2)} MB{index === 0 && images.length === 0 ? " · Principal" : ""}</span>
                  </div>
                  <button type="button" className="admin-icon-btn admin-icon-btn--danger" aria-label={`Quitar ${item.file.name}`} onClick={() => removePicked(item.id)}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
                  </button>
                </div>
              ))}
            </div>
          )}
          <button type="submit" className="btn btn--secondary btn--sm" disabled={picked.length === 0 || addPending}>{addPending ? "Subiendo…" : `Subir ${picked.length || ""} imagen${picked.length === 1 ? "" : "es"}`.trim()}</button>
        </form>
        <button type="button" className="btn btn--primary btn--sm" disabled={!dirty || isPending} onClick={saveOrder}>{isPending ? "Guardando…" : "Guardar orden"}</button>
      </div>

      <AdminDialog
        open={confirmId !== null}
        title="Eliminar imagen"
        message="Vas a eliminar esta imagen del producto. Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        pending={isPending}
        onConfirm={confirmDelete}
        onClose={() => { if (!isPending) setConfirmId(null); }}
      />
    </section>
  );
}
