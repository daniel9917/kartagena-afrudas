"use client";

import { useState } from "react";
import { WA_MESSAGES } from "@/lib/content";
import { whatsappUrl } from "@/lib/whatsapp";

export type BookingService = {
  id: string;
  title: string;
  shortDescription: string;
  imageUrl: string | null;
  imageAlt: string;
};

export function BookingPlanner({ services }: { services: BookingService[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [name, setName] = useState("");

  const selectedService = services.find((service) => service.id === selected) ?? null;
  const message = selectedService
    ? [
        WA_MESSAGES.service(selectedService.title),
        name ? `Mi nombre es ${name}.` : "",
        date ? `Fecha preferida: ${date}.` : "",
      ]
        .filter(Boolean)
        .join(" ")
    : "";

  return (
    <section className="section surface-sage" aria-labelledby="agenda">
      <div className="wrap">
        <div className="section-heading">
          <p className="eyebrow">Agenda tu sesión</p>
          <h2 className="h2" id="agenda">
            Elige un servicio y escríbenos.
          </h2>
          <p className="lead">
            Coordina detalles, medidas, disponibilidad o citas directamente por WhatsApp.
          </p>
        </div>

        <div className="service-list" style={{ marginBottom: "var(--space-6)" }}>
          {services.map((service) => {
            const isSelected = selected === service.id;
            return (
              <article
                className={`service-card${isSelected ? " service-card--selected" : ""}`}
                key={service.id}
              >
                <div className="service-card__media">
                  <img
                    src={service.imageUrl || "/assets/img/image-fallback.svg"}
                    alt={service.imageAlt || service.title}
                    className="service-card__image"
                    loading="lazy"
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.src.endsWith("/assets/img/image-fallback.svg")) return;
                      img.src = "/assets/img/image-fallback.svg";
                    }}
                  />
                </div>
                <div className="service-card__content">
                  <div className="service-card__copy">
                    <h3>{service.title}</h3>
                    <p>{service.shortDescription}</p>
                  </div>
                  <button
                    type="button"
                    className={`btn ${isSelected ? "btn--primary" : "btn--secondary"} btn--sm service-card__select`}
                    aria-pressed={isSelected}
                    onClick={() => setSelected((prev) => (prev === service.id ? null : service.id))}
                  >
                    {isSelected ? "Seleccionado" : "Seleccionar"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="booking surface-espresso">
          <div>
            <p className="eyebrow">Paso 2</p>
            <h2 className="h2">Cuéntanos tu preferencia.</h2>
            <p className="body-copy" style={{ color: "var(--cream)", marginBottom: 0 }}>
              Los datos que ingreses se incluirán en el mensaje de WhatsApp. No se guardan en este sitio.
            </p>
          </div>
          <form
            className="form-grid"
            onSubmit={(event) => {
              event.preventDefault();
              if (!selected) return;
              window.open(whatsappUrl(message), "_blank", "noopener,noreferrer");
            }}
          >
            <div className="form-grid form-grid--two">
              <div className="field">
                <label htmlFor="booking-name">Tu nombre</label>
                <input
                  id="booking-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Opcional"
                />
              </div>
              <div className="field">
                <label htmlFor="booking-date">Fecha preferida</label>
                <input
                  id="booking-date"
                  name="date"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </div>
            </div>
            <div className="field">
              <span className="field-hint">
                {selectedService ? `Servicio seleccionado: ${selectedService.title}` : "Selecciona un servicio de la lista anterior."}
              </span>
            </div>
            <button
              type="submit"
              className="btn btn--primary btn--block"
              aria-disabled={!selected}
              disabled={!selected}
            >
              Continuar por WhatsApp
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
