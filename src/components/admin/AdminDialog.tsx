"use client";

import { useEffect, useRef } from "react";

type Props = {
  open: boolean;
  title: string;
  message: string;
  onClose: () => void;
};

export function AdminDialog({ open, title, message, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="admin-dialog-layer" role="presentation">
      <button
        type="button"
        className="admin-dialog-overlay"
        aria-label="Cerrar"
        tabIndex={-1}
        onClick={onClose}
      />
      <div className="admin-dialog" role="dialog" aria-modal="true" aria-label={title}>
        <p className="eyebrow" style={{ marginBottom: ".35rem" }}>Aviso</p>
        <h2 className="h3" style={{ marginBottom: ".5rem" }}>{title}</h2>
        <p className="body-copy" style={{ marginBottom: "1.25rem" }}>{message}</p>
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button ref={closeRef} type="button" className="btn btn--primary" onClick={onClose}>
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
