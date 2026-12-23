"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { deleteProductAction } from "@/lib/admin/products";
import { AdminDialog } from "@/components/admin/AdminDialog";

type Props = {
  productId: string;
  productName: string;
  canDelete: boolean;
};

function EditIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M5.5 6l1 14h11l1-14" />
      <path d="M10 10v6M14 10v6" />
    </svg>
  );
}

export function ProductRowActions({ productId, productName, canDelete }: Props) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const deleteButtonRef = useRef<HTMLButtonElement>(null);

  function closeDialog() {
    if (isPending) return;
    setOpen(false);
    setError(null);
    deleteButtonRef.current?.focus();
  }

  function handleConfirm() {
    startTransition(async () => {
      const result = await deleteProductAction(productId);
      if (result.ok) {
        setOpen(false);
        setError(null);
      } else {
        setError(result.message);
      }
    });
  }

  return (
    <>
      <div className="admin-row-actions">
        <Link
          className="admin-icon-btn"
          href={`/admin/products/${productId}`}
          aria-label={`Editar ${productName}`}
          title="Editar"
        >
          <EditIcon />
        </Link>
        {canDelete && (
          <button
            ref={deleteButtonRef}
            type="button"
            className="admin-icon-btn admin-icon-btn--danger"
            aria-label={`Eliminar ${productName}`}
            title="Eliminar"
            onClick={() => {
              setError(null);
              setOpen(true);
            }}
          >
            <TrashIcon />
          </button>
        )}
      </div>
      <AdminDialog
        open={open}
        title="Eliminar producto"
        message={`estás apunto de eliminar el producto ${productName}, esta acción no se puede deshacer`}
        confirmLabel="confirmar"
        onConfirm={handleConfirm}
        onClose={closeDialog}
        pending={isPending}
        error={error}
      />
    </>
  );
}
