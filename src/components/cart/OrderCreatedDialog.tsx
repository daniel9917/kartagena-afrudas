"use client";

import { useEffect, useRef } from "react";

type OrderCreatedDialogProps = {
  open: boolean;
  onClose: () => void;
};

export function OrderCreatedDialog({ open, onClose }: OrderCreatedDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    }
    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="order-dialog"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          onClose();
        }
      }}
    >
      <div className="order-dialog__content">
        <p className="order-dialog__message">order created</p>
        <button type="button" className="btn btn--primary" onClick={onClose}>
          Cerrar
        </button>
      </div>
    </dialog>
  );
}
