import type { Metadata } from "next";
import Link from "next/link";
import { getSiteData } from "@/lib/content";
import { ArticleCard } from "@/components/cards";
export const metadata: Metadata = { title: "Travel Journal", description: "Stories, travel advice, traditional Hunza food and cultural inspiration from Northern Pakistan." };
export const dynamic = "force-dynamic";
export default async function JournalPage() { const { articles } = await getSiteData(); return <><section className="page-hero"><img src="/images/hunza-autumn.jpg" alt="Golden autumn in a Hunza village"/><div className="container"><div className="breadcrumbs"><Link href="/">HOME</Link> / JOURNAL</div><span className="eyebrow light-eyebrow"><i/>NOTES FROM THE NORTH</span><h1>Stories worth <em>sharing.</em></h1><p>Local insight, travel inspiration and a closer look at the places and people that make a journey memorable.</p></div></section><section className="page-content"><div className="container"><div className="article-grid">{articles.map(a => <ArticleCard key={a.slug} article={a}/>)}</div></div></section></>; }
