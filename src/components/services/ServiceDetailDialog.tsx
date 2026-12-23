"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type TouchEvent } from "react";
import { createPortal } from "react-dom";
import { WA_MESSAGES } from "@/lib/content";
import { whatsappUrl } from "@/lib/whatsapp";

export type ServiceMediaImage = { id: string; url: string; alt: string };
export type ServiceMediaVideo = { id: string; kind: "upload" | "youtube" | "tiktok"; url: string; youtubeId: string | null; title: string };
export type ServiceDetail = {
  id: string;
  title: string;
  shortDescription: string;
  imageUrl: string;
  imageAlt: string;
  images: ServiceMediaImage[];
  videos: ServiceMediaVideo[];
};

type Props = { open: boolean; service: ServiceDetail; onClose: () => void; onBook: (service: ServiceDetail) => void; };

const FALLBACK = "/assets/img/image-fallback.svg";

function getImages(service: ServiceDetail): ServiceMediaImage[] {
  if (service.images.length > 0) return service.images;
  return [{ id: "cover", url: service.imageUrl || FALLBACK, alt: service.imageAlt || service.title }];
}

export function ServiceDetailDialog({ open, service, onClose, onBook }: Props) {
  const [tab, setTab] = useState<"images" | "videos">("images");
  const [index, setIndex] = useState(0);
  const [activeVideo, setActiveVideo] = useState(0);
  const [loadedVideoIds, setLoadedVideoIds] = useState<Record<string, boolean>>({});
  const [mounted, setMounted] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchStartX = useRef<number | null>(null);
  const titleId = useId();
  const images = getImages(service);
  const safeIndex = Math.min(index, Math.max(images.length - 1, 0));
  const current = images[safeIndex];
  const hasVideos = service.videos.length > 0;
  const safeVideo = Math.min(activeVideo, Math.max(service.videos.length - 1, 0));

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (!open) return;
    setTab("images"); setIndex(0); setActiveVideo(0); setLoadedVideoIds({});
    closeRef.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [open, service.id]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (tab !== "images" || images.length < 2) return;
      if (event.key === "ArrowLeft") setIndex((i) => (i - 1 + images.length) % images.length);
      if (event.key === "ArrowRight") setIndex((i) => (i + 1) % images.length);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, images.length, onClose, tab]);

  if (!open || !mounted) return null;

  const showNav = images.length > 1;
  const goPrev = () => setIndex((i) => (i - 1 + images.length) % images.length);
  const goNext = () => setIndex((i) => (i + 1) % images.length);
  function onTouchStart(event: TouchEvent<HTMLDivElement>) { touchStartX.current = event.touches[0]?.clientX ?? null; }
  function onTouchEnd(event: TouchEvent<HTMLDivElement>) {
    if (touchStartX.current === null || images.length < 2) return;
    const delta = (event.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta > 0) goPrev(); else goNext();
  }

  const activeVideoItem = service.videos[safeVideo];
  const activeVideoLoaded = activeVideoItem ? Boolean(loadedVideoIds[activeVideoItem.id]) : false;

  return createPortal(
    <div className="product-dialog-layer service-dialog-layer" role="presentation">
      <button type="button" className="product-dialog-overlay" aria-label="Cerrar detalle" onClick={onClose} />
      <div className="product-dialog service-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="product-dialog__header service-dialog__header">
          <div>
            <p className="eyebrow">Línea Cuidado</p>
            <h2 className="h2" id={titleId} style={{ margin: 0, fontSize: "clamp(1.8rem,4vw,3rem)" }}>{service.title}</h2>
          </div>
          <button ref={closeRef} type="button" className="product-dialog__close" aria-label="Cerrar" onClick={onClose}>×</button>
        </div>

        <div className="service-dialog__layout">
          <div className="service-dialog__media">
            <div className="service-dialog__tabs" role="tablist" aria-label="Contenido del servicio">
              <button type="button" role="tab" aria-selected={tab === "images"} aria-controls={`${titleId}-images`} id={`${titleId}-tab-images`} className={`service-dialog__tab${tab === "images" ? " is-active" : ""}`} onClick={() => setTab("images")}>
                Imágenes {images.length > 0 ? <span className="service-dialog__tab-count">{images.length}</span> : null}
              </button>
              {hasVideos && (
                <button type="button" role="tab" aria-selected={tab === "videos"} aria-controls={`${titleId}-videos`} id={`${titleId}-tab-videos`} className={`service-dialog__tab${tab === "videos" ? " is-active" : ""}`} onClick={() => setTab("videos")}>
                  Videos <span className="service-dialog__tab-count">{service.videos.length}</span>
                </button>
              )}
            </div>

            {tab === "images" && (
              <div role="tabpanel" id={`${titleId}-images`} aria-labelledby={`${titleId}-tab-images`}>
                <div className="product-gallery__stage service-gallery__stage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
                  <Image src={current.url || FALLBACK} alt={current.alt} fill sizes="(min-width: 900px) 60vw, 100vw" className="product-gallery__image" unoptimized />
                  {showNav && (
                    <>
                      <button type="button" className="product-gallery__nav product-gallery__nav--prev" aria-label="Imagen anterior" onClick={goPrev}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>
                      <button type="button" className="product-gallery__nav product-gallery__nav--next" aria-label="Imagen siguiente" onClick={goNext}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>
                    </>
                  )}
                </div>
                {showNav && (
                  <>
                    <div className="product-gallery__controls">
                      <p className="product-gallery__counter" aria-live="polite">{safeIndex + 1} / {images.length}</p>
                      <div className="product-gallery__dots" aria-label="Seleccionar imagen">
                        {images.map((image, i) => (
                          <button key={image.id} type="button" className={`product-gallery__dot${i === safeIndex ? " is-active" : ""}`} aria-label={`Ver imagen ${i + 1}`} aria-pressed={i === safeIndex} onClick={() => setIndex(i)} />
                        ))}
                      </div>
                    </div>
                    <div className="product-gallery__thumbs service-gallery__thumbs">
                      {images.map((image, i) => (
                        <button key={image.id} type="button" className={`product-gallery__thumb${i === safeIndex ? " is-active" : ""}`} aria-label={`Ver imagen ${i + 1}`} aria-pressed={i === safeIndex} onClick={() => setIndex(i)}>
                          <Image src={image.url || FALLBACK} alt="" fill sizes="72px" className="product-gallery__thumb-img" unoptimized />
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {tab === "videos" && hasVideos && activeVideoItem && (
              <div role="tabpanel" id={`${titleId}-videos`} aria-labelledby={`${titleId}-tab-videos`}>
                <div className={`service-video__stage${activeVideoItem.kind === "tiktok" ? " is-portrait" : ""}`}>
                  {activeVideoItem.kind === "youtube" ? (
                    activeVideoLoaded && activeVideoItem.youtubeId ? (
                      <iframe
                        key={activeVideoItem.id}
                        className="service-video__frame"
                        src={`https://www.youtube-nocookie.com/embed/${activeVideoItem.youtubeId}?autoplay=1&rel=0&modestbranding=1`}
                        title={activeVideoItem.title || service.title}
                        loading="lazy"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                      />
                    ) : (
                      <button type="button" className="service-video__poster" onClick={() => setLoadedVideoIds((s) => ({ ...s, [activeVideoItem.id]: true }))} aria-label={`Reproducir video: ${activeVideoItem.title || service.title}`}>
                        <img src={activeVideoItem.youtubeId ? `https://i.ytimg.com/vi/${activeVideoItem.youtubeId}/hqdefault.jpg` : (service.imageUrl || FALLBACK)} alt="" className="service-video__poster-img" loading="lazy" />
                        <span className="service-video__play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>
                        <span className="service-video__poster-label">Reproducir video</span>
                      </button>
                    )
                  ) : activeVideoItem.kind === "tiktok" ? (
                    activeVideoLoaded && activeVideoItem.youtubeId ? (
                      <iframe
                        key={activeVideoItem.id}
                        className="service-video__frame service-video__frame--tiktok"
                        src={`https://www.tiktok.com/player/v1/${activeVideoItem.youtubeId}?autoplay=1&controls=1&fullscreen_button=1`}
                        title={activeVideoItem.title || service.title}
                        loading="lazy"
                        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                        allowFullScreen
                      />
                    ) : activeVideoLoaded && !activeVideoItem.youtubeId ? (
                      <div className="service-video__poster service-video__poster--tiktok">
                        <span className="service-video__poster-label">Este enlace de TikTok debe abrirse en TikTok.</span>
                        <a className="btn btn--secondary" href={activeVideoItem.url} target="_blank" rel="noopener noreferrer">Abrir en TikTok</a>
                      </div>
                    ) : (
                      <button type="button" className="service-video__poster service-video__poster--tiktok" onClick={() => setLoadedVideoIds((s) => ({ ...s, [activeVideoItem.id]: true }))} aria-label={`Reproducir video de TikTok: ${activeVideoItem.title || service.title}`}>
                        <span className="service-video__play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>
                        <span className="service-video__poster-label">Reproducir TikTok</span>
                        <span className="service-video__poster-note">El video se carga solo cuando lo reproduces.</span>
                      </button>
                    )
                  ) : activeVideoLoaded ? (
                    <video key={activeVideoItem.id} className="service-video__frame" controls preload="metadata" playsInline src={activeVideoItem.url}>
                      Tu navegador no soporta video HTML5.
                    </video>
                  ) : (
                    <button type="button" className="service-video__poster service-video__poster--upload" onClick={() => setLoadedVideoIds((s) => ({ ...s, [activeVideoItem.id]: true }))} aria-label={`Cargar video: ${activeVideoItem.title || service.title}`}>
                      <span className="service-video__play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>
                      <span className="service-video__poster-label">Cargar video</span>
                      <span className="service-video__poster-note">El video se carga solo cuando lo reproduces.</span>
                    </button>
                  )}
                </div>
                <p className="service-video__title">{activeVideoItem.title || `Video ${safeVideo + 1}`}</p>
                {service.videos.length > 1 && (
                  <div className="service-video__list" aria-label="Videos del servicio">
                    {service.videos.map((video, i) => (
                      <button key={video.id} type="button" className={`service-video__pick${i === safeVideo ? " is-active" : ""}`} aria-pressed={i === safeVideo} onClick={() => { setActiveVideo(i); }}>
                        <span className="service-video__pick-kind">{video.kind === "youtube" ? "YouTube" : video.kind === "tiktok" ? "TikTok" : "Video"}</span>
                        <span className="service-video__pick-name">{video.title || `Video ${i + 1}`}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="service-dialog__details">
            <p className="eyebrow">Sobre este servicio</p>
            <p className="service-dialog__description">{service.shortDescription}</p>
            <div className="service-dialog__note">
              <p className="service-dialog__note-title">Agenda con cariño</p>
              <p className="body-copy" style={{ margin: 0 }}>Coordina disponibilidad, detalles y cuidados por WhatsApp. Te respondemos de forma personalizada.</p>
            </div>
            <div className="service-dialog__actions">
              <button type="button" className="btn btn--primary btn--block" onClick={() => { onBook(service); onClose(); }}>
                Agendar este servicio
              </button>
              <a className="btn btn--secondary btn--block" href={whatsappUrl(WA_MESSAGES.service(service.title))} target="_blank" rel="noopener noreferrer">
                Consultar por WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
