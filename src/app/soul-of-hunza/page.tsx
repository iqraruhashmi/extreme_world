import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, HeartHandshake } from "lucide-react";
import { getSiteData } from "@/lib/content";
import SoulInquiryForm from "@/components/soul-inquiry-form";
import { SectionHeading, TourCard } from "@/components/cards";

export const metadata: Metadata = {
  title: "The Soul of Hunza | Authentic Hunza Cultural Tours",
  description:
    "Don't just visit Hunza. Live Hunza through traditional food, music, family hospitality, village life and heritage with local hosts.",
};
export const dynamic = "force-dynamic";

export default async function SoulPage({
  searchParams,
}: {
  searchParams: Promise<{ experience?: string }>;
}) {
  const [{ experiences, tours }, params] = await Promise.all([getSiteData(), searchParams]);
  const soulOptions = [
    { group: "Hunza experiences", items: experiences.map((e) => e.title) },
    { group: "Soul of Hunza packages", items: tours.filter((t) => t.signature).map((t) => t.title) },
  ];
  const preselect = soulOptions.flatMap((g) => g.items).includes(params.experience || "") ? params.experience! : "";

  return (
    <>
      <section className="page-hero signature-hero">
        <Image
          src="/images/hunza-autumn.jpg"
          alt="Traditional village and orchards in Hunza Valley"
          width={1600}
          height={1067}
          priority
        />
        <div className="container">
          <div className="breadcrumbs">
            <Link href="/">HOME</Link> / THE SOUL OF HUNZA
          </div>
          <span className="eyebrow light-eyebrow">
            <i />
            OUR SIGNATURE EXPERIENCE
          </span>
          <h1>
            DON’T JUST VISIT HUNZA.
            <br />
            <em>LIVE HUNZA.</em>
          </h1>
          <p>
            Discover the real Hunza through its people, traditional food, music, mountain villages, family hospitality
            and everyday stories. Experience a culture that cannot be understood through photographs alone.
          </p>
          <div style={{ marginTop: 28 }}>
            <Link href="#experiences" className="button button-gold">
              DISCOVER THE EXPERIENCE <ArrowRight size={16} />
            </Link>
          </div>
          <div className="signature-glimpses">
            <div>
              <Image
                src="/images/hunza-chapchor.jpg"
                alt="Chapchor, a traditional Hunza and Nagar dish"
                width={320}
                height={200}
              />
              <span>FLAVOURS OF HUNZA</span>
            </div>
            <div>
              <Image
                src="/images/hunza-orchard.jpg"
                alt="An apricot orchard in Hunza Valley"
                width={320}
                height={200}
              />
              <span>LIFE IN THE ORCHARDS</span>
            </div>
          </div>
        </div>
      </section>

      <section className="page-content">
        <div className="container">
          <div className="signature-intro">
            <span className="eyebrow">
              <i />
              MORE THAN A JOURNEY
            </span>
            <h2>
              Come closer to the <em>real Hunza.</em>
            </h2>
            <p>
              There’s a side of Hunza you can’t find in a photograph. It lives in a welcome at the door, the scent of
              fresh bread, a song shared at dusk and stories passed from one generation to the next. With roots in
              Hunza, we invite you to experience it with curiosity, care and an open heart.
            </p>
          </div>

          <div className="experience-list" id="experiences">
            {experiences.map((e, i) => (
              <article className="experience-row" id={e.slug} key={e.slug}>
                <div className="experience-image">
                  <Image
                    src={e.image}
                    alt={e.imageAlt || e.title}
                    width={900}
                    height={600}
                    loading="lazy"
                  />
                </div>
                <div className="experience-copy">
                  <span className="eyebrow">
                    <i />
                    {String(i + 1).padStart(2, "0")} / {e.eyebrow}
                  </span>
                  <h2>{e.title}</h2>
                  <p>{e.description}</p>
                  <ul>
                    {e.details.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                  <Link
                    href={`/soul-of-hunza?experience=${encodeURIComponent(e.title)}#soul-inquiry`}
                    className="text-link"
                  >
                    INQUIRE ABOUT THIS EXPERIENCE <ArrowRight size={15} />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <div className="notice">
            <HeartHandshake size={24} style={{ marginBottom: 10, color: "#a98a5d" }} />
            <strong>People and communities come first.</strong> Family visits, homestays, performances and workshops are
            arranged with willing local hosts, with respect for privacy, traditions and consent. We are committed to
            paying hosts and performers fairly. Harvests and other activities are seasonal; music, meals and hosted
            encounters are available on request and subject to availability.
          </div>

          <div className="related-section">
            <SectionHeading
              eyebrow="EXPERIENCE THE REAL HUNZA"
              title={
                <>
                  A journey into the <em>heart of Hunza.</em>
                </>
              }
              text="Choose an introduction, a deeper immersion or a completely private journey."
              link="/tours"
              linkLabel="ALL JOURNEYS"
            />
            <div className="tour-grid">
              {tours
                .filter((t) => t.signature)
                .map((t) => (
                  <TourCard
                    key={t.slug}
                    tour={t}
                    cta="inquire"
                    inquireHref={`/soul-of-hunza?experience=${encodeURIComponent(t.title)}#soul-inquiry`}
                  />
                ))}
            </div>
          </div>
        </div>
      </section>

      <section className="page-content soul-inquiry-section" id="soul-inquiry">
        <div className="container contact-grid">
          <div className="contact-intro">
            <span className="eyebrow">
              <i />
              PERSONALISED EXPERIENCES
            </span>
            <h2>
              Inquire about the <em>Soul of Hunza.</em>
            </h2>
            <p>
              Tell us which experiences or packages interest you. We&apos;ll talk through your dates, pace and the
              people you&apos;d like to meet, then send a personal proposal.
            </p>
            <div className="notice">
              Soul of Hunza is arranged personally with local hosts, so we respond to every inquiry individually rather
              than taking instant bookings.
            </div>
          </div>
          <SoulInquiryForm key={preselect || "none"} options={soulOptions} initialExperience={preselect} />
        </div>
      </section>

      <section className="cta-section">
        <div className="container cta-inner">
          <div>
            <span className="eyebrow light-eyebrow">
              <i />
              LET&apos;S CREATE SOMETHING MEANINGFUL
            </span>
            <h2>
              Ready to <em>live Hunza?</em>
            </h2>
            <p>Tell us what you’re dreaming of and we’ll help make it yours.</p>
          </div>
          <Link href="#soul-inquiry" className="button button-gold">
            SEND AN INQUIRY <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>
    </>
  );
}
