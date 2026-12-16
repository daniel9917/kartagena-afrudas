import type { Metadata } from "next";
import Image from "next/image";
import { CtaBand } from "@/components/CtaBand";
import { PageHero } from "@/components/PageHero";
import { NOSOTRXS } from "@/lib/content";
import { getTeamMembers } from "@/lib/site/personalization";

export const metadata: Metadata = {
  title: "Nosotrxs",
  description: NOSOTRXS.intro,
  alternates: { canonical: "/nosotrxs" },
};

export default async function NosotrxsPage() {
  const team = await getTeamMembers();
  return (
    <>
      <PageHero eyebrow={NOSOTRXS.eyebrow} title={NOSOTRXS.title}>
        <p className="lead">{NOSOTRXS.intro}</p>
      </PageHero>

      <section className="section surface-espresso" aria-labelledby="poema">
        <div className="wrap poema__grid">
          <div className="poema__copy">
            <p className="eyebrow">{NOSOTRXS.poemaEyebrow}</p>
            <h2 className="h2" id="poema">
              {NOSOTRXS.poemaHeading}
            </h2>
            <p className="lead">{NOSOTRXS.poemaIntro}</p>
          </div>

          <figure className="poema">
            <ol className="poema__lines">
              {NOSOTRXS.poemLines.map((line) => (
                <li className="poema__line" key={line}>
                  {line}
                </li>
              ))}
            </ol>
            <figcaption className="craft-note">{NOSOTRXS.poemaCaption}</figcaption>
          </figure>
        </div>
      </section>

      <section className="section surface-cream" aria-labelledby="personas">
        <div className="wrap">
          <div className="section-heading">
            <p className="eyebrow">{NOSOTRXS.personasEyebrow}</p>
            <h2 className="h2" id="personas">
              {NOSOTRXS.personasHeading}
            </h2>
            <p className="lead">{NOSOTRXS.personasIntro}</p>
          </div>

          <ul className="person-grid">
            {team.map((person) => (
              <li className="person-card" key={person.id}>
                {person.imageUrl ? (
                  <Image
                    className="person-card__image"
                    src={person.imageUrl}
                    alt={person.imageAlt || ""}
                    width={720}
                    height={720}
                    unoptimized
                  />
                ) : (
                  <div
                    className="person-card__portrait"
                    role="img"
                    aria-label={`Retrato pendiente de ${person.name}`}
                  />
                )}
                <div className="person-card__body">
                  <p className="craft-note person-card__role">{person.role}</p>
                  <h3>{person.name}</h3>
                  <p className="body-copy">{person.aboutMe}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
