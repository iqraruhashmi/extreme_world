import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  HeartHandshake,
  MapPin,
  Mountain,
  ShieldCheck,
  UtensilsCrossed,
  Music2,
  Footprints,
  Camera,
  Quote,
  MoveDown,
} from "lucide-react";
import { getSiteData } from "@/lib/content";
import { SectionHeading, DestinationCard, TourCard, ArticleCard } from "@/components/cards";
import type { Destination } from "@/lib/data";
import { getApprovedReviews } from "@/lib/reviews";
import { ReviewCard } from "@/components/reviews";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ destinations, tours, articles, settings }, approvedReviews] = await Promise.all([
    getSiteData(),
    getApprovedReviews(3),
  ]);
  const featured = ["Hunza Valley", "Skardu", "Swat Valley", "Kaghan Valley"]
    .map((name) => destinations.find((d) => d.name === name))
    .filter((d): d is Destination => !!d);
  const signature = tours.filter((t) => t.signature).slice(0, 3);

  return (
    <>
      <section className="hero">
        <Image
          className="hero-bg"
          src="/images/hunza-hero.jpg"
          alt="Autumn valley beneath the snow-capped mountains of Hunza"
          width={1600}
          height={1062}
          priority
        />
        <div className="hero-overlay" />
        <div className="container hero-inner">
          <div className="hero-copy">
            <div className="hero-kicker">
              <span /> WELCOME TO A DIFFERENT KIND OF JOURNEY
            </div>
            <h1>
              DISCOVER THE
              <br />
              <em>EXTRAORDINARY.</em>
            </h1>
            <p>
              From the mighty Karakoram mountains to the heart of Hunza’s traditional villages, discover extraordinary
              landscapes, authentic cultures and unforgettable adventures with EXTREME WORLD.
            </p>
            <div className="hero-actions">
              <Link href="/destinations" className="button button-gold">
                EXPLORE NORTHERN PAKISTAN <ArrowUpRight size={16} />
              </Link>
              <Link href="/soul-of-hunza" className="button button-outline-light">
                EXPERIENCE THE REAL HUNZA <ArrowRight size={16} />
              </Link>
            </div>
          </div>
          <Link href="/soul-of-hunza" className="hero-feature">
            <span className="feature-number">
              OUR SIGNATURE EXPERIENCE <ArrowUpRight size={16} />
            </span>
            <div className="hero-feature-line" />
            <span className="feature-small">BEYOND THE MOUNTAINS</span>
            <h2>
              The Soul
              <br />
              <em>of Hunza.</em>
            </h2>
            <p>
              Come for the landscapes.
              <br />
              Stay for the stories.
            </p>
            <span className="feature-discover">
              DISCOVER THE EXPERIENCE <ArrowRight size={14} />
            </span>
          </Link>
          <div className="hero-bottom">
            <span>
              <MapPin size={15} /> HUNZA VALLEY, GILGIT-BALTISTAN
            </span>
            <a href="#welcome">
              SCROLL TO EXPLORE <MoveDown size={14} />
            </a>
            <span className="hero-index">NORTHERN PAKISTAN</span>
          </div>
        </div>
        <div className="hero-side-text">
          EXPLORE BEYOND LIMITS <span>—</span> PAKISTAN
        </div>
      </section>

      <div className="journey-strip">
        <div className="container strip-inner">
          <div>
            <Compass size={23} />
            <span>
              <b>LOCAL ROOTS</b>
              <small>Born from a connection to Hunza</small>
            </span>
          </div>
          <div>
            <HeartHandshake size={23} />
            <span>
              <b>MEANINGFUL CONNECTIONS</b>
              <small>People, culture and place</small>
            </span>
          </div>
          <div>
            <Mountain size={23} />
            <span>
              <b>JOURNEYS MADE FOR YOU</b>
              <small>Thoughtfully planned, always</small>
            </span>
          </div>
          <Link href="/tours">
            DISCOVER OUR TOURS <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      <section id="welcome" className="section intro-section">
        <div className="container intro-grid">
          <div>
            <span className="eyebrow">
              <i />
              WELCOME TO EXTREME WORLD
            </span>
            <h2>
              Some places stay
              <br />
              with you <em>forever.</em>
            </h2>
          </div>
          <div className="intro-copy">
            <p className="lead">The most extraordinary journeys are about more than the places you see.</p>
            <p>
              They’re about the people you meet, the stories you hear and the moments that make you feel a world away —
              and right at home. With roots in Hunza, we invite you to discover a more meaningful side of Northern
              Pakistan.
            </p>
            <Link href="/about" className="text-link">
              GET TO KNOW US <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="soul-section">
        <div className="container soul-grid">
          <div className="soul-images">
            <div className="soul-image-main">
              <Image
                src="/images/hunza-autumn.jpg"
                alt="A Hunza village surrounded by autumn orchards"
                width={1000}
                height={667}
                loading="lazy"
              />
              <span className="photo-label">
                HUNZA VALLEY, PAKISTAN <ArrowUpRight size={14} />
              </span>
            </div>
            <div className="soul-image-inset">
              <Image
                src="/images/hunza-chapchor.jpg"
                alt="Traditional chapchor shared at a table in the Hunza region"
                width={640}
                height={480}
                loading="lazy"
              />
            </div>
            <div className="soul-stamp">
              <span>MORE THAN A JOURNEY</span>
              <strong>✳</strong>
              <span>A CONNECTION</span>
            </div>
          </div>
          <div className="soul-copy">
            <span className="eyebrow">
              <i />
              OUR SIGNATURE EXPERIENCE
            </span>
            <h2>
              Don’t just visit Hunza.
              <br />
              <em>Live Hunza.</em>
            </h2>
            <p className="lead">There is a world beyond the view.</p>
            <p>
              Discover the real Hunza through its people, traditional food, music, mountain villages, family hospitality
              and everyday stories. Experience a culture that cannot be understood through photographs alone.
            </p>
            <div className="soul-highlights">
              <div>
                <UtensilsCrossed size={20} />
                <span>
                  SHARE LOCAL
                  <br />
                  FLAVOURS
                </span>
              </div>
              <div>
                <Music2 size={20} />
                <span>
                  HEAR AGE-OLD
                  <br />
                  STORIES
                </span>
              </div>
              <div>
                <Footprints size={20} />
                <span>
                  LIVE THE
                  <br />
                  VILLAGE LIFE
                </span>
              </div>
            </div>
            <Link href="/soul-of-hunza" className="button button-dark">
              DISCOVER THE SOUL OF HUNZA <ArrowUpRight size={16} />
            </Link>
            <small className="soul-footnote">Hosted with care, respect and the consent of local communities.</small>
          </div>
        </div>
      </section>

      <section className="north-intro section">
        <div className="container north-intro-inner">
          <div>
            <span className="eyebrow">
              <i />A LAND LIKE NO OTHER
            </span>
            <h2>
              Welcome to <em>Northern Pakistan.</em>
            </h2>
          </div>
          <p>
            Where the world’s great mountain ranges meet, breathtaking landscapes are only the beginning. Follow us into
            valleys rich with culture, colour and connection.
          </p>
          <Link className="circle-link" href="/destinations" aria-label="Explore Northern Pakistan">
            <ArrowUpRight size={25} />
          </Link>
        </div>
      </section>

      <section className="section destinations-section">
        <div className="container">
          <SectionHeading
            eyebrow="THE PLACES THAT CALL TO YOU"
            title={
              <>
                Somewhere <em>extraordinary.</em>
              </>
            }
            text="From the iconic to the undiscovered, find a place that speaks to you."
            link="/destinations"
            linkLabel="VIEW ALL DESTINATIONS"
          />
          <div className="destination-grid">
            {featured.map((d) => (
              <DestinationCard key={d.slug} item={d} />
            ))}
          </div>
          <div className="section-bottom-note">
            <span>THE MOUNTAINS ARE CALLING. YOUR STORY STARTS HERE.</span>
            <Link href="/destinations">
              EXPLORE THE DESTINATION DIRECTORY <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      <section className="adventure-section">
        <Image
          src="/images/karakoram.jpg"
          alt="Snow-covered Karakoram peaks in Hunza"
          width={1600}
          height={1067}
          loading="lazy"
        />
        <div className="adventure-shade" />
        <div className="container adventure-inner">
          <div>
            <span className="eyebrow light-eyebrow">
              <i />
              FOR THE WILD AT HEART
            </span>
            <h2>
              Find your kind
              <br />
              of <em>adventure.</em>
            </h2>
            <p>
              Stand beneath the world’s great peaks. Follow a trail into the extraordinary. Or simply take the scenic
              route. Whatever adventure means to you, we’ll help you find it.
            </p>
            <Link href="/trekking-tours" className="button button-outline-light">
              EXPLORE TREKKING TOURS <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="adventure-tags">
            <span>01 / TREKKING</span>
            <span>02 / MOUNTAIN JOURNEYS</span>
            <span>03 / SCENIC EXPLORATION</span>
            <span>04 / WILDLIFE &amp; NATURE</span>
          </div>
        </div>
      </section>

      <section className="section culture-section">
        <div className="container">
          <SectionHeading
            eyebrow="THE HEART OF THE JOURNEY"
            title={
              <>
                Closer to the <em>real Hunza.</em>
              </>
            }
            text="Go beyond sightseeing and discover the beauty of being welcomed in."
            link="/soul-of-hunza"
            linkLabel="EXPLORE CULTURAL EXPERIENCES"
          />
          <div className="culture-grid">
            <Link href="/soul-of-hunza#local-food" className="culture-item">
              <div className="culture-icon">
                <UtensilsCrossed size={23} />
                <span>01</span>
              </div>
              <h3>A place at the table</h3>
              <p>Discover traditional flavours and the stories shared over a home-cooked meal.</p>
              <span>
                FOOD &amp; HOSPITALITY <ArrowRight size={15} />
              </span>
            </Link>
            <Link href="/soul-of-hunza#village-life" className="culture-item">
              <div className="culture-icon">
                <Footprints size={23} />
                <span>02</span>
              </div>
              <h3>Life in the villages</h3>
              <p>Wander orchard paths and discover the everyday rhythms of mountain life.</p>
              <span>
                VILLAGE LIFE <ArrowRight size={15} />
              </span>
            </Link>
            <Link href="/soul-of-hunza#traditional-music" className="culture-item">
              <div className="culture-icon">
                <Music2 size={23} />
                <span>03</span>
              </div>
              <h3>Stories that stay</h3>
              <p>Listen to local music and traditions, shared by the people who keep them alive.</p>
              <span>
                MUSIC &amp; STORIES <ArrowRight size={15} />
              </span>
            </Link>
          </div>
        </div>
      </section>

      <section className="section tours-section">
        <div className="container">
          <SectionHeading
            eyebrow="TRAVEL DEEPER"
            title={
              <>
                Journeys with <em>meaning.</em>
              </>
            }
            text="Thoughtfully crafted experiences for curious hearts and open minds."
            link="/tours"
            linkLabel="VIEW ALL JOURNEYS"
          />
          <div className="tour-grid">
            {signature.map((t) => (
              <TourCard key={t.slug} tour={t} />
            ))}
          </div>
        </div>
      </section>

      <section className="section why-section">
        <div className="container why-grid">
          <div>
            <span className="eyebrow">
              <i />
              THE EXTREME WORLD DIFFERENCE
            </span>
            <h2>
              Travel with purpose.
              <br />
              <em>Remember forever.</em>
            </h2>
            <p>We believe the best way to know a place is to connect with the people who call it home.</p>
            <Link href="/about" className="text-link">
              OUR STORY <ArrowRight size={16} />
            </Link>
          </div>
          <div className="why-items">
            <div>
              <MapPin />
              <h3>Rooted in Hunza</h3>
              <p>Our founder’s local connection brings a more personal perspective to every journey.</p>
            </div>
            <div>
              <HeartHandshake />
              <h3>People first</h3>
              <p>We value consent, fair compensation and respect for the communities we visit.</p>
            </div>
            <div>
              <Compass />
              <h3>Made around you</h3>
              <p>Clear itineraries, transparent quotes and experiences tailored to your interests.</p>
            </div>
            <div>
              <ShieldCheck />
              <h3>Travel thoughtfully</h3>
              <p>Practical guidance and support, with safety and local conditions in mind.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="people-section">
        <div className="people-image">
          <Image
            src="/images/hunza-village.jpg"
            alt="Village life in Karimabad, Hunza"
            width={1000}
            height={750}
            loading="lazy"
          />
        </div>
        <div className="people-copy">
          <span className="eyebrow">
            <i />
            THE PEOPLE MAKE THE PLACE
          </span>
          <h2>
            Come as a traveller.
            <br />
            <em>Leave with a connection.</em>
          </h2>
          <p>
            In Hunza, hospitality is more than a welcome. It’s a shared meal, a story told over tea, and a generous
            invitation to see life through another perspective.
          </p>
          <p>
            With willing hosts and community partners, we create space for genuine encounters — always with respect for
            privacy, tradition and fair pay.
          </p>
          <Link href="/soul-of-hunza#local-families" className="text-link">
            MEET THE SOUL OF HUNZA <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <section className="section gallery-section">
        <div className="container">
          <SectionHeading
            eyebrow="POSTCARDS FROM THE NORTH"
            title={
              <>
                Moments worth <em>remembering.</em>
              </>
            }
            text="A glimpse of the landscapes and places waiting to be discovered."
          />
          <div className="gallery-grid">
            <Image
              src="/images/attabad.jpg"
              alt="Turquoise waters of Attabad Lake in Hunza"
              width={720}
              height={480}
              loading="lazy"
            />
            <Image
              src="/images/skardu-desert.jpg"
              alt="Cold desert and mountains in Skardu"
              width={720}
              height={480}
              loading="lazy"
            />
            <Image
              src="/images/swat.jpg"
              alt="Swat Valley river and forest"
              width={720}
              height={480}
              loading="lazy"
            />
            <Image
              src="/images/passu.jpg"
              alt="The dramatic mountains of Passu"
              width={720}
              height={480}
              loading="lazy"
            />
          </div>
          {settings.videoUrl && (
            <a className="text-link gallery-video" href={settings.videoUrl} target="_blank" rel="noreferrer">
              <Camera size={17} /> WATCH OUR TRAVEL FILM <ArrowUpRight size={15} />
            </a>
          )}
        </div>
      </section>

      <section className="quote-section reviews-home">
        <div className="container">
          {approvedReviews.length ? (
            <>
              <div className="section-heading center">
                <div>
                  <span className="eyebrow">
                    <i />
                    THE STORIES WE SHARE
                  </span>
                  <h2>
                    Words from our <em>travellers.</em>
                  </h2>
                </div>
              </div>
              <div className="review-grid">
                {approvedReviews.map((r) => (
                  <ReviewCard key={r.id} review={r} />
                ))}
              </div>
            </>
          ) : (
            <div className="quote-inner">
              <Quote size={31} />
              <span className="eyebrow">
                <i />
                THE STORIES WE SHARE
              </span>
              <blockquote>
                “Explore the mountains. Discover the culture.
                <br />
                Connect with the people.”
              </blockquote>
              <p>THE EXTREME WORLD PHILOSOPHY</p>
            </div>
          )}
          <div className="reviews-home-actions">
            <Link href="/reviews" className="text-link">
              READ ALL REVIEWS <ArrowRight size={15} />
            </Link>
            <Link href="/reviews#write-review" className="button button-dark">
              SHARE YOUR EXPERIENCE <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      <section className="section journal-section">
        <div className="container">
          <SectionHeading
            eyebrow="THE EXTREME WORLD JOURNAL"
            title={
              <>
                Stories from <em>the journey.</em>
              </>
            }
            text="A little inspiration, local insight and a closer look at the places we love."
            link="/journal"
            linkLabel="VISIT THE JOURNAL"
          />
          <div className="article-grid">
            {articles.slice(0, 3).map((a) => (
              <ArticleCard key={a.slug} article={a} />
            ))}
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="container cta-inner">
          <div>
            <span className="eyebrow light-eyebrow">
              <i />
              YOUR STORY IS WAITING
            </span>
            <h2>
              Let’s make it <em>extraordinary.</em>
            </h2>
            <p>Tell us what inspires you, and let’s create a journey that feels entirely yours.</p>
          </div>
          <div>
            <Link className="button button-gold" href="/contact">
              PLAN YOUR JOURNEY <ArrowUpRight size={16} />
            </Link>
            <Link className="cta-small-link" href="/customTour">
              CUSTOMIZE MY JOURNEY <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
