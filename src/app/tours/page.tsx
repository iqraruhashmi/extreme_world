import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getPublishedTours } from "@/lib/tours-db";
import { TourCatalog } from "@/components/catalog";

export const metadata: Metadata = {
  title: "Northern Pakistan Tour Packages",
  description:
    "Explore cultural Hunza tours, Skardu holidays, private journeys and mountain trekking experiences in Pakistan.",
};
export const dynamic = "force-dynamic";

export default async function ToursPage() {
  const tours = await getPublishedTours("tours");
  return (
    <>
      <section className="page-hero">
        <Image
          src="/images/passu.jpg"
          alt="Passu Cones in Upper Hunza"
          width={1600}
          height={1200}
          priority
        />
        <div className="container">
          <div className="breadcrumbs">
            <Link href="/">HOME</Link> / OUR TOURS
          </div>
          <span className="eyebrow light-eyebrow">
            <i />
            THOUGHTFULLY MADE, JUST FOR YOU
          </span>
          <h1>
            Journeys with <em>meaning.</em>
          </h1>
          <p>From the soul of Hunza to the farthest mountain paths, find a journey that feels like yours.</p>
        </div>
      </section>
      <section className="page-content">
        <div className="container">
          <TourCatalog items={tours} />
        </div>
      </section>
    </>
  );
}
