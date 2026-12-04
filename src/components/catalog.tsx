"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search, SlidersHorizontal } from "lucide-react";
import { DestinationCard, TourCard } from "@/components/cards";
import type { Destination, Tour } from "@/lib/data";
export function DestinationCatalog({ items, regions }: { items: Destination[]; regions: string[] }) {
  const [query, setQuery] = useState(""); const [region, setRegion] = useState("All regions");
  const filtered = items.filter((d) => (region === "All regions" || d.region === region) && `${d.name} ${d.region}`.toLowerCase().includes(query.toLowerCase()));
  const featuredNames = ["Hunza Valley", "Skardu", "Swat Valley", "Kaghan Valley", "Kumrat Valley", "Nanga Parbat"];
  const featured = featuredNames.map(n => items.find(d => d.name === n)).filter((d): d is Destination => !!d);
  return <><div className="catalog-controls"><label className="search-field"><Search size={19}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search destinations, valleys, lakes..." aria-label="Search destinations"/></label><label className="select-field"><SlidersHorizontal size={17}/><select value={region} onChange={e => setRegion(e.target.value)} aria-label="Filter by region"><option>All regions</option>{regions.map(r => <option key={r}>{r}</option>)}</select></label></div>{!query && region === "All regions" && <div className="catalog-featured"><div className="mini-heading"><span>PLACES TO BEGIN</span><p>A little inspiration for your journey</p></div><div className="destination-grid">{featured.slice(0, 4).map(d => <DestinationCard key={d.slug} item={d}/>)}</div></div>}<div className="catalog-results-head"><div><span className="eyebrow"><i/>THE DESTINATION DIRECTORY</span><h2>{query || region !== "All regions" ? "Your search results" : "Explore every corner."}</h2></div><span>{filtered.length} PLACES TO DISCOVER</span></div>{filtered.length === 0 ? <div className="empty-state">No destinations match your search. Try another place or region.</div> : <div className="directory-grid">{filtered.map(d => <Link key={d.slug} href={`/destinations/${d.slug}`} className="directory-item"><div><span>{d.region.toUpperCase()}</span><h3>{d.name}</h3><small>{d.season.split(";")[0]}</small></div><ArrowUpRight size={17}/></Link>)}</div>}</>;
}
export function TourCatalog({ items }: { items: Tour[] }) {
  const [category, setCategory] = useState("All journeys"); const [query, setQuery] = useState("");
  const categories = ["All journeys", "Signature Hunza", "Culture", "Scenic", "Adventure", "Private", "Luxury", "Family", "Group"];
  const filtered = items.filter(t => (category === "All journeys" || (category === "Signature Hunza" ? t.signature : t.category.includes(category))) && `${t.title} ${t.summary} ${t.category}`.toLowerCase().includes(query.toLowerCase()));
  return <><div className="catalog-controls"><label className="search-field"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search journeys..." aria-label="Search tours"/></label></div><div className="filter-pills" aria-label="Filter tours">{categories.map(c => <button type="button" className={category === c ? "selected" : ""} onClick={() => setCategory(c)} key={c}>{c}</button>)}</div><div className="results-count">{filtered.length} {filtered.length === 1 ? "JOURNEY" : "JOURNEYS"}</div>{filtered.length ? <div className="tour-grid">{filtered.map(t => <TourCard key={t.slug} tour={t}/>)}</div> : <div className="empty-state">No journeys match your search. Try a different filter.</div>}</>;
}
