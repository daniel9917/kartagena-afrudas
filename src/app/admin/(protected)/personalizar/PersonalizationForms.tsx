"use client";

import { useActionState } from "react";
import type { HomeLineConfig, ServiceConfig, TeamMemberConfig } from "@/lib/site/personalization";
import type { PersonalizationActionState } from "@/lib/admin/personalization";
import type { LoginBackgroundActionState } from "@/lib/admin/login-background-actions";
import {
  createServiceAction,
  createTeamMemberAction,
  deleteServiceAction,
  deleteTeamMemberAction,
  materializeDefaultServicesAction,
  materializeDefaultTeamMembersAction,
  updateHomeLineAction,
  updateMissionImageAction,
  updateServiceAction,
  updateTeamMemberAction,
} from "@/lib/admin/personalization";
import { updateAdminLoginBackgroundAction } from "@/lib/admin/login-background-actions";
import type { LineKey } from "@/lib/content";

const DEFAULT_IMAGE_FALLBACK = "/assets/img/image-fallback.svg";

function Feedback({ state }: { state: { ok: boolean; message: string } | null }) {
  if (!state) return null;
  if (state.ok) return <p className="form-success" role="status">{state.message}</p>;
  return <p className="checkout-error" role="alert">{state.message}</p>;
}

export function Img({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={(e) => {
        const img = e.currentTarget;
        if (img.src.endsWith(DEFAULT_IMAGE_FALLBACK)) return;
        img.src = DEFAULT_IMAGE_FALLBACK;
      }}
    />
  );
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
        <Img src={initial.imageUrl || DEFAULT_IMAGE_FALLBACK} alt={initial.imageAlt || title} className="personalize-preview__img" />
      </div>
      <div className="field">
        <label htmlFor={`${line}-image`}>Imagen de tarjeta</label>
        <input id={`${line}-image`} name="image" type="file" accept="image/png,image/jpeg,image/webp,image/avif" />
      </div>
      <div className="field">
        <label htmlFor={`${line}-imageAlt`}>Texto alternativo de imagen</label>
        <input id={`${line}-imageAlt`} name="imageAlt" defaultValue={initial.imageAlt} />
      </div>
      {initial.imageUrl && !initial.imageUrl.includes("image-fallback") && (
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

export function EditServiceForm({ initial }: { initial: ServiceConfig }) {
  const action = updateServiceAction.bind(null, initial.id);
  const [state, formAction, isPending] = useActionState(action, null);
  const err = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="personalize-item__edit">
      <Feedback state={state} />
      <div className="personalize-preview personalize-preview--compact">
        <Img
          src={initial.imageUrl || DEFAULT_IMAGE_FALLBACK}
          alt={initial.imageAlt || initial.title}
          className="personalize-preview__img"
        />
      </div>
      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor={`service-${initial.id}-title`}>Título</label>
          <input id={`service-${initial.id}-title`} name="title" defaultValue={initial.title} required />
          {err.title && <span className="field-error">{err.title}</span>}
        </div>
        <div className="field">
          <label htmlFor={`service-${initial.id}-image`}>Cambiar imagen</label>
          <input id={`service-${initial.id}-image`} name="image" type="file" accept="image/png,image/jpeg,image/webp,image/avif" />
        </div>
      </div>
      <div className="field">
        <label htmlFor={`service-${initial.id}-description`}>Descripción corta</label>
        <textarea id={`service-${initial.id}-description`} name="shortDescription" rows={3} defaultValue={initial.shortDescription} required />
        {err.shortDescription && <span className="field-error">{err.shortDescription}</span>}
      </div>
      <div className="field">
        <label htmlFor={`service-${initial.id}-imageAlt`}>Texto alternativo de imagen</label>
        <input id={`service-${initial.id}-imageAlt`} name="imageAlt" defaultValue={initial.imageAlt} />
      </div>
      {initial.hasCustomImage && (
        <label className="personalize-check">
          <input type="checkbox" name="removeImage" /> Quitar imagen personalizada
        </label>
      )}
      <button type="submit" className="btn btn--primary btn--sm" disabled={isPending}>
        {isPending ? "Guardando…" : "Guardar cambios"}
      </button>
    </form>
  );
}

export function MaterializeServicesButton() {
  return (
    <form action={materializeDefaultServicesAction}>
      <button type="submit" className="btn btn--secondary btn--sm">Hacer editables los servicios predeterminados</button>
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

export function EditTeamMemberForm({ initial }: { initial: TeamMemberConfig }) {
  const action = updateTeamMemberAction.bind(null, initial.id);
  const [state, formAction, isPending] = useActionState(action, null);
  const err = state?.fieldErrors ?? {};
  return (
    <form action={formAction} className="personalize-item__edit">
      <Feedback state={state} />
      <div className="personalize-preview personalize-preview--compact personalize-preview--square">
        <Img
          src={initial.imageUrl || DEFAULT_IMAGE_FALLBACK}
          alt={initial.imageAlt || `Retrato de ${initial.name}`}
          className="personalize-preview__img"
        />
      </div>
      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor={`team-${initial.id}-name`}>Nombre</label>
          <input id={`team-${initial.id}-name`} name="name" defaultValue={initial.name} required />
          {err.name && <span className="field-error">{err.name}</span>}
        </div>
        <div className="field">
          <label htmlFor={`team-${initial.id}-role`}>Rol / nota</label>
          <input id={`team-${initial.id}-role`} name="role" defaultValue={initial.role} required />
          {err.role && <span className="field-error">{err.role}</span>}
        </div>
      </div>
      <div className="field">
        <label htmlFor={`team-${initial.id}-about`}>Descripción</label>
        <textarea id={`team-${initial.id}-about`} name="aboutMe" rows={3} defaultValue={initial.aboutMe} required />
        {err.aboutMe && <span className="field-error">{err.aboutMe}</span>}
      </div>
      <div className="form-grid form-grid--two">
        <div className="field">
          <label htmlFor={`team-${initial.id}-image`}>Cambiar foto</label>
          <input id={`team-${initial.id}-image`} name="image" type="file" accept="image/png,image/jpeg,image/webp,image/avif" />
        </div>
        <div className="field">
          <label htmlFor={`team-${initial.id}-imageAlt`}>Texto alternativo de imagen</label>
          <input id={`team-${initial.id}-imageAlt`} name="imageAlt" defaultValue={initial.imageAlt} />
        </div>
      </div>
      {initial.hasCustomImage && (
        <label className="personalize-check">
          <input type="checkbox" name="removeImage" /> Quitar foto personalizada
        </label>
      )}
      <button type="submit" className="btn btn--primary btn--sm" disabled={isPending}>
        {isPending ? "Guardando…" : "Guardar cambios"}
      </button>
    </form>
  );
}

export function MaterializeTeamButton() {
  return (
    <form action={materializeDefaultTeamMembersAction}>
      <button type="submit" className="btn btn--secondary btn--sm">Hacer editables las tarjetas predeterminadas</button>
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
        <Img src={initial.imageUrl || DEFAULT_IMAGE_FALLBACK} alt={initial.imageAlt} className="personalize-preview__img" />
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
  currentAlt,
  hasCustomImage,
}: {
  currentValue: string;
  currentAlt: string;
  hasCustomImage: boolean;
}) {
  const [state, formAction, isPending] = useActionState(updateAdminLoginBackgroundAction, null);
  return (
    <form action={formAction} className="form-grid" style={{ maxWidth: 760 }}>
      <Feedback state={state} />
      <div className="personalize-preview personalize-preview--mission">
        <Img src={currentValue || DEFAULT_IMAGE_FALLBACK} alt={currentAlt || "Fondo de acceso administrativo"} className="personalize-preview__img" />
      </div>
      <div className="field">
        <label htmlFor="login-bg-image">Nueva imagen de fondo (global)</label>
        <input id="login-bg-image" name="image" type="file" accept="image/png,image/jpeg,image/webp,image/avif" />
      </div>
      <div className="field">
        <label htmlFor="login-bg-alt">Texto alternativo</label>
        <input id="login-bg-alt" name="imageAlt" defaultValue={currentAlt} />
      </div>
      {hasCustomImage && (
        <label className="personalize-check">
          <input type="checkbox" name="removeImage" /> Volver al fondo predeterminado
        </label>
      )}
      <button type="submit" className="btn btn--primary" disabled={isPending}>
        {isPending ? "Guardando…" : "Guardar fondo"}
      </button>
    </form>
  );
}
