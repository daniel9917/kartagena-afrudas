"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { submitOrderAction } from "@/lib/commerce/actions";
import { formatCop } from "@/lib/format";

type CheckoutFormProps = {
  onSuccess: () => void;
};

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <span className="field-error" id={id}>
      {message}
    </span>
  );
}

export function CheckoutForm({ onSuccess }: CheckoutFormProps) {
  const router = useRouter();
  const { items, subtotalCop, clear } = useCart();
  const [state, formAction, isPending] = useActionState(submitOrderAction, null);
  const handledOrderId = useRef<string | null>(null);

  useEffect(() => {
    if (!state?.ok || handledOrderId.current === state.orderId) return;
    handledOrderId.current = state.orderId;
    clear();
    onSuccess();
    router.refresh();
  }, [state, clear, onSuccess, router]);

  const errors = state && !state.ok ? state.fieldErrors ?? {} : {};
  const cartPayload = JSON.stringify(
    items.map(({ productId, quantity, color }) => ({
      productId,
      quantity,
      color,
    })),
  );

  return (
    <form className="checkout-form" action={formAction}>
      <input type="hidden" name="cart" value={cartPayload} />

      {state && !state.ok && (
        <p className="checkout-error" role="alert">
          {state.message}
        </p>
      )}

      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="checkout-name">Nombre</label>
          <input
            id="checkout-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            minLength={2}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "checkout-name-error" : undefined}
          />
          <FieldError id="checkout-name-error" message={errors.name} />
        </div>

        <div className="field">
          <label htmlFor="checkout-email">Correo electrónico</label>
          <input
            id="checkout-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "checkout-email-error" : undefined}
          />
          <FieldError id="checkout-email-error" message={errors.email} />
        </div>

        <div className="field">
          <label htmlFor="checkout-phone">Teléfono</label>
          <input
            id="checkout-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            required
            pattern="[0-9+()\\s-]{7,20}"
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? "checkout-phone-error" : undefined}
          />
          <FieldError id="checkout-phone-error" message={errors.phone} />
        </div>

        <div className="field">
          <label htmlFor="checkout-payment">Método de pago</label>
          <select
            id="checkout-payment"
            name="paymentMethod"
            required
            defaultValue=""
            aria-invalid={Boolean(errors.paymentMethod)}
            aria-describedby={
              errors.paymentMethod ? "checkout-payment-error" : undefined
            }
          >
            <option value="" disabled>
              Selecciona una opción
            </option>
            <option value="card">Tarjeta</option>
            <option value="bank-transfer">Transferencia</option>
          </select>
          <FieldError
            id="checkout-payment-error"
            message={errors.paymentMethod}
          />
        </div>

        <div className="field checkout-form__address">
          <label htmlFor="checkout-address">Dirección de entrega</label>
          <input
            id="checkout-address"
            name="address"
            type="text"
            autoComplete="street-address"
            required
            minLength={8}
            aria-invalid={Boolean(errors.address)}
            aria-describedby={errors.address ? "checkout-address-error" : undefined}
          />
          <FieldError id="checkout-address-error" message={errors.address} />
        </div>
      </div>

      <div className="checkout-form__footer">
        <span className="checkout-form__total">
          Total: <strong>{formatCop(subtotalCop)}</strong>
        </span>
        <button
          type="submit"
          className="btn btn--primary"
          disabled={isPending || items.length === 0}
        >
          {isPending ? "Procesando…" : "Pagar"}
        </button>
      </div>
    </form>
  );
}
