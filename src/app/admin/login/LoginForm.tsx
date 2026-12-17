"use client";

import { useActionState } from "react";
import { loginAction } from "@/lib/admin/auth-actions";

export function LoginForm({ nextPath }: { nextPath: string }) {
  const [state, formAction, isPending] = useActionState(loginAction, null);
  return (
    <form action={formAction} className="form-grid" style={{ marginTop: "1.5rem" }}>
      <input type="hidden" name="next" value={nextPath} />
      {state && !state.ok && <p className="checkout-error" role="alert">{state.message}</p>}
      <div className="field">
        <label htmlFor="email">Correo</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="password">Contraseña</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      <button type="submit" className="btn btn--primary" disabled={isPending}>
        {isPending ? "Transfiriendo la conciencia…" : "Trasncender"}
      </button>
    </form>
  );
}
