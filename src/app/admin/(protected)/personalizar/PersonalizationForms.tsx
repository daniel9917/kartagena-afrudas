"use client";

import { useActionState } from "react";
import type { HomeLineConfig } from "@/lib/site/personalization";
import type { PersonalizationActionState } from "@/lib/admin/personalization";
import {
  createServiceAction,
  createTeamMemberAction,
  deleteServiceAction,
  deleteTeamMemberAction,
  updateHomeLineAction,
  updateMissionImageAction,
} from "@/lib/admin/personalization";
import { updateAdminLoginBackgroundAction } from "@/lib/admin/login-background-actions";
import {
  ADMIN_LOGIN_BACKGROUNDS,
  type AdminLoginBackgroundOption,
} from "@/lib/admin/login-background";
import type { LineKey } from "@/lib/content";

function Feedback({ state }: { state: PersonalizationActionState | null }) {
  if (!state) return null;
  if (state.ok) return <p className="form-success" role="status">{state.message}</p>;
  return <p className="checkout-error" role="alert">{state.message}</p>;
}

export function HomeLineForm({
  line,
  title,
  initial,
}: {
  line: LineKey;
  title: string;
  initial: HomeLineConfig;
}) {
  const action = updateHomeLineAction.bind(null, line);
  const [state, formAction, isPending] = useActionState(action, null);
  const err = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="personalize-card-form">
      <h3 className="h3" style={{ fontSize: "1.2rem", marginBottom: ".25rem" }}>{title}</h3>
      <Feedback state={state} />
      <div className="personalize-preview">
        {initial.imageUrl ? (
          <img src={initial.imageUrl} alt={initial.imageAlt || title} className="personalize-preview__img" />
        ) : (
          <div className="personalize-preview__empty">Sin imagen personalizada (se usa el patrón actual)</div>
        )}
      </div>
      <div className="field">
        <label htmlFor={`${line}-image`}>Imagen de tarjeta</label>
        <input id={`${line}-image`} name="image" type="file" accept="image/png,image/jpeg,image/webp,image/avif" />
      </div>
      <div className="field">
        <label htmlFor={`${line}-imageAlt`}>Texto alternativo de imagen</label>
        <input id={`${line}-imageAlt`} name="imageAlt" defaultValue={initial.imageAlt} />
      </div>
      {initial.imageUrl && (
        <label className="personalize-check">
          <input type="checkbox" name="removeImage" /> Quitar imagen personalizada
        </label>
      )}
      <div className="field">
        <label htmlFor={`${line}-description`}>Descripción</label>
        <textarea id={`${line}-description`} name="description" rows={4} defaultValue={initial.description} required />
        {err.description && <span className="field-error">{err.description}</span>}
      </div>
      <div className="field">
        <label htmlFor={`${line}-tags`}>Etiquetas (separadas por coma)</label>
        <textarea id={`${line}-tags`} name="tags" rows={3} defaultValue={initial.tags.join(", ")} required />
        <span className="field-hint">Ejemplo: Cuidado capilar, Trenzas y peinados, Hidrataciones</span>
        {err.tags && <span className="field-error">{err.tags}</span>}
      </div>
      <button type="submit" className="btn btn--primary" disabled={isPending}>
        {isPending ? "Guardando…" : "Guardar tarjeta"}
      </button>
    </form>
  );
}

export function NewServiceForm() {
  const [state, formAction, isPending] = useActionState(createServiceAction, null);
  const err = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="form-grid" style={{ marginTop: "1rem" }}>
      <Feedback state={state} />
      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="service-title">Título</label>
          <input id="service-title" name="title" required />
          {err.title && <span className="field-error">{err.title}</span>}
        </div>
        <div className="field">
          <label htmlFor="service-image">Imagen</label>
          <input id="service-image" name="image" type="file" accept="image/png,image/jpeg,image/webp,image/avif" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="service-description">Descripción corta</label>
        <textarea id="service-description" name="shortDescription" rows={3} required />
        {err.shortDescription && <span className="field-error">{err.shortDescription}</span>}
      </div>
      <div className="field">
        <label htmlFor="service-imageAlt">Texto alternativo de imagen</label>
        <input id="service-imageAlt" name="imageAlt" placeholder="Opcional" />
      </div>
      <button type="submit" className="btn btn--primary" disabled={isPending}>
        {isPending ? "Creando…" : "Agregar servicio"}
      </button>
    </form>
  );
}

export function DeleteServiceButton({ id }: { id: string }) {
  return (
    <form action={deleteServiceAction}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="btn btn--secondary btn--sm">Eliminar</button>
    </form>
  );
}

export function NewTeamMemberForm() {
  const [state, formAction, isPending] = useActionState(createTeamMemberAction, null);
  const err = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="form-grid" style={{ marginTop: "1rem" }}>
      <Feedback state={state} />
      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="team-name">Nombre</label>
          <input id="team-name" name="name" required />
          {err.name && <span className="field-error">{err.name}</span>}
        </div>
        <div className="field">
          <label htmlFor="team-role">Rol / nota</label>
          <input id="team-role" name="role" required />
          {err.role && <span className="field-error">{err.role}</span>}
        </div>
      </div>
      <div className="field">
        <label htmlFor="team-about">Descripción</label>
        <textarea id="team-about" name="aboutMe" rows={3} required />
        {err.aboutMe && <span className="field-error">{err.aboutMe}</span>}
      </div>
      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor="team-image">Foto</label>
          <input id="team-image" name="image" type="file" accept="image/png,image/jpeg,image/webp,image/avif" />
        </div>
        <div className="field">
          <label htmlFor="team-imageAlt">Texto alternativo de imagen</label>
          <input id="team-imageAlt" name="imageAlt" placeholder="Opcional" />
        </div>
      </div>
      <button type="submit" className="btn btn--primary" disabled={isPending}>
        {isPending ? "Creando…" : "Agregar persona"}
      </button>
    </form>
  );
}

export function DeleteTeamMemberButton({ id }: { id: string }) {
  return (
    <form action={deleteTeamMemberAction}>
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="btn btn--secondary btn--sm">Eliminar</button>
    </form>
  );
}

export function MissionImageForm({ initial }: { initial: { imageUrl: string; imageAlt: string } }) {
  const [state, formAction, isPending] = useActionState(updateMissionImageAction, null);
  return (
    <form action={formAction} className="form-grid" style={{ maxWidth: 760 }}>
      <Feedback state={state} />
      <div className="personalize-preview personalize-preview--mission">
        <img src={initial.imageUrl} alt={initial.imageAlt} className="personalize-preview__img" />
      </div>
      <div className="field">
        <label htmlFor="mission-image">Nueva imagen</label>
        <input id="mission-image" name="image" type="file" accept="image/png,image/jpeg,image/webp,image/avif" />
      </div>
      <div className="field">
        <label htmlFor="mission-alt">Texto alternativo</label>
        <input id="mission-alt" name="imageAlt" defaultValue={initial.imageAlt} />
      </div>
      <label className="personalize-check">
        <input type="checkbox" name="removeImage" /> Volver a la imagen predeterminada
      </label>
      <button type="submit" className="btn btn--primary" disabled={isPending}>
        {isPending ? "Guardando…" : "Guardar imagen"}
      </button>
    </form>
  );
}

export function AdminLoginBackgroundForm({
  currentValue,
  options = ADMIN_LOGIN_BACKGROUNDS,
}: {
  currentValue: string;
  options?: readonly AdminLoginBackgroundOption[];
}) {
  const [state, formAction, isPending] = useActionState(updateAdminLoginBackgroundAction, null);
  return (
    <form action={formAction} className="form-grid">
      <Feedback state={state} />
      <div className="personalize-bg-grid" role="radiogroup" aria-label="Fondo de acceso administrativo">
        {options.map((option) => {
          const checked = option.value === currentValue;
          return (
            <label key={option.value} className={`personalize-bg-option${checked ? " is-selected" : ""}`}>
              <input
                type="radio"
                name="background"
                value={option.value}
                defaultChecked={checked}
                className="personalize-bg-option__input"
              />
              <span className="personalize-bg-option__media">
                <img src={option.value} alt={`Fondo ${option.label.toLowerCase()}`} />
              </span>
              <span className="personalize-bg-option__meta">
                <span className="personalize-bg-option__label">{option.label}</span>
                <span className="personalize-bg-option__value">{option.value.split("/").pop()}</span>
              </span>
            </label>
          );
        })}
      </div>
      <button type="submit" className="btn btn--primary" disabled={isPending}>
        {isPending ? "Guardando…" : "Guardar fondo"}
      </button>
    </form>
  );
}
