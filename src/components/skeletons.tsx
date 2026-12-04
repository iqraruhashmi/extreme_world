import type { ReactNode } from "react";

export function SkeletonBox({
  className = "",
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return <div className={`ew-skeleton ${className}`} style={style} aria-hidden="true" />;
}

export function PageHeroSkeleton({ tall = false }: { tall?: boolean }) {
  return (
    <section className={`page-hero ${tall ? "signature-hero" : ""} ew-skeleton-hero`} aria-busy="true" aria-label="Loading page header">
      <div className="container">
        <SkeletonBox className="ew-sk-line" style={{ width: 160, height: 11, marginBottom: 18 }} />
        <SkeletonBox className="ew-sk-line" style={{ width: 220, height: 12, marginBottom: 16 }} />
        <SkeletonBox className="ew-sk-title" style={{ width: "min(560px, 90%)", height: 56, marginBottom: 16 }} />
        <SkeletonBox className="ew-sk-line" style={{ width: "min(480px, 85%)", height: 16, marginBottom: 8 }} />
        <SkeletonBox className="ew-sk-line" style={{ width: "min(380px, 70%)", height: 16 }} />
      </div>
    </section>
  );
}

export function DestinationCardSkeleton() {
  return (
    <div className="destination-card ew-sk-card" aria-hidden="true">
      <SkeletonBox style={{ width: "100%", height: "100%" }} />
    </div>
  );
}

export function TourCardSkeleton() {
  return (
    <article className="tour-card ew-sk-tour-card" aria-hidden="true">
      <SkeletonBox className="tour-image" style={{ height: 190 }} />
      <div className="tour-content">
        <div className="tour-top-bar">
          <SkeletonBox style={{ width: 72, height: 14, borderRadius: 6 }} />
          <SkeletonBox style={{ width: 64, height: 20, borderRadius: 999 }} />
        </div>
        <SkeletonBox style={{ width: "82%", height: 24, borderRadius: 6, marginBottom: 16 }} />
        <div className="tour-bottom">
          <div>
            <SkeletonBox style={{ width: 68, height: 11, borderRadius: 4, marginBottom: 6 }} />
            <SkeletonBox style={{ width: 110, height: 20, borderRadius: 6 }} />
          </div>
          <SkeletonBox style={{ width: 102, height: 34, borderRadius: 999 }} />
        </div>
      </div>
    </article>
  );
}

export function ReviewCardSkeleton() {
  return (
    <article className="review-card" aria-hidden="true">
      <SkeletonBox style={{ width: 96, height: 16, borderRadius: 4 }} />
      <div>
        <SkeletonBox style={{ width: "100%", height: 16, borderRadius: 4, marginBottom: 8 }} />
        <SkeletonBox style={{ width: "88%", height: 16, borderRadius: 4, marginBottom: 8 }} />
        <SkeletonBox style={{ width: "64%", height: 16, borderRadius: 4 }} />
      </div>
      <div className="review-author">
        <SkeletonBox style={{ width: 46, height: 46, borderRadius: "50%" }} />
        <div style={{ flex: 1 }}>
          <SkeletonBox style={{ width: 120, height: 14, borderRadius: 4, marginBottom: 6 }} />
          <SkeletonBox style={{ width: 90, height: 11, borderRadius: 4 }} />
        </div>
      </div>
    </article>
  );
}

export function ArticleCardSkeleton() {
  return (
    <article className="article-card" aria-hidden="true">
      <SkeletonBox className="article-image" style={{ height: 230, borderRadius: 10 }} />
      <SkeletonBox style={{ width: 130, height: 11, borderRadius: 4, marginTop: 20 }} />
      <SkeletonBox style={{ width: "85%", height: 28, borderRadius: 6, margin: "12px 0" }} />
      <SkeletonBox style={{ width: "95%", height: 14, borderRadius: 4, marginBottom: 6 }} />
      <SkeletonBox style={{ width: "70%", height: 14, borderRadius: 4, marginBottom: 18 }} />
      <SkeletonBox style={{ width: 120, height: 14, borderRadius: 4 }} />
    </article>
  );
}

export function HomePageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading homepage">
      <PageHeroSkeleton tall />
      <section className="section">
        <div className="container">
          <SkeletonBox style={{ width: 180, height: 12, marginBottom: 14 }} />
          <SkeletonBox style={{ width: 360, height: 44, marginBottom: 32 }} />
          <div className="destination-grid">
            {[1, 2, 3, 4].map((n) => (
              <DestinationCardSkeleton key={n} />
            ))}
          </div>
        </div>
      </section>
      <section className="section tours-section">
        <div className="container">
          <SkeletonBox style={{ width: 160, height: 12, marginBottom: 14 }} />
          <SkeletonBox style={{ width: 320, height: 44, marginBottom: 32 }} />
          <div className="tour-grid">
            {[1, 2, 3].map((n) => (
              <TourCardSkeleton key={n} />
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <div className="review-grid">
            {[1, 2, 3].map((n) => (
              <ReviewCardSkeleton key={n} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export function TourCatalogSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading tours">
      <PageHeroSkeleton />
      <section className="page-content">
        <div className="container">
          <SkeletonBox style={{ width: "100%", height: 54, borderRadius: 10, marginBottom: 22 }} />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 28 }}>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <SkeletonBox key={n} style={{ width: 96, height: 36, borderRadius: 8 }} />
            ))}
          </div>
          <div className="tour-grid">
            {Array.from({ length: count }).map((_, i) => (
              <TourCardSkeleton key={i} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export function DestinationDirectorySkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading destinations">
      <PageHeroSkeleton />
      <section className="page-content">
        <div className="container">
          <div className="catalog-controls">
            <SkeletonBox style={{ flex: 1, height: 54, borderRadius: 8 }} />
            <SkeletonBox style={{ width: 240, height: 54, borderRadius: 8 }} />
          </div>
          <div className="destination-grid" style={{ marginBottom: 48 }}>
            {[1, 2, 3, 4].map((n) => (
              <DestinationCardSkeleton key={n} />
            ))}
          </div>
          <div className="directory-grid">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="directory-item">
                <div style={{ width: "100%" }}>
                  <SkeletonBox style={{ width: 80, height: 10, marginBottom: 10 }} />
                  <SkeletonBox style={{ width: "70%", height: 22, marginBottom: 8 }} />
                  <SkeletonBox style={{ width: "50%", height: 12 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export function DetailPageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading details">
      <PageHeroSkeleton tall />
      <section className="page-content">
        <div className="container">
          <div className="detail-grid">
            <div>
              <SkeletonBox style={{ width: 150, height: 12, marginBottom: 16 }} />
              <SkeletonBox style={{ width: "78%", height: 42, marginBottom: 20 }} />
              <SkeletonBox style={{ width: "100%", height: 16, marginBottom: 10 }} />
              <SkeletonBox style={{ width: "94%", height: 16, marginBottom: 10 }} />
              <SkeletonBox style={{ width: "86%", height: 16, marginBottom: 32 }} />
              {[1, 2, 3, 4].map((n) => (
                <div key={n} style={{ padding: "18px 0", borderBottom: "1px solid #e1e4de" }}>
                  <SkeletonBox style={{ width: "55%", height: 24, marginBottom: 10 }} />
                  <SkeletonBox style={{ width: "92%", height: 14 }} />
                </div>
              ))}
            </div>
            <aside className="detail-sidebar">
              <SkeletonBox style={{ width: 110, height: 11, marginBottom: 12 }} />
              <SkeletonBox style={{ width: "80%", height: 28, marginBottom: 20 }} />
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="fact-row">
                  <SkeletonBox style={{ width: 90, height: 10, marginBottom: 6 }} />
                  <SkeletonBox style={{ width: "70%", height: 15 }} />
                </div>
              ))}
              <SkeletonBox style={{ width: "100%", height: 50, borderRadius: 8, marginTop: 20 }} />
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}

export function InquiryFormSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading form">
      <PageHeroSkeleton />
      <section className="page-content">
        <div className="container contact-grid">
          <div>
            <SkeletonBox style={{ width: 140, height: 12, marginBottom: 14 }} />
            <SkeletonBox style={{ width: "82%", height: 42, marginBottom: 18 }} />
            <SkeletonBox style={{ width: "95%", height: 16, marginBottom: 10 }} />
            <SkeletonBox style={{ width: "80%", height: 16, marginBottom: 28 }} />
            {[1, 2, 3].map((n) => (
              <SkeletonBox key={n} style={{ width: "100%", height: 68, borderRadius: 12, marginBottom: 12 }} />
            ))}
          </div>
          <div className="contact-form-card">
            <SkeletonBox style={{ width: 150, height: 12, marginBottom: 12 }} />
            <SkeletonBox style={{ width: 240, height: 34, marginBottom: 24 }} />
            <div className="contact-fields-grid">
              <SkeletonBox style={{ width: "100%", height: 46, borderRadius: 10 }} />
              <SkeletonBox style={{ width: "100%", height: 46, borderRadius: 10 }} />
              <SkeletonBox style={{ width: "100%", height: 46, borderRadius: 10 }} />
              <SkeletonBox style={{ width: "100%", height: 46, borderRadius: 10 }} />
              <SkeletonBox className="contact-field-full" style={{ width: "100%", height: 130, borderRadius: 10 }} />
            </div>
            <SkeletonBox style={{ width: 180, height: 46, borderRadius: 999, marginTop: 22 }} />
          </div>
        </div>
      </section>
    </div>
  );
}

export function AdminDashboardSkeleton({ children }: { children?: ReactNode }) {
  return (
    <section className="page-content" aria-busy="true" aria-label="Loading administration dashboard">
      <div className="container admin-shell">
        <SkeletonBox style={{ width: 140, height: 12, marginBottom: 14 }} />
        <SkeletonBox style={{ width: 340, height: 46, marginBottom: 16 }} />
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20 }}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <SkeletonBox key={n} style={{ width: 96, height: 38, borderRadius: 8 }} />
          ))}
        </div>
        <div className="admin-panel">
          <div className="ov-grid ov-grid-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <SkeletonBox key={n} style={{ width: "100%", height: 128, borderRadius: 10 }} />
            ))}
          </div>
          {children}
        </div>
      </div>
    </section>
  );
}
