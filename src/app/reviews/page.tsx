import type { Metadata } from "next";
import Link from "next/link";
import { getSiteData } from "@/lib/content";
import { getApprovedReviews } from "@/lib/reviews";
import { ReviewCard, ReviewForm, Stars } from "@/components/reviews";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Traveller Reviews", description: "Read genuine reviews from travellers who explored Hunza, Skardu and Northern Pakistan with EXTREME WORLD, and share your own experience." };

export default async function ReviewsPage() {
  const [{ tours }, approved] = await Promise.all([getSiteData(), getApprovedReviews()]);
  const average = approved.length ? approved.reduce((sum, review) => sum + review.rating, 0) / approved.length : 0;
  return <>
    <section className="page-hero"><img src="/images/hunza-autumn.jpg" alt="Autumn colours in a Hunza village" /><div className="container"><div className="breadcrumbs"><Link href="/">HOME</Link> / REVIEWS</div><span className="eyebrow light-eyebrow"><i />THE STORIES WE SHARE</span><h1>Traveller <em>reviews.</em></h1><p>Genuine words from people who journeyed with us — and a place to share your own.</p></div></section>
    <section className="page-content"><div className="container">
      <div className="section-heading"><div><span className="eyebrow"><i />IN THEIR WORDS</span><h2>From our <em>travellers.</em></h2></div>{approved.length > 0 && <div className="review-summary"><Stars rating={Math.round(average)} size={17} /><span>{average.toFixed(1)} average · {approved.length} {approved.length === 1 ? "review" : "reviews"}</span></div>}</div>
      {approved.length ? <div className="review-grid">{approved.map((review) => <ReviewCard key={review.id} review={review} />)}</div> : <div className="empty-state">No reviews have been published yet. Travelled with us? Be the first to share your experience below.</div>}
      <div className="contact-grid review-write">
        <div className="contact-intro"><span className="eyebrow"><i />SHARE YOUR JOURNEY</span><h2>Travelled with <em>us?</em></h2><p>Your experience helps future travellers and the communities who welcomed you. Tell us about your trip — every review is read by our team before it appears here.</p></div>
        <ReviewForm tripOptions={[...tours.map((tour) => tour.title), "Custom Tour"]} />
      </div>
    </div></section>
  </>;
}
