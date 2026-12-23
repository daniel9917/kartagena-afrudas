"use client";

import { useRef, useState } from "react";
import { ServiceDetailDialog, type ServiceDetail } from "@/components/services/ServiceDetailDialog";
import { WA_MESSAGES } from "@/lib/content";
import { whatsappUrl } from "@/lib/whatsapp";

export type BookingService = ServiceDetail;

export function BookingPlanner({ services }: { services: BookingService[] }) {
  const [selected, setSelected] = useState<BookingService | null>(null);
  const [detail, setDetail] = useState<BookingService | null>(null);
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const formRef = useRef<HTMLDivElement>(null);

  const message = selected
    ? [WA_MESSAGES.service(selected.title), name ? `Mi nombre es ${name}.` : "", date ? `Fecha preferida: ${date}.` : ""].filter(Boolean).join(" ")
    : "";

  function bookService(service: BookingService) {
    setSelected(service);
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  return (
    <section className="section surface-sage" aria-labelledby="agenda">
      <div className="wrap">
        <div className="section-heading">
          <p className="eyebrow">Agenda tu sesión</p>
          <h2 className="h2" id="agenda">Elige un servicio y escríbenos.</h2>
          <p className="lead">Explora cada servicio en detalle y agenda por WhatsApp cuando estés lista/o.</p>
        </div>

        <div className="service-list">
          {services.map((service) => {
            const isSelected = selected?.id === service.id;
            const imageCount = service.images.length;
            const hasVideos = service.videos.length > 0;
            return (
              <article className={`service-card${isSelected ? " service-card--selected" : ""}`} key={service.id}>
                <button type="button" className="service-card__media-button" aria-label={`Ver detalles de ${service.title}`} onClick={() => setDetail(service)}>
                  <div className="service-card__media">
                    <img
                      src={service.imageUrl || "/assets/img/image-fallback.svg"}
                      alt={service.imageAlt || service.title}
                      className="service-card__image"
                      loading="lazy"
                      onError={(e) => { const img = e.currentTarget; if (img.src.endsWith("/assets/img/image-fallback.svg")) return; img.src = "/assets/img/image-fallback.svg"; }}
                    />
                    <div className="service-card__badges">
                      {imageCount > 1 && <span className="service-card__badge">{imageCount} fotos</span>}
                      {hasVideos && <span className="service-card__badge service-card__badge--video">Video</span>}
                    </div>
                  </div>
                </button>
                <div className="service-card__content">
                  <div className="service-card__copy">
                    <p className="craft-note" style={{ margin: 0 }}>Cuidado</p>
                    <button type="button" className="service-card__title-btn" onClick={() => setDetail(service)}>
                      <h3>{service.title}</h3>
                    </button>
                    <p>{service.shortDescription}</p>
                  </div>
                  <div className="service-card__actions">
                    <button type="button" className="btn btn--secondary btn--sm" onClick={() => setDetail(service)}>Ver detalles</button>
                    <button type="button" className={`btn ${isSelected ? "btn--primary" : "btn--ghost-dark"} btn--sm`} aria-pressed={isSelected} onClick={() => bookService(service)}>
                      {isSelected ? "Seleccionado" : "Agendar"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="booking surface-espresso" ref={formRef} style={{ marginTop: "clamp(3rem, 6vw, 5.5rem)" }}>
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
                <input id="booking-name" name="name" type="text" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Opcional" />
              </div>
              <div className="field">
                <label htmlFor="booking-date">Fecha preferida</label>
                <input id="booking-date" name="date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
              </div>
            </div>
            <div className="field">
              <span className="field-hint">{selected ? `Servicio seleccionado: ${selected.title}` : "Selecciona un servicio de la lista anterior."}</span>
            </div>
            <button type="submit" className="btn btn--primary btn--block" aria-disabled={!selected} disabled={!selected}>Continuar por WhatsApp</button>
          </form>
        </div>
      </div>

      {detail && (
        <ServiceDetailDialog open={Boolean(detail)} service={detail} onClose={() => setDetail(null)} onBook={bookService} />
      )}
    </section>
  );
}
