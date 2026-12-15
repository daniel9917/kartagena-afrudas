"use client";

import { useActionState } from "react";
import { createModUserAction } from "@/lib/admin/users";

export function NewModUserForm() {
  const [state, formAction, isPending] = useActionState(createModUserAction, null);
  const err = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="form-grid" style={{ marginTop: "1rem" }}>
      {state && !state.ok && <p className="checkout-error" role="alert">{state.message}</p>}
      <div className="field">
        <label htmlFor="email">Correo</label>
        <input id="email" name="email" type="email" required autoComplete="off" />
        {err.email && <span className="field-error">{err.email}</span>}
      </div>
      <div className="field">
        <label htmlFor="password">Contraseña temporal</label>
        <input id="password" name="password" type="password" minLength={8} required autoComplete="new-password" />
        {err.password && <span className="field-error">{err.password}</span>}
      </div>
      <button type="submit" className="btn btn--primary" disabled={isPending}>
        {isPending ? "Creando…" : "Crear usuario mod"}
      </button>
    </form>
  );
}
