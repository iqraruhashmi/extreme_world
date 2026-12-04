import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ArrowRight, Clock3, MapPin } from "lucide-react";
import type { Destination, Tour, Article } from "@/lib/data";
import { Price, RatingStars } from "@/components/currency";

export function SectionHeading({
  eyebrow,
  title,
  text,
  link,
  linkLabel,
  center = false,
}: {
  eyebrow: string;
  title: React.ReactNode;
  text?: string;
  link?: string;
  linkLabel?: string;
  center?: boolean;
}) {
  return (
    <div className={`section-heading ${center ? "center" : ""}`}>
      <div>
        <span className="eyebrow">
          <i />
          {eyebrow}
        </span>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </div>
      {link && (
        <Link className="text-link" href={link}>
          {linkLabel || "EXPLORE MORE"} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  );
}

export function DestinationCard({ item, label }: { item: Destination; label?: string }) {
  return (
    <Link href={`/destinations/${item.slug}`} className="destination-card image-hover">
      <Image
        src={item.image}
        alt={item.imageAlt || `${item.name} in ${item.region}`}
        width={640}
        height={480}
        sizes="(max-width: 600px) 100vw, (max-width: 1024px) 50vw, 25vw"
        loading="lazy"
      />
      <div className="image-shade" />
      <div className="destination-card-top">
        <span>{label || item.region.toUpperCase()}</span>
        <span className="round-arrow">
          <ArrowUpRight size={17} />
        </span>
      </div>
      <div className="destination-card-bottom">
        <span>
          <MapPin size={12} /> {item.region.toUpperCase()}
        </span>
        <h3>{item.name}</h3>
        <p>
          Discover this place <ArrowRight size={14} />
        </p>
      </div>
    </Link>
  );
}

export type TourCta = "book" | "inquire";

/** Compact, modern tour card. Regular tours & trekking → Book Now; Soul of Hunza → Inquiry. */
export function TourCard({
  tour,
  cta = "book",
  inquireHref,
}: {
  tour: Tour;
  cta?: TourCta;
  inquireHref?: string;
}) {
  const unitSuffix = tour.priceBasis === "per_group" ? "/group" : "/person";
  const priceUsd = tour.priceUsdValue && tour.priceUsdValue > 0 ? tour.priceUsdValue : 290;

  return (
    <article className="tour-card">
      <Link className="tour-image image-hover" href={`/tours/${tour.slug}`}>
        <Image
          src={tour.image || "/images/hunza-hero.jpg"}
          alt={tour.imageAlt || tour.title}
          width={640}
          height={420}
          sizes="(max-width: 640px) 100vw, (max-width: 1080px) 50vw, 33vw"
          loading="lazy"
        />
        <div className="tour-image-overlay" aria-hidden="true" />
        <span className="tour-badge">
          {tour.signature ? "SIGNATURE COLLECTION" : tour.category.toUpperCase()}
        </span>
      </Link>

      <div className="tour-content">
        <div className="tour-top-bar">
          <span className="tour-duration">
            <Clock3 size={13} />
            {tour.duration}
          </span>
          <RatingStars avg={tour.ratingAvg} count={tour.ratingCount} size={12} showNewBadge />
        </div>

        <Link href={`/tours/${tour.slug}`} className="tour-title-link">
          <h3>{tour.title}</h3>
        </Link>

        <div className="tour-bottom">
          <div className="tour-price-block">
            <small>Starting from</small>
            <strong>
              <Price usd={priceUsd} suffix={unitSuffix} />
            </strong>
          </div>

          {cta === "book" ? (
            <Link
              className="tour-book-btn"
              href={`/tours/${tour.slug}/book`}
              aria-label={`Book ${tour.title}`}
            >
              <span>Book Now</span>
              <ArrowRight size={13} />
            </Link>
          ) : (
            <Link
              className="tour-book-btn tour-inquire-btn"
              href={inquireHref || `/contact?tour=${encodeURIComponent(tour.title)}`}
              aria-label={`Inquire about ${tour.title}`}
            >
              <span>Inquire</span>
              <ArrowRight size={13} />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export function ArticleCard({ article }: { article: Article }) {
  return (
    <article className="article-card">
      <Link href={`/journal/${article.slug}`} className="article-image image-hover">
        <Image
          src={article.image}
          alt={article.imageAlt || article.title}
          width={640}
          height={420}
          sizes="(max-width: 600px) 100vw, 33vw"
          loading="lazy"
        />
      </Link>
      <div className="article-meta">
        {article.category} <span>—</span> {article.readTime}
      </div>
      <Link href={`/journal/${article.slug}`}>
        <h3>{article.title}</h3>
      </Link>
      <p>{article.excerpt}</p>
      <Link href={`/journal/${article.slug}`} className="text-link">
        READ THE STORY <ArrowRight size={15} />
      </Link>
    </article>
  );
}
