import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Our Story & Local Roots",
  description:
    "Meet EXTREME WORLD: a travel company with roots in Hunza and a passion for meaningful, responsible travel in Northern Pakistan.",
};

export default function AboutPage() {
  return (
    <>
      <section className="page-hero">
        <Image
          src="/images/hunza-village.jpg"
          alt="Karimabad village and the mountains of Hunza"
          width={1600}
          height={1200}
          priority
        />
        <div className="container">
          <div className="breadcrumbs">
            <Link href="/">HOME</Link> / OUR STORY
          </div>
          <span className="eyebrow light-eyebrow">
            <i />
            ROOTED IN HUNZA
          </span>
          <h1>
            A connection that <em>runs deep.</em>
          </h1>
          <p>
            We believe that the most meaningful journeys begin with a genuine connection to a place and its people.
          </p>
        </div>
      </section>

      <section className="page-content">
        <div className="container">
          <div className="prose">
            <span className="eyebrow">
              <i />
              OUR STORY
            </span>
            <h2>
              Born from the mountains. <em>Made for connection.</em>
            </h2>
            <p className="article-lead">
              EXTREME WORLD was born from a deep connection with the spectacular mountains and remarkable communities of
              Northern Pakistan.
            </p>
            <p>
              With roots in Hunza, we believe the true beauty of travel goes beyond landscapes. It lives in the warmth
              of local hospitality, the taste of traditional food, the sound of local music and the stories shared by
              mountain communities.
            </p>
            <p>
              Our mission is to connect travelers from around the world with the natural beauty and authentic culture of
              Pakistan through meaningful, memorable and responsible travel experiences.
            </p>

            <div className="tour-gallery" style={{ margin: "32px 0" }}>
              <Image
                src="/images/baltit.jpg"
                alt="Historic Baltit Fort overlooking Karimabad in Hunza"
                width={640}
                height={480}
                loading="lazy"
              />
              <Image
                src="/images/hunza-orchard.jpg"
                alt="Apricot orchards in a traditional Hunza village"
                width={640}
                height={480}
                loading="lazy"
              />
              <Image
                src="/images/hunza-chapchor.jpg"
                alt="Traditional Hunza chapshuro prepared in a local kitchen"
                width={640}
                height={480}
                loading="lazy"
              />
            </div>

            <h2>Our local roots</h2>
            <p>
              Our founder is originally from Hunza, Gilgit-Baltistan. That connection shapes the way we see travel: not
              as a checklist of sights, but as a chance to understand the place and connect with the people who call it
              home.
            </p>

            <h2>Our mission</h2>
            <p>
              To introduce travelers to the landscapes, cultures and communities of Northern Pakistan through journeys
              that are thoughtful, personal and genuinely memorable.
            </p>

            <h2>Our vision</h2>
            <p>
              A world where travel builds understanding, celebrates cultural heritage and supports the communities that
              welcome us.
            </p>

            <h2>Our values</h2>
            <p>
              Curiosity, care, transparency and respect guide our approach. We value local voices, honest communication
              and the time to experience a place beyond its most familiar views.
            </p>

            <h2 id="responsible">Responsible tourism</h2>
            <p>
              We work to arrange encounters with willing hosts, respecting privacy, traditions and consent. We believe
              local hosts and performers should be paid fairly. Seasonal activities and community experiences are
              arranged on request and depend on availability.
            </p>

            <h2>Our commitment to travelers</h2>
            <p>
              We aim to provide clear itineraries and transparent, personalized quotes, along with practical guidance
              about safety, seasonal conditions and accessibility. English-speaking guide options can be discussed when
              planning your journey. Plans and services are confirmed in writing before a reservation is made.
            </p>

            <Link href="/contact" className="text-link" style={{ marginTop: 25 }}>
              PLAN A JOURNEY WITH US <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
