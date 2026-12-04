import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Footprints, Mountain, ShieldCheck } from "lucide-react";
import { getSiteData } from "@/lib/content";
import { getPublishedTours } from "@/lib/tours-db";
import { SectionHeading, TourCard } from "@/components/cards";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Trekking Tours in Northern Pakistan",
  description:
    "Explore Fairy Meadows, Karakoram trekking and tailor-made mountain expeditions with clear route planning, seasonal guidance and personalized quotes.",
};

export default async function TrekkingToursPage() {
  const [{ destinations }, trekkingTours] = await Promise.all([getSiteData(), getPublishedTours("trekking")]);
  const routeNames = ["Fairy Meadows", "Rakaposhi Base Camp", "Rush Lake", "K2 Base Camp", "Concordia", "Snow Lake"];
  const routes = destinations.filter((destination) => routeNames.includes(destination.name));
  return (
    <>
      <section className="page-hero signature-hero">
        <Image
          src="/images/nanga-parbat.jpg"
          alt="Sunrise on Nanga Parbat, northern Pakistan"
          width={1600}
          height={1067}
          priority
        />
        <div className="container">
          <div className="breadcrumbs">
            <Link href="/">HOME</Link> / TREKKING TOURS
          </div>
          <span className="eyebrow light-eyebrow">
            <i />
            TAKE THE TRAIL LESS ORDINARY
          </span>
          <h1>
            Trekking <em>Tours.</em>
          </h1>
          <p>
            From forest paths beneath Nanga Parbat to ambitious Karakoram treks, find a mountain journey that matches
            your experience, pace and sense of adventure.
          </p>
          <a href="#trekking-collection" className="button button-outline-light" style={{ marginTop: 25 }}>
            FIND YOUR TREK <ArrowRight size={15} />
          </a>
        </div>
      </section>
      <section className="page-content">
        <div className="container">
          <div className="custom-how">
            <div>
              <Footprints size={22} />
              <span>
                YOUR PACE
                <small>Routes matched to your fitness and experience.</small>
              </span>
            </div>
            <div>
              <Mountain size={22} />
              <span>
                YOUR MOUNTAIN JOURNEY
                <small>Season, altitude and access considered.</small>
              </span>
            </div>
            <div>
              <ShieldCheck size={22} />
              <span>
                THOUGHTFUL PREPARATION
                <small>Clear itineraries and practical guidance.</small>
              </span>
            </div>
          </div>
          <div id="trekking-collection">
            <SectionHeading
              eyebrow="THE TREKKING COLLECTION"
              title={
                <>
                  Find your kind of <em>adventure.</em>
                </>
              }
              text="Explore our mountain journeys, review the details, then book your trek online."
            />
            {trekkingTours.length ? (
              <div className="tour-grid">
                {trekkingTours.map((tour) => (
                  <TourCard key={tour.slug} tour={tour} />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <p>Tell us the mountain journey you have in mind and we will help plan a suitable route.</p>
                <Link href="/contact?interest=Trekking" className="text-link">
                  ASK OUR TRAVEL TEAM <ArrowRight size={15} />
                </Link>
              </div>
            )}
          </div>
          <div className="related-section">
            <SectionHeading
              eyebrow="MOUNTAIN PLACES TO EXPLORE"
              title={
                <>
                  Where the trail <em>takes you.</em>
                </>
              }
              text="These are route ideas, not interchangeable day trips. Explore each place and ask us about season, permits, altitude and the time needed."
            />
            <div className="directory-grid">
              {routes.map((place) => (
                <Link className="directory-item" key={place.slug} href={`/destinations/${place.slug}`}>
                  <div>
                    <span>{place.region.toUpperCase()}</span>
                    <h3>{place.name}</h3>
                    <small>{place.difficulty}</small>
                  </div>
                  <ArrowUpRight size={17} />
                </Link>
              ))}
            </div>
          </div>
          <div className="notice">
            Trekking and mountain travel carry inherent risks. High-altitude routes require suitable fitness,
            acclimatization, appropriate guides, equipment and any necessary permits. Some routes are technical
            expeditions rather than beginner hikes. We will discuss current conditions and suitability before proposing
            your itinerary.
          </div>
        </div>
      </section>
      <section className="cta-section">
        <div className="container cta-inner">
          <div>
            <span className="eyebrow light-eyebrow">
              <i />A TRAIL MADE AROUND YOU
            </span>
            <h2>
              Plan your own <em>mountain journey.</em>
            </h2>
            <p>Select the places that inspire you and let our travel team help shape a practical trek.</p>
          </div>
          <Link className="button button-gold" href="/customTour">
            BUILD A CUSTOM TOUR <ArrowUpRight size={15} />
          </Link>
        </div>
      </section>
    </>
  );
}
