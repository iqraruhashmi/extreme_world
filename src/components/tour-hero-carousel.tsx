"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Full-width hero carousel for tour pages. Images come from the tour's database record. */
export default function TourHeroCarousel({
  images,
  alt,
  children,
}: {
  images: string[];
  alt: string;
  children: ReactNode;
}) {
  const slides = images.length ? images : ["/images/hunza-hero.jpg"];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const go = useCallback((next: number) => setIndex((next + slides.length) % slides.length), [slides.length]);

  useEffect(() => {
    if (slides.length < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % slides.length), 6000);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  return (
    <section
      className="page-hero signature-hero tour-hero"
      aria-roledescription="carousel"
      aria-label={`${alt} photo gallery`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={(event) => {
        touchX.current = event.touches[0].clientX;
      }}
      onTouchEnd={(event) => {
        if (touchX.current === null) return;
        const delta = event.changedTouches[0].clientX - touchX.current;
        if (Math.abs(delta) > 45) go(index + (delta < 0 ? 1 : -1));
        touchX.current = null;
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") go(index - 1);
        if (event.key === "ArrowRight") go(index + 1);
      }}
    >
      <div className="tour-hero-slides">
        {slides.map((src, i) => (
          <Image
            key={`${src}-${i}`}
            src={src}
            alt={i === index ? alt : ""}
            aria-hidden={i !== index}
            className={i === index ? "active" : ""}
            width={1600}
            height={1067}
            priority={i === 0}
            loading={i === 0 ? "eager" : "lazy"}
          />
        ))}
      </div>
      {children}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            className="tour-hero-arrow prev"
            onClick={() => go(index - 1)}
            aria-label="Previous image"
          >
            <ChevronLeft size={24} />
          </button>
          <button
            type="button"
            className="tour-hero-arrow next"
            onClick={() => go(index + 1)}
            aria-label="Next image"
          >
            <ChevronRight size={24} />
          </button>
          <div className="tour-hero-dots" role="tablist" aria-label="Choose image">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Image ${i + 1} of ${slides.length}`}
                className={i === index ? "active" : ""}
                onClick={() => go(i)}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
