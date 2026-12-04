import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { Brand } from "@/components/header";
import Newsletter from "@/components/newsletter";
import type { SiteSettings } from "@/lib/data";

function InstagramIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M15.12 5.32H17V2.14A26.11 26.11 0 0 0 14.26 2c-2.72 0-4.58 1.66-4.58 4.7v2.62H6.61v3.56h3.07V22h3.68v-9.12h3.06l.46-3.56h-3.52V6.95c0-1.05.29-1.63 1.76-1.63Z" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1Z" />
    </svg>
  );
}

export default function Footer({ settings }: { settings: SiteSettings }) {
  const instagramUrl = settings.instagram?.trim() || "https://www.instagram.com";
  const facebookUrl = settings.facebook?.trim() || "https://www.facebook.com";
  const tiktokUrl = settings.tiktok?.trim() || "https://www.tiktok.com";

  return (
    <>
      <section className="newsletter-section">
        <div className="container newsletter-inner">
          <div>
            <span className="eyebrow light-eyebrow">A LITTLE INSPIRATION, FROM THE NORTH</span>
            <h2>Let the journey come to you.</h2>
            <p>Travel stories, thoughtful inspiration and a little piece of Hunza, in your inbox.</p>
          </div>
          <Newsletter />
        </div>
      </section>
      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-about">
              <Brand settings={settings} light />
              <p>
                More than a journey.
                <br />
                A connection with Pakistan.
              </p>
              <span>
                <MapPin size={14} /> ROOTED IN HUNZA, GILGIT-BALTISTAN
              </span>
              <div className="socials">
                <a href={instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram">
                  <InstagramIcon />
                </a>
                <a href={facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Facebook">
                  <FacebookIcon />
                </a>
                <a href={tiktokUrl} target="_blank" rel="noopener noreferrer" aria-label="TikTok" title="TikTok">
                  <TikTokIcon />
                </a>
              </div>
            </div>
            <div>
              <h3>EXPLORE</h3>
              <Link href="/destinations">Destinations</Link>
              <Link href="/customTour">Custom Tour</Link>
              <Link href="/trekking-tours">Trekking tours</Link>
              <Link href="/soul-of-hunza">The Soul of Hunza</Link>
              <Link href="/tours">Our tours</Link>
            </div>
            <div>
              <h3>DISCOVER</h3>
              <Link href="/about">Our story</Link>
              <Link href="/journal">The journal</Link>
              <Link href="/about#responsible">Responsible travel</Link>
              <Link href="/contact">Contact us</Link>
            </div>
            <div>
              <h3>LET&apos;S GO SOMEWHERE</h3>
              <p>Tell us what your dream journey looks like. We&apos;ll help you bring it to life.</p>
              {settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}
              {settings.phone && <a href={`tel:${settings.phone}`}>{settings.phone}</a>}
              <Link className="footer-contact" href="/contact">
                START PLANNING <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
          <div className="footer-bottom">
            <div className="footer-bottom-center">
              <span>EXPLORE BEYOND LIMITS.</span>
              <span>© {new Date().getFullYear()} EXTREME WORLD. ALL RIGHTS RESERVED.</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
