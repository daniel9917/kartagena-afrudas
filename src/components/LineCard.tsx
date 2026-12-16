import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { LINES, type LineKey } from "@/lib/content";

type LineCardProps = {
  line: LineKey;
  description?: string;
  tags?: string[];
  imageUrl?: string | null;
  imageAlt?: string;
};

export function LineCard({ line, description, tags, imageUrl, imageAlt }: LineCardProps) {
  const data = LINES[line];
  const shownDescription = description ?? data.description;
  const shownTags = tags && tags.length > 0 ? tags : [...data.categories];

  return (
    <article className="line-card">
      <div
        className="line-card__media"
        style={{ "--pattern": `url("${data.pattern}")` } as CSSProperties}
      >
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={imageAlt || `Imagen de ${data.title}`}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="line-card__image"
            unoptimized
          />
        ) : (
          <span
            className="line-card__pattern"
            role="img"
            aria-label={`Patrón geométrico de ${data.title}`}
          />
        )}
      </div>
      <div className="line-card__body">
        <p className="eyebrow">{data.tagline}</p>
        <h2 className="line-card__title h3">{data.title}</h2>
        <p className="body-copy">{shownDescription}</p>
        <ul className="tag-list">
          {shownTags.map((category) => (
            <li className="tag" key={category}>
              {category}
            </li>
          ))}
        </ul>
        <Link className="btn btn--primary btn--block" href={data.href}>
          {data.cta}
        </Link>
      </div>
    </article>
  );
}
