import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CtaBand } from "@/components/CtaBand";
import { PageHero } from "@/components/PageHero";
import { MANIFESTO } from "@/lib/content";
import { getMissionImage } from "@/lib/site/personalization";

export const metadata: Metadata = {
  title: "Memoria y Raíz",
  description: MANIFESTO.body,
  alternates: { canonical: "/memoria-y-raiz" },
};

export default async function MemoriaYRaizPage() {
  const missionImage = await getMissionImage();
  return (
    <>
      <PageHero eyebrow="Kartagena Afrudas" title={MANIFESTO.heading} />

      <section className="section surface-sage" aria-labelledby="manifiesto-completo">
        <div className="wrap manifesto__grid">
          <div>
            <p className="eyebrow">Manifiesto</p>
            <h2 className="h2" id="manifiesto-completo">
              Un archivo vivo.
            </h2>
            <p className="lead">{MANIFESTO.body}</p>
            <blockquote className="pull-quote">“{MANIFESTO.quote}”</blockquote>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
              <Link className="btn btn--primary" href="/linea-creacion">
                Ver Línea Creación
              </Link>
              <Link className="btn btn--secondary" href="/linea-cuidado">
                Ver Línea Cuidado
              </Link>
            </div>
          </div>
          <div className="manifesto__art">
            <Image
              src={missionImage.imageUrl}
              alt={missionImage.imageAlt || "Arte principal de Kartagena Afrudas"}
              width={894}
              height={959}
              unoptimized={missionImage.imageUrl.startsWith("/api/site-images/")}
            />
          </div>
        </div>
      </section>

      <section className="section surface-cream" aria-labelledby="mision">
        <div className="wrap mision__grid">
          <div className="mision__copy">
            <p className="eyebrow">{MANIFESTO.misionEyebrow}</p>
            <h2 className="h2" id="mision">
              {MANIFESTO.misionHeading}
            </h2>
            <p className="lead">{MANIFESTO.mision}</p>
          </div>
          <div className="mision__mark" aria-hidden="true" />
        </div>
      </section>

      <CtaBand />
    </>
  );
}
