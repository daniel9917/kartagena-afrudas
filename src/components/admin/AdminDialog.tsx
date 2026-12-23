"use client";

import { useEffect, useId, useRef } from "react";

type Props = {
  open: boolean;
  title: string;
  message: string;
  onClose: () => void;
  confirmLabel?: string;
  onConfirm?: () => void;
  pending?: boolean;
  error?: string | null;
};

export function AdminDialog({
  open,
  title,
  message,
  onClose,
  confirmLabel,
  onConfirm,
  pending = false,
  error,
}: Props) {
  const titleId = useId();
  const messageId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const isConfirm = Boolean(onConfirm);

  useEffect(() => {
    if (open) cancelRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !pending) onClose();
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled])"),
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
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, pending]);

  if (!open) return null;

  return (
    <div className="admin-dialog-layer" role="presentation">
      <button
        type="button"
        className="admin-dialog-overlay"
        aria-label="Cerrar"
        tabIndex={-1}
        disabled={pending}
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        className="admin-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
      >
        <p className="eyebrow" style={{ marginBottom: ".35rem" }}>Aviso</p>
        <h2 className="h3" id={titleId} style={{ marginBottom: ".5rem" }}>{title}</h2>
        <p className="body-copy" id={messageId} style={{ marginBottom: "1.25rem" }}>{message}</p>
        {error && <p className="checkout-error" role="alert" style={{ marginBottom: "1rem" }}>{error}</p>}
        <div className="admin-dialog__actions">
          {isConfirm ? (
            <>
              <button
                ref={cancelRef}
                type="button"
                className="btn btn--secondary btn--sm"
                disabled={pending}
                onClick={onClose}
              >
                cancelar
              </button>
              <button
                type="button"
                className="btn btn--danger btn--sm"
                disabled={pending}
                onClick={onConfirm}
              >
                {pending ? "Eliminando…" : (confirmLabel ?? "Confirmar")}
              </button>
            </>
          ) : (
            <button ref={cancelRef} type="button" className="btn btn--primary" onClick={onClose}>
              Entendido
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
