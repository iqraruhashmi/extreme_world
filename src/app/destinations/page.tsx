import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getSiteData } from "@/lib/content";
import { regionNames } from "@/lib/data";
import { DestinationCatalog } from "@/components/catalog";

export const metadata: Metadata = {
  title: "Northern Pakistan Destinations",
  description:
    "Explore Hunza, Skardu, Swat, Kashmir and the spectacular valleys, lakes and mountains of Northern Pakistan.",
};
export const dynamic = "force-dynamic";

export default async function DestinationsPage() {
  const { destinations } = await getSiteData();
  const regions = Array.from(new Set([...regionNames, ...destinations.map((d) => d.region)]));
  return (
    <>
      <section className="page-hero">
        <Image
          src="/images/hunza-valley.jpg"
          alt="River winding through Hunza Valley"
          width={1600}
          height={1068}
          priority
        />
        <div className="container">
          <div className="breadcrumbs">
            <Link href="/">HOME</Link> / DESTINATIONS
          </div>
          <span className="eyebrow light-eyebrow">
            <i />
            THE JOURNEY BEGINS HERE
          </span>
          <h1>
            Places that move <em>you.</em>
          </h1>
          <p>
            From mountain passes and turquoise lakes to villages full of life, discover the extraordinary diversity of
            Northern Pakistan.
          </p>
        </div>
      </section>
      <section className="page-content">
        <div className="container">
          <DestinationCatalog items={destinations} regions={regions} />
        </div>
      </section>
    </>
  );
}
