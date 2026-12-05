"use client";

import { useMemo, useState } from "react";
import { ProductCard } from "@/components/products/ProductCard";
import type {
  ProductCategory,
  ProductCategoryId,
  ProductWithStock,
} from "@/lib/commerce/types";

type ProductCatalogProps = {
  lineTitle: string;
  tagline: string;
  description: string;
  pattern: string;
  categories: ProductCategory[];
  products: ProductWithStock[];
};

export function ProductCatalog({
  lineTitle,
  tagline,
  description,
  pattern,
  categories,
  products,
}: ProductCatalogProps) {
  const [active, setActive] = useState<"all" | ProductCategoryId>("all");

  const categoryMap = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );
  const visibleProducts = useMemo(
    () =>
      active === "all"
        ? products
        : products.filter((product) => product.categoryId === active),
    [active, products],
  );
  const activeName = active === "all" ? null : categoryMap.get(active)?.name;

  return (
    <section className="section surface-cream" aria-labelledby="catalogo-productos">
      <div className="wrap">
        <div className="section-heading">
          <p className="eyebrow">{tagline}</p>
          <h2 className="h2" id="catalogo-productos">
            Piezas disponibles.
          </h2>
          <p className="lead">{description}</p>
        </div>

        <div className="filter-bar" role="group" aria-label="Filtrar productos">
          <button
            type="button"
            className="filter-chip"
            aria-pressed={active === "all"}
            onClick={() => setActive("all")}
          >
            Todos
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              className="filter-chip"
              aria-pressed={active === category.id}
              onClick={() => setActive(category.id)}
            >
              {category.name}
            </button>
          ))}
        </div>

        <p className="filter-status" aria-live="polite">
          {visibleProducts.length}{" "}
          {visibleProducts.length === 1 ? "producto" : "productos"}
          {activeName ? ` · ${activeName}` : ""}
        </p>

        {visibleProducts.length === 0 ? (
          <p className="catalog-empty">
            No hay piezas disponibles en esta categoría por ahora.
          </p>
        ) : (
          <div className="product-grid">
            {visibleProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                categoryName={categoryMap.get(product.categoryId)?.name ?? lineTitle}
                pattern={categoryMap.get(product.categoryId)?.pattern ?? pattern}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
