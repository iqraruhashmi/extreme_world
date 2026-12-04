import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { getSiteData } from "@/lib/content";
import { isAdmin } from "@/lib/auth";
import { TourCard, SectionHeading } from "@/components/cards";

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { destinations } = await getSiteData();
  const d = destinations.find((x) => x.slug === slug);
  const title = d ? d.seoTitle || `${d.name} Travel Guide` : "Destination";
  const description = d
    ? d.seoDescription ||
      d.shortDescription ||
      `Explore ${d.name} in ${d.region}. Discover travel seasons, activities and tailor-made tours with EXTREME WORLD.`
    : "Explore Northern Pakistan.";
  return {
    title,
    description,
    ...(d
      ? {
          openGraph: {
            title: `${title} | EXTREME WORLD`,
            description,
            images: [{ url: d.image, alt: d.imageAlt }],
          },
        }
      : {}),
  };
}

export default async function DestinationDetail({ params }: Props) {
  const { slug } = await params;
  const admin = await isAdmin();
  const { destinations, tours } = await getSiteData({ includeDrafts: admin });
  const d = destinations.find((x) => x.slug === slug);
  if (!d) notFound();
  const isDraft = d.hidden === true || d.status === "draft";
  const related = d.relatedTours
    .map((s) => tours.find((t) => t.slug === s))
    .filter((t): t is NonNullable<typeof t> => !!t);

  return (
    <>
      {isDraft && (
        <div className="draft-banner" role="status">
          Draft preview — only administrators can see this destination. Publish it from the Admin Dashboard to make it
          public.
        </div>
      )}
      <section className="page-hero signature-hero">
        <Image src={d.image} alt={d.imageAlt || d.name} width={1600} height={1067} priority />
        <div className="container">
          <div className="breadcrumbs">
            <Link href="/">HOME</Link> / <Link href="/destinations">DESTINATIONS</Link> / {d.name}
          </div>
          <span className="eyebrow light-eyebrow">
            <i />
            {d.region}
            {d.country ? ` · ${d.country.toUpperCase()}` : ""}
          </span>
          <h1>
            Discover <em>{d.name}.</em>
          </h1>
          <p>{d.shortDescription || d.description}</p>
        </div>
      </section>

      <section className="page-content">
        <div className="container">
          <div className="detail-grid">
            <div className="detail-main">
              <span className="eyebrow">
                <i />A PLACE TO REMEMBER
              </span>
              <h2>
                Welcome to <em>{d.name}.</em>
              </h2>
              {d.categories && d.categories.length > 0 && (
                <div className="tag-list">
                  {d.categories.map((cat) => (
                    <span key={cat}>{cat}</span>
                  ))}
                </div>
              )}
              {d.description.split(/\n{2,}/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
              <p className="detail-hero-caption">PHOTOGRAPH: {d.imageCaption.toUpperCase()}</p>

              {d.highlights && d.highlights.length > 0 && (
                <>
                  <h3>Destination highlights</h3>
                  <ul className="tour-highlights">
                    {d.highlights.map((item) => (
                      <li key={item}>
                        <Check size={15} />
                        {item}
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <h3>What to experience</h3>
              <div className="tag-list">
                {d.activities.map((a) => (
                  <span key={a}>{a}</span>
                ))}
              </div>

              <h3>Travel information</h3>
              <p>{d.travelInfo}</p>
              <div className="notice">
                Conditions can change quickly in the mountains. High-altitude activities require suitable preparation,
                local guidance, and any necessary permits. Ask us for the latest route advice.
              </div>

              {d.gallery && d.gallery.length > 0 && (
                <>
                  <h3>Gallery</h3>
                  <div className="tour-gallery">
                    {d.gallery.map((src, i) => (
                      <Image key={src} src={src} alt={`${d.name} photo ${i + 1}`} width={640} height={480} loading="lazy" />
                    ))}
                  </div>
                </>
              )}

              {d.nearby && d.nearby.length > 0 && (
                <>
                  <h3>More to explore in {d.region}</h3>
                  <div className="tag-list">
                    {d.nearby.map((n) => {
                      const item = destinations.find((x) => x.name === n && x.region === d.region);
                      return item ? (
                        <Link className="text-link" key={n} href={`/destinations/${item.slug}`}>
                          {n} <ArrowUpRight size={13} />
                        </Link>
                      ) : (
                        <span key={n}>{n}</span>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <aside className="detail-sidebar">
              <span className="eyebrow">
                <i />
                AT A GLANCE
              </span>
              <h3>Plan your visit</h3>
              <div className="fact-row">
                <small>REGION</small>
                <span>
                  {d.region}
                  {d.country ? `, ${d.country}` : ""}
                </span>
              </div>
              <div className="fact-row">
                <small>BEST TIME TO VISIT</small>
                <span>{d.season}</span>
              </div>
              <div className="fact-row">
                <small>TRAVEL DIFFICULTY</small>
                <span>{d.difficulty}</span>
              </div>
              <div className="fact-row">
                <small>EXPERIENCES</small>
                <span>{d.activities.join(" · ")}</span>
              </div>
              <Link className="button button-dark" href={`/contact?destination=${encodeURIComponent(d.name)}`}>
                INQUIRE ABOUT {d.name.toUpperCase()} <ArrowRight size={16} />
              </Link>
            </aside>
          </div>

          {related.length > 0 && (
            <div className="related-section">
              <SectionHeading
                eyebrow="MAKE IT A JOURNEY"
                title={
                  <>
                    Explore related <em>journeys.</em>
                  </>
                }
                link="/tours"
                linkLabel="ALL TOURS"
              />
              <div className="tour-grid">
                {related.map((t) => (
                  <TourCard key={t.slug} tour={t} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
