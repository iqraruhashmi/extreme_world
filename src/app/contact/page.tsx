import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { getSiteData } from "@/lib/content";
import { parsePlaceSlugs, selectedDestinations } from "@/lib/customTour";
import JourneyForm from "@/components/journey-form";
import WhatsAppLink from "@/components/whatsapp-link";
import { WHATSAPP_MESSAGE } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Contact Us | EXTREME WORLD",
  description: "Contact EXTREME WORLD at extremeworld203@gmail.com for questions, travel assistance, or custom Northern Pakistan journeys.",
};
export const dynamic = "force-dynamic";

type Props = {
  searchParams: Promise<{
    tour?: string;
    slug?: string;
    destination?: string;
    interest?: string;
    type?: string;
    places?: string;
    sent?: string;
  }>;
};

export default async function ContactPage({ searchParams }: Props) {
  const [params, { tours, destinations, settings }] = await Promise.all([searchParams, getSiteData()]);
  const chosen = selectedDestinations(destinations, parsePlaceSlugs(params.places));
  const custom = params.type === "custom" || chosen.length > 0;
  const requests = [
    custom
      ? "Please help plan a practical custom tour around my selected destinations."
      : params.type === "private"
        ? "I would like to plan a private, customized journey."
        : "",
    params.interest ? `I am interested in ${params.interest.slice(0, 500)}.` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const contactEmail = settings.email?.trim() || "extremeworld203@gmail.com";
  const contactPhone = settings.phone?.trim() || "+92 348 5061935";
  const whatsappClean = (settings.whatsapp || "+923485061935").replace(/\D/g, "");

  return (
    <>
      <section className="page-hero">
        <Image
          src="/images/hunza-viewpoint.jpg"
          alt="Eagle's Nest viewpoint overlooking Hunza Valley and Karakoram peaks"
          width={1600}
          height={1067}
          priority
        />
        <div className="container">
          <div className="breadcrumbs">
            <Link href="/">HOME</Link> / CONTACT US
          </div>
          <span className="eyebrow light-eyebrow">
            <i />
            GET IN TOUCH
          </span>
          <h1>
            Let&apos;s start a <em>conversation.</em>
          </h1>
          <p>
            Whether you have a question about our tours, need travel advice, or want to plan a custom journey through
            Northern Pakistan, our team in Hunza is ready to help.
          </p>
        </div>
      </section>

      <section className="page-content">
        <div className="container contact-grid">
          <div className="contact-intro">
            <span className="eyebrow">
              <i />
              DIRECT CONTACT
            </span>
            <h2>
              We&apos;d love to hear <em>from you.</em>
            </h2>
            <p>
              Send us a message using the contact form or reach out directly via email or WhatsApp. All messages
              submitted through our form are delivered straight to <strong>{contactEmail}</strong>.
            </p>

            <div className="contact-info-cards">
              <a href={`mailto:${contactEmail}`} className="contact-info-card">
                <span className="contact-card-icon">
                  <Mail size={19} />
                </span>
                <div>
                  <small>EMAIL US</small>
                  <strong>{contactEmail}</strong>
                </div>
              </a>

              <a href={`tel:${contactPhone.replace(/\s+/g, "")}`} className="contact-info-card">
                <span className="contact-card-icon">
                  <Phone size={19} />
                </span>
                <div>
                  <small>CALL US</small>
                  <strong>{contactPhone}</strong>
                </div>
              </a>

              <WhatsAppLink
                href={`https://wa.me/${whatsappClean}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`}
                className="contact-info-card"
              >
                <span className="contact-card-icon">
                  <MessageCircle size={19} />
                </span>
                <div>
                  <small>WHATSAPP SUPPORT</small>
                  <strong>Chat on WhatsApp ({contactPhone})</strong>
                </div>
              </WhatsAppLink>

              <div className="contact-info-card">
                <span className="contact-card-icon">
                  <MapPin size={19} />
                </span>
                <div>
                  <small>OUR LOCATION</small>
                  <strong>Hunza, Gilgit-Baltistan, Pakistan</strong>
                </div>
              </div>
            </div>
          </div>

          <JourneyForm
            tours={tours}
            destinations={destinations}
            initialTour={custom ? "Custom Tour" : params.tour || ""}
            initialDestination={chosen[0]?.name || params.destination || ""}
            initialRequests={requests}
            selectedPlaces={chosen}
            tourSlug={!custom && params.slug && /^[a-z0-9-]{1,180}$/.test(params.slug) ? params.slug : ""}
            initiallySent={params.sent === "1"}
          />
        </div>
      </section>
    </>
  );
}
