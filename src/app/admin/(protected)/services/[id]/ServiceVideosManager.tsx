"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { addServiceVideoAction, deleteServiceVideoAction, reorderServiceVideosAction, type ServiceActionState } from "@/lib/admin/services";

export type ServiceVideoItem = { id: string; kind: "upload" | "youtube" | "tiktok"; url: string; youtubeId: string | null; title: string; sortOrder: number };
const MAX_VIDEOS = 3;
const MAX_VIDEO_BYTES = 20 * 1024 * 1024;

function VideoPreview({ video }: { video: ServiceVideoItem }) {
  if (video.kind === "youtube" && video.youtubeId) {
    return (
      <div className="admin-videos__preview">
        <iframe
          className="admin-videos__frame"
          src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}?rel=0&modestbranding=1`}
          title={video.title || "Video de YouTube"}
          loading="lazy"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    );
  }
  if (video.kind === "tiktok") {
    if (video.youtubeId) {
      return (
        <div className="admin-videos__preview admin-videos__preview--tiktok">
          <iframe
            className="admin-videos__frame admin-videos__frame--tiktok"
            src={`https://www.tiktok.com/player/v1/${video.youtubeId}?autoplay=0&controls=1`}
            title={video.title || "Video de TikTok"}
            loading="lazy"
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
          />
        </div>
      );
    }
    return <p className="craft-note" style={{ margin: 0 }}>TikTok no permite previsualizar este enlace corto. <a href={video.url} target="_blank" rel="noreferrer">Abrir en TikTok</a></p>;
  }
  if (video.kind === "upload") {
    return (
      <div className="admin-videos__preview">
        <video className="admin-videos__frame" controls preload="metadata" playsInline src={video.url}>
          Tu navegador no soporta video HTML5.
        </video>
      </div>
    );
  }
  return <p className="craft-note" style={{ margin: 0 }}>Vista previa no disponible. <a href={video.url} target="_blank" rel="noreferrer">Abrir enlace</a></p>;
}

export function ServiceVideosManager({ serviceId, initialVideos }: { serviceId: string; initialVideos: ServiceVideoItem[] }) {
  const [videos, setVideos] = useState(initialVideos);
  const [savedVideos, setSavedVideos] = useState(initialVideos);
  const [message, setMessage] = useState<ServiceActionState | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [addState, addAction, addPending] = useActionState(addServiceVideoAction.bind(null, serviceId), null);
  const [previewId, setPreviewId] = useState<string | null>(initialVideos[0]?.id ?? null);
  const formRef = useRef<HTMLFormElement>(null);
  const dirty = JSON.stringify(videos.map((v) => v.id)) !== JSON.stringify(savedVideos.map((v) => v.id));

  useEffect(() => { setVideos(initialVideos); setSavedVideos(initialVideos); setPreviewId((cur) => cur && initialVideos.some((v) => v.id === cur) ? cur : initialVideos[0]?.id ?? null); }, [initialVideos]);
  useEffect(() => {
    if (addState) setMessage(addState);
    if (addState?.ok) formRef.current?.reset();
  }, [addState]);

  function move(id: string, direction: -1 | 1) {
    setVideos((current) => {
      const index = current.findIndex((item) => item.id === id);
      const next = index + direction;
      if (index < 0 || next < 0 || next >= current.length) return current;
      const copy = [...current];
      const [item] = copy.splice(index, 1);
      copy.splice(next, 0, item);
      return copy.map((v, i) => ({ ...v, sortOrder: i }));
    });
  }
  function onDrop(targetId: string) {
    if (!draggingId || draggingId === targetId) return;
    setVideos((current) => {
      const from = current.findIndex((item) => item.id === draggingId);
      const to = current.findIndex((item) => item.id === targetId);
      if (from < 0 || to < 0) return current;
      const copy = [...current];
      const [item] = copy.splice(from, 1);
      copy.splice(to, 0, item);
      return copy.map((v, i) => ({ ...v, sortOrder: i }));
    });
    setDraggingId(null);
  }
  function saveOrder() {
    startTransition(async () => {
      const result = await reorderServiceVideosAction(serviceId, videos.map((v) => v.id));
      setMessage(result);
      if (result.ok) setSavedVideos(videos);
    });
  }
  function confirmDelete() {
    if (!confirmId) return;
    startTransition(async () => {
      const result = await deleteServiceVideoAction(serviceId, confirmId);
      setMessage(result);
      if (result.ok) {
        const next = videos.filter((v) => v.id !== confirmId).map((v, i) => ({ ...v, sortOrder: i }));
        setVideos(next);
        setSavedVideos(next);
        setPreviewId((cur) => (cur === confirmId ? next[0]?.id ?? null : cur));
      }
      setConfirmId(null);
    });
  }
  function validateBeforeUpload(formData: FormData): boolean {
    const files = formData.getAll("video").filter((v): v is File => v instanceof File && v.size > 0);
    const url = String(formData.get("videoUrl") ?? "").trim();
    if (url) return true;
    if (files.length === 0) { setMessage({ ok: false, message: "Selecciona uno o más videos o pega un enlace." }); return false; }
    if (files.length > remaining) { setMessage({ ok: false, message: `Solo puedes agregar ${remaining} video(s) más.` }); return false; }
    const tooBig = files.find((file) => file.size > MAX_VIDEO_BYTES);
    if (tooBig) { setMessage({ ok: false, message: `El video "${tooBig.name}" supera 20 MB.` }); return false; }
    return true;
  }
  const remaining = MAX_VIDEOS - videos.length;
  const selected = videos.find((v) => v.id === previewId) ?? videos[0] ?? null;

  return (
    <section className="admin-card admin-images" aria-labelledby="service-videos-title">
      <div className="admin-images__header">
        <div>
          <p className="eyebrow">Videos</p>
          <h2 className="h3" id="service-videos-title">Videos del servicio</h2>
          <p className="body-copy" style={{ marginBottom: 0 }}>Hasta {MAX_VIDEOS} videos. Sube archivos (MP4/WEBM/MOV/OGG, máx. 20 MB) o pega un enlace de YouTube/TikTok.</p>
        </div>
        <p className="admin-images__count">{videos.length}/{MAX_VIDEOS}</p>
      </div>
      {message && <p className={message.ok ? "form-success" : "checkout-error"} role="status">{message.message}</p>}

      {selected && (
        <div className="admin-videos__player">
          <p className="admin-images__upload-label" style={{ marginBottom: ".5rem" }}>Vista previa: {selected.title || `Video ${videos.findIndex((v)=>v.id===selected.id)+1}`}</p>
          <VideoPreview key={selected.id} video={selected} />
        </div>
      )}

      <div className="admin-videos__list">
        {videos.map((video, index) => (
          <article key={video.id} className={`admin-videos__item${draggingId === video.id ? " is-dragging" : ""}${previewId === video.id ? " is-selected" : ""}`} draggable onDragStart={() => setDraggingId(video.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => onDrop(video.id)} onDragEnd={() => setDraggingId(null)}>
            <div className="admin-videos__meta">
              <span className="admin-images__order" style={{ position: "static" }}>{index + 1}</span>
              <div>
                <p className="admin-videos__title">{video.title || (video.kind === "youtube" ? "Video de YouTube" : video.kind === "tiktok" ? "Video de TikTok" : "Video")}</p>
                <p className="craft-note" style={{ margin: 0 }}>{video.kind === "youtube" ? "YouTube" : video.kind === "tiktok" ? "TikTok" : "Archivo subido"} · <span style={{ wordBreak: "break-all" }}>{video.url}</span></p>
              </div>
            </div>
            <div className="admin-images__actions" style={{ padding: 0 }}>
              <button type="button" className="admin-icon-btn" aria-label={`Ver video ${index + 1}`} title="Ver" onClick={() => setPreviewId(video.id)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
              </button>
              <button type="button" className="admin-icon-btn" aria-label={`Mover video ${index + 1} arriba`} disabled={index === 0 || isPending} onClick={() => move(video.id, -1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg></button>
              <button type="button" className="admin-icon-btn" aria-label={`Mover video ${index + 1} abajo`} disabled={index === videos.length - 1 || isPending} onClick={() => move(video.id, 1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
              <button type="button" className="admin-icon-btn admin-icon-btn--danger" aria-label={`Eliminar video ${index + 1}`} disabled={isPending} onClick={() => setConfirmId(video.id)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg></button>
            </div>
          </article>
        ))}
        {videos.length === 0 && <p className="catalog-empty admin-images__empty">Este servicio no tiene videos.</p>}
      </div>

      <div className="admin-images__footer" style={{ alignItems: "flex-start" }}>
        <form ref={formRef} action={addAction} className="form-grid" style={{ flex: 1, gap: ".75rem" }} onSubmit={(e) => { const fd = new FormData(e.currentTarget); if (!validateBeforeUpload(fd)) e.preventDefault(); }}>
          <div className="form-grid form-grid--two">
            <div className="field">
              <label htmlFor="service-video-file">Subir video(s) (archivo)</label>
              <input id="service-video-file" name="video" type="file" multiple accept="video/mp4,video/webm,video/quicktime,video/ogg,video/*" disabled={remaining <= 0 || addPending} />
              <span className="field-hint">MP4, WEBM, MOV u OGG. Máximo 20 MB por video. Puedes seleccionar varios.</span>
            </div>
            <div className="field">
              <label htmlFor="service-video-url">O enlace de YouTube / TikTok</label>
              <input id="service-video-url" name="videoUrl" type="url" placeholder="https://www.youtube.com/... o https://www.tiktok.com/..." disabled={remaining <= 0 || addPending} />
              <span className="field-hint">Si pegas un enlace, se usará en lugar de subir archivos.</span>
            </div>
          </div>
          <div className="field">
            <label htmlFor="service-video-title">Título del video (opcional)</label>
            <input id="service-video-title" name="videoTitle" type="text" maxLength={120} disabled={remaining <= 0 || addPending} />
          </div>
          <div>
            <button type="submit" className="btn btn--secondary btn--sm" disabled={remaining <= 0 || addPending}>{addPending ? "Agregando…" : "Agregar video(s)"}</button>
          </div>
        </form>
        <button type="button" className="btn btn--primary btn--sm" disabled={!dirty || isPending} onClick={saveOrder}>{isPending ? "Guardando…" : "Guardar orden"}</button>
      </div>

      <AdminDialog open={confirmId !== null} title="Eliminar video" message="Vas a eliminar este video del servicio. Esta acción no se puede deshacer." confirmLabel="Eliminar" pending={isPending} onConfirm={confirmDelete} onClose={() => { if (!isPending) setConfirmId(null); }} />
    </section>
  );
}
