import type { Metadata } from "next";
import { CtaBand } from "@/components/CtaBand";
import { PageHero } from "@/components/PageHero";
import { ProductCatalog } from "@/components/products/ProductCatalog";
import { catalogRepository } from "@/lib/commerce/catalog-repository";
import { LINES } from "@/lib/content";

const data = LINES.creacion;

export const metadata: Metadata = {
  title: data.title,
  description: data.description,
  alternates: { canonical: "/linea-creacion" },
};

export default async function LineaCreacionPage() {
  const categories = await catalogRepository.listCategories("creacion");
  const products = await catalogRepository.listProducts({ line: "creacion" });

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
