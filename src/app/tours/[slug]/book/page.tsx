import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOpenDepartures, getTourBySlug, hasConfiguredDepartures } from "@/lib/tours-db";
import BookingForm from "@/components/booking-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Book Your Tour", robots: { index: false, follow: true } };
type Props = { params: Promise<{ slug: string }> };

export default async function BookTourPage({ params }: Props) {
  const { slug } = await params;
  const tour = await getTourBySlug(slug);
  if (!tour || !tour.id) notFound();
  const listing = tour.section === "trekking" ? { href: "/trekking-tours", label: "TREKKING" } : { href: "/tours", label: "OUR TOURS" };
  const [scheduled, departures] = await Promise.all([hasConfiguredDepartures(tour.id), getOpenDepartures(tour.id)]);
  return <>
    <section className="page-hero"><img src={tour.image} alt={tour.imageAlt} /><div className="container"><div className="breadcrumbs"><Link href="/">HOME</Link> / <Link href={listing.href}>{listing.label}</Link> / <Link href={`/tours/${tour.slug}`}>{tour.title}</Link> / BOOK</div><span className="eyebrow light-eyebrow"><i />SECURE YOUR PLACE</span><h1>Book <em>{tour.title}.</em></h1><p>Complete your details, review the summary and send your booking request. Our team confirms availability before your booking is confirmed.</p></div></section>
    <section className="page-content"><div className="container">
      {tour.bookingEnabled === false ? <div className="empty-state"><h2 style={{ fontSize: 34 }}>Online booking is closed for this tour.</h2><p style={{ margin: "14px 0 22px" }}>Please contact our team for availability.</p><Link className="button button-dark" href={`/contact?tour=${encodeURIComponent(tour.title)}&slug=${tour.slug}`}>CONTACT US</Link></div>
        : <BookingForm tour={{ slug: tour.slug, title: tour.title, image: tour.image, imageAlt: tour.imageAlt, duration: tour.duration, priceUsd: tour.priceUsdValue ?? null, priceBasis: tour.priceBasis ?? null, maxGroupSize: tour.maxGroupSize ?? null }} departures={departures} scheduled={scheduled} />}
    </div></section>
  </>;
}
