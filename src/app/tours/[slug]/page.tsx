import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, X } from "lucide-react";
import { getPublishedTours, getTourBySlug } from "@/lib/tours-db";
import { getApprovedTourReviews } from "@/lib/reviews";
import { isAdmin } from "@/lib/auth";
import { SectionHeading, TourCard } from "@/components/cards";
import TourHeroCarousel from "@/components/tour-hero-carousel";
import { ReviewCard, Stars, TourReviewForm } from "@/components/reviews";
import { Price, RatingStars } from "@/components/currency";
import { PRICE_BASIS_LABEL } from "@/lib/currency";

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tour = await getTourBySlug(slug).catch(() => null);
  if (!tour) return { title: "Tour" };
  return { title: `${tour.title} Tour`, description: tour.summary, openGraph: { title: `${tour.title} | EXTREME WORLD`, description: tour.summary, images: [{ url: tour.image, alt: tour.imageAlt }] } };
}

export default async function TourDetail({ params }: Props) {
  const { slug } = await params;
  const admin = await isAdmin();
  const tour = await getTourBySlug(slug, admin);
  if (!tour) notFound();
  const trekking = tour.section === "trekking";
  const [siblings, reviews] = await Promise.all([getPublishedTours(tour.section), tour.id ? getApprovedTourReviews(tour.id) : Promise.resolve([])]);
  const related = siblings.filter((item) => item.slug !== slug && (item.signature === tour.signature || item.category === tour.category)).slice(0, 3);
  const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
  const bookHref = `/tours/${tour.slug}/book`;
  const basis = tour.priceUsdValue && tour.priceBasis ? PRICE_BASIS_LABEL[tour.priceBasis] : undefined;
  const listing = trekking ? { href: "/trekking-tours", label: "TREKKING" } : { href: "/tours", label: "OUR TOURS" };

  return <>
    {tour.status === "draft" && <div className="draft-banner" role="status">Draft preview — only administrators can see this tour. Publish it from the Admin Dashboard to make it public.</div>}
    <TourHeroCarousel images={tour.heroImages?.length ? tour.heroImages : [tour.image]} alt={tour.imageAlt}>
      <div className="container">
        <div className="breadcrumbs"><Link href="/">HOME</Link> / <Link href={listing.href}>{listing.label}</Link> / {tour.title}</div>
        <span className="eyebrow light-eyebrow"><i />{tour.signature ? "EXPERIENCE THE REAL HUNZA" : `${tour.category} JOURNEY`}</span>
        <h1>{tour.title}</h1>
        <p>{tour.summary}</p>
        <div className="tour-hero-chips" aria-label="Tour essentials">
          <span>{tour.duration.toUpperCase()}</span>
          {tour.region && <span>{tour.region.toUpperCase()}</span>}
          {tour.difficulty && <span>{tour.difficulty.toUpperCase()}</span>}
          {tour.startLocation && <span>START: {tour.startLocation}</span>}
          {tour.endLocation && <span>FINISH: {tour.endLocation}</span>}
        </div>
      </div>
    </TourHeroCarousel>
    <section className="page-content">
      <div className="container">
        <div className="detail-grid">
          <div className="detail-main">
            <span className="eyebrow"><i />THE JOURNEY</span>
            <h2>{tour.subtitle}</h2>
            {(tour.description || tour.summary).split(/\n{2,}/).map((paragraph, i) => <p key={i}>{paragraph}</p>)}
            {tour.activities.length > 0 && <div className="tag-list">{tour.activities.map((activity) => <span key={activity}>{activity}</span>)}</div>}
            {tour.highlights && tour.highlights.length > 0 && tour.highlights.join("|") !== tour.activities.join("|") && <><h3>Tour highlights</h3><ul className="tour-highlights">{tour.highlights.map((item) => <li key={item}><Check size={15} />{item}</li>)}</ul></>}
            {tour.route && <><h3>Your route</h3><p>{tour.route}</p></>}

            <h3>Your day-by-day itinerary</h3>
            <p>Consider this a starting point. Your final itinerary is tailored to your dates, interests, host availability, road conditions and weather.</p>
            {tour.durationNotes && <div className="notice">{tour.durationNotes}</div>}
            {tour.arrivalNight && <section className="notice" id="arrival-night" aria-label="Arrival night before Day 1">
              <span className="eyebrow">ARRIVAL NIGHT</span>
              <h4 className="mt-2 font-[var(--serif)] text-2xl font-semibold leading-tight">{tour.arrivalNight.title}</h4>
              <p>{tour.arrivalNight.description}</p>
              {tour.arrivalNight.travelTime && <p><strong>Planning time:</strong> {tour.arrivalNight.travelTime}</p>}
              {tour.arrivalNight.overnight && <p><strong>Overnight:</strong> {tour.arrivalNight.overnight}</p>}
            </section>}
            {tour.itinerary.length ? <ol className="itinerary-list" aria-label="Day-by-day itinerary">{tour.itinerary.map((item, index) => <li className="itinerary-day" key={`${item.title}-${index}`}>
              <span>DAY {String(item.dayNumber || index + 1).padStart(2, "0")}</span>
              <div>
                <h4>{item.title}</h4>
                {item.description && <p>{item.description}</p>}
                {item.image && <Image className="itinerary-day-image" src={item.image} alt={`Day ${item.dayNumber || index + 1}: ${item.title}`} width={720} height={405} loading="lazy" />}
                {(item.travelTime || item.overnight) && <dl className="mt-4 space-y-3 border-l border-[#d9c7a9] pl-4 text-xs leading-relaxed text-[#63716e]">
                  {item.travelTime && <div><dt className="mb-1 text-[9px] font-bold tracking-widest text-[#a98a5d]">PLANNING TIME</dt><dd>{item.travelTime}</dd></div>}
                  {item.overnight && <div><dt className="mb-1 text-[9px] font-bold tracking-widest text-[#a98a5d]">OVERNIGHT</dt><dd>{item.overnight}</dd></div>}
                </dl>}
              </div>
            </li>)}</ol> : <div className="empty-state">A detailed itinerary is available on request.</div>}
            {tour.flightPlan && <><h3>Return flight & recovery days</h3><div className="notice">{tour.flightPlan}</div></>}
            {tour.fairyMeadowsNotes && <><h3>Route & feasibility notes</h3><div className="notice">{tour.fairyMeadowsNotes}</div></>}

            <div className="two-columns inclusions">
              <div><h3>What’s included</h3>{tour.included.length ? <ul>{tour.included.map((item) => <li key={item}><Check size={15} />{item}</li>)}</ul> : <p>Confirmed in your personalized quote.</p>}</div>
              <div><h3>What’s excluded</h3>{tour.excluded.length ? <ul>{tour.excluded.map((item) => <li key={item}><X size={15} />{item}</li>)}</ul> : <p>Confirmed in your personalized quote.</p>}</div>
            </div>
            {tour.travelNotes && <><h3>Before you travel</h3><div className="notice">{tour.travelNotes}</div></>}
            {tour.faqs && tour.faqs.length > 0 && <><h3>Frequently asked questions</h3><div className="tour-faqs">{tour.faqs.map((faq) => <details key={faq.question}><summary>{faq.question}</summary><p>{faq.answer}</p></details>)}</div></>}
            {tour.gallery && tour.gallery.length > 0 && <><h3>Gallery</h3><div className="tour-gallery">{tour.gallery.map((src, i) => <Image key={src} src={src} alt={`${tour.title} photo ${i + 1}`} width={640} height={480} loading="lazy" />)}</div></>}
            <div className="notice">All activities, accommodation, meals and services are subject to availability and will be clearly itemised in your personalized quote. Seasonal activities and community encounters are arranged with willing hosts. An inquiry is not a confirmed reservation.</div>
          </div>
          <aside className="detail-sidebar">
            <span className="eyebrow"><i />THE DETAILS</span>
            <h3>Your journey at a glance</h3>
            <div className="fact-row"><small>DURATION</small><span>{tour.duration}</span></div>
            {tour.startLocation && <div className="fact-row"><small>STARTS IN</small><span>{tour.startLocation}</span></div>}
            {tour.endLocation && <div className="fact-row"><small>ENDS IN</small><span>{tour.endLocation}</span></div>}
            {tour.season && <div className="fact-row"><small>BEST TIME TO VISIT</small><span>{tour.season}</span></div>}
            {tour.difficulty && <div className="fact-row"><small>DIFFICULTY</small><span>{tour.difficulty}</span></div>}
            <div className="fact-row"><small>GROUP SIZE</small><span>{tour.groupSize}{tour.maxGroupSize ? ` · max ${tour.maxGroupSize}` : ""}</span></div>
            <div className="fact-row"><small>ACCOMMODATION</small><span>{tour.accommodation}</span></div>
            <div className="fact-row"><small>TRANSPORT</small><span>{tour.transport}</span></div>
            <div className="fact-row"><small>MEALS</small><span>{tour.meals}</span></div>
            <div className="fact-row tour-price-row"><small>STARTING FROM</small><span><Price usd={tour.priceUsdValue ?? 290} suffix={tour.priceBasis === "per_group" ? "/group" : "/person"} /></span></div>
            <div className="fact-row"><small>TRAVELLER RATING</small><span><RatingStars avg={tour.ratingAvg} count={tour.ratingCount} showNewBadge />{tour.ratingCount ? <> <small>({tour.ratingCount})</small></> : null}</span></div>
            {tour.bookingEnabled === false ? <Link className="button button-dark" href={`/contact?${new URLSearchParams({ tour: tour.title, slug: tour.slug }).toString()}`}>CONTACT US TO BOOK <ArrowRight size={16} /></Link> : <Link className="button button-dark" href={bookHref}>BOOK NOW <ArrowRight size={16} /></Link>}
            <p className="detail-hero-caption">{tour.priceUsdValue ? "Prices convert from USD at today's rate. Bookings are confirmed by our team." : "The price for this tour will be confirmed by our team."}</p>
          </aside>
        </div>

        <section className="tour-reviews" id="reviews" aria-labelledby="tour-reviews-title">
          <div className="section-heading"><div><span className="eyebrow"><i />TRAVELLER REVIEWS</span><h2 id="tour-reviews-title">Reviews of <em>{tour.title}.</em></h2></div>{reviews.length > 0 && <div className="review-summary"><Stars rating={Math.round(average)} size={17} /><span>{average.toFixed(1)} average · {reviews.length} {reviews.length === 1 ? "review" : "reviews"}</span></div>}</div>
          {reviews.length ? <div className="review-grid">{reviews.map((review) => <ReviewCard key={review.id} review={review} showDate />)}</div> : <div className="empty-state">No reviews for this tour yet. Travelled with us on this journey? Be the first to share your experience.</div>}
          <div className="tour-review-submit" id="write-review">
            <div><span className="eyebrow"><i />SHARE YOUR EXPERIENCE</span><h3>Write a review of {tour.title}</h3><p>Your review is checked by our team before it appears above.</p></div>
            {tour.status === "published" ? <TourReviewForm tourSlug={tour.slug} tourTitle={tour.title} /> : <div className="empty-state">Reviews open once this tour is published.</div>}
          </div>
        </section>

        {related.length > 0 && <div className="related-section">
          <SectionHeading eyebrow="MORE WAYS TO DISCOVER" title={<>You may also <em>love.</em></>} link={listing.href} linkLabel={trekking ? "ALL TREKS" : "ALL JOURNEYS"} />
          <div className="tour-grid">{related.map((item) => <TourCard key={item.slug} tour={item} />)}</div>
        </div>}
      </div>
    </section>
  </>;
}
