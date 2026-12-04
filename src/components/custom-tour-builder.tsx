"use client";
import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, MapPin, Plus, Search, X } from "lucide-react";
import type { Destination } from "@/lib/data";
import { customTourUrl } from "@/lib/customTour";

type Region = { name: string; places: Destination[]; image: string; imageAlt: string };

function PlaceCard({ item, active, onToggle }: { item: Destination; active: boolean; onToggle: () => void }) {
  return <article className={`custom-place custom-place-photo image-hover ${active ? "selected" : ""}`} title={item.imageCaption}>
    <Image className="custom-place-background" src={item.image} alt={item.imageAlt || item.name} width={640} height={480} loading="lazy" />
    <div className="image-shade" aria-hidden="true" />
    <button type="button" className="custom-place-select" aria-label={`${active ? "Remove" : "Select"} ${item.name} — ${item.region}`} aria-pressed={active} onClick={onToggle}>
      <span className="custom-place-top"><span className="custom-place-region">{item.region.toUpperCase()}</span><span className="custom-place-check">{active ? <Check size={18} /> : <Plus size={18} />}</span></span>
      <span className="custom-place-content">
        {item.imageCaption.startsWith("Regional view") && <span className="custom-place-photo-note">REGIONAL VIEW</span>}
        <strong>{item.name}</strong>
        <span className="custom-place-season">{item.season.split(";")[0]}</span>
        <span className="custom-place-status">{active ? "ADDED TO YOUR JOURNEY" : "SELECT THIS PLACE"} {active ? <Check size={13} /> : <Plus size={13} />}</span>
      </span>
    </button>
  </article>;
}

export default function CustomTourBuilder({ items, initialSlugs = [] }: { items: Destination[]; initialSlugs?: string[] }) {
  const [selected, setSelected] = useState<string[]>(initialSlugs);
  const [activeRegion, setActiveRegion] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const panel = useRef<HTMLDivElement>(null);

  const regions = useMemo<Region[]>(() => {
    const map = new Map<string, Destination[]>();
    for (const item of items) map.set(item.region, [...(map.get(item.region) || []), item]);
    return [...map.entries()].map(([name, places]) => {
      const cover = places.find((place) => !place.imageCaption.startsWith("Regional view")) || places[0];
      return { name, places, image: cover.image, imageAlt: cover.imageAlt };
    });
  }, [items]);

  const region = regions.find((entry) => entry.name === activeRegion) || null;
  const trimmed = query.trim().toLowerCase();
  const searchResults = trimmed ? items.filter((item) => `${item.name} ${item.region}`.toLowerCase().includes(trimmed)) : [];
  const visible = trimmed ? searchResults : region?.places || [];
  const chosen = selected.flatMap((slug) => { const item = items.find((place) => place.slug === slug); return item ? [item] : []; });

  function toggle(slug: string) { setSelected((current) => current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug]); }
  function openRegion(name: string) {
    setQuery("");
    setActiveRegion(name);
    requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }
  const selectedIn = (entry: Region) => entry.places.filter((place) => selected.includes(place.slug)).length;

  return <div className="custom-builder" id="explore-every-corner">
    <div className="section-heading"><div><span className="eyebrow"><i />YOUR JOURNEY, YOUR PLACES</span><h2>Explore Every <em>Corner.</em></h2><p>Start with a region. Its destinations appear right below, ready for you to choose. Combine places from as many regions as you like, then review your custom tour.</p></div><span className="custom-total"><MapPin size={16} />{regions.length} REGIONS · {items.length} PLACES</span></div>
    <div className="custom-builder-layout">
      <div className="custom-directory">
        <label className="search-field custom-global-search"><Search size={19} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Or search all places by name..." aria-label="Search custom tour destinations" />{query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={16} /></button>}</label>

        <div className="region-grid" aria-label="Regions">
          {regions.map((entry) => {
            const count = selectedIn(entry);
            const isActive = !trimmed && entry.name === activeRegion;
            return <button key={entry.name} type="button" className={`region-tile image-hover ${isActive ? "active" : ""}`} onClick={() => openRegion(entry.name)} aria-pressed={isActive} aria-label={`Show ${entry.places.length} destinations in ${entry.name}`}>
              <Image src={entry.image} alt={entry.imageAlt || entry.name} width={640} height={420} loading="lazy" />
              <span className="image-shade" aria-hidden="true" />
              <span className="region-tile-body">
                <span className="region-tile-count">{entry.places.length} PLACES</span>
                <strong>{entry.name}</strong>
                <span className="region-tile-cta">{count > 0 ? <><CheckCircle2 size={13} /> {count} SELECTED</> : <>VIEW DESTINATIONS <ArrowRight size={13} /></>}</span>
              </span>
            </button>;
          })}
        </div>

        <div ref={panel} className="region-panel" aria-live="polite">
          {trimmed ? <div className="region-panel-head"><div><span className="eyebrow"><i />SEARCH RESULTS</span><h3>{searchResults.length} {searchResults.length === 1 ? "place" : "places"} for “{query.trim()}”</h3></div></div>
            : region ? <div className="region-panel-head"><div><span className="eyebrow"><i />{region.places.length} DESTINATIONS</span><h3>{region.name}</h3></div><div className="region-panel-actions"><button type="button" onClick={() => setSelected((current) => [...new Set([...current, ...region.places.map((place) => place.slug)])])}>ADD ALL <Plus size={13} /></button><button type="button" onClick={() => setActiveRegion(null)}><ArrowLeft size={13} /> ALL REGIONS</button></div></div>
            : <div className="region-empty"><MapPin size={22} /><p>Select a region above to see its destinations here.</p></div>}
          {(trimmed || region) && (visible.length ? <div className="custom-place-grid">{visible.map((item) => <PlaceCard key={item.slug} item={item} active={selected.includes(item.slug)} onToggle={() => toggle(item.slug)} />)}</div> : <div className="empty-state">No places match your search. Try another name.</div>)}
        </div>
      </div>
      <aside className="custom-selection" aria-label="Selected destinations">
        <span className="eyebrow"><i />MADE AROUND YOU</span><h3>Your places.</h3><p>{chosen.length ? `${chosen.length} ${chosen.length === 1 ? "destination" : "destinations"} selected for your journey.` : "Choose the places that inspire you. Your selection will appear here."}</p>
        <div className="custom-chosen-list">{chosen.map((item) => <div key={item.slug}><CheckCircle2 size={15} /><span>{item.name}<small>{item.region}</small></span><button type="button" onClick={() => toggle(item.slug)} aria-label={`Remove ${item.name} from selected destinations`}><X size={14} /></button></div>)}</div>
        {chosen.length > 0 ? <><Link href={customTourUrl("/customTour/plan", selected)} className="button button-dark">REVIEW MY CUSTOM TOUR <ArrowRight size={15} /></Link><button type="button" className="custom-clear" onClick={() => setSelected([])}>Clear selection</button></> : <button type="button" className="button button-dark" disabled>SELECT PLACES TO CONTINUE <ArrowRight size={15} /></button>}
        <small className="custom-selection-note">Next: review your places, then use the same inquiry form as our tours. We will check route feasibility, dates and availability before quoting.</small>
      </aside>
    </div>
  </div>;
}
