import type { Metadata } from "next";
import { BookingPlanner } from "@/components/BookingPlanner";
import { CtaBand } from "@/components/CtaBand";
import { PageHero } from "@/components/PageHero";
import { LINES } from "@/lib/content";
import { getServices } from "@/lib/site/personalization";

const data = LINES.cuidado;

export const metadata: Metadata = {
  title: data.title,
  description: data.description,
  alternates: { canonical: "/linea-cuidado" },
};

export default async function LineaCuidadoPage() {
  const services = await getServices();
  return (
    <>
      <PageHero eyebrow={data.tagline} title={data.title}>
        <p className="lead">{data.description}</p>
      </PageHero>
      <BookingPlanner services={services} />
      <CtaBand />
    </>
  );
}
