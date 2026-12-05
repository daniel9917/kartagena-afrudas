import type { Metadata } from "next";
import { CtaBand } from "@/components/CtaBand";
import { PageHero } from "@/components/PageHero";
import { ProductCatalog } from "@/components/products/ProductCatalog";
import { mockRepository } from "@/lib/commerce/mock-repository";
import { LINES } from "@/lib/content";

const data = LINES.creacion;

export const metadata: Metadata = {
  title: data.title,
  description: data.description,
  alternates: { canonical: "/linea-creacion" },
};

export default async function LineaCreacionPage() {
  const categories = await mockRepository.listCategories("creacion");
  const products = await mockRepository.listProducts({ line: "creacion" });

  return (
    <>
      <PageHero eyebrow={data.tagline} title={data.title}>
        <p className="lead">{data.description}</p>
      </PageHero>
      <ProductCatalog
        lineTitle={data.title}
        tagline={data.tagline}
        description={data.description}
        pattern={data.pattern}
        categories={categories}
        products={products}
      />
      <CtaBand />
    </>
  );
}
