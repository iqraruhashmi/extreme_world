import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, Compass, ListChecks, Send } from "lucide-react";
import CustomTourBuilder from "@/components/custom-tour-builder";
import { getSiteData } from "@/lib/content";
import { parsePlaceSlugs, selectedDestinations } from "@/lib/customTour";
import "./cards.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Custom Tour | Explore Every Corner", description: "Build your own Northern Pakistan journey. Choose destinations from our 193-place directory and request a personalized custom tour quote." };
type Props = { searchParams: Promise<{ places?: string }> };
export default async function CustomTourPage({ searchParams }: Props) {
  const [{ destinations }, params] = await Promise.all([getSiteData(), searchParams]);
  const initial = selectedDestinations(destinations, parsePlaceSlugs(params.places));
  return <>
    <section className="page-hero"><Image src="/images/hunza-valley.jpg" alt="River and mountain landscapes in Hunza, northern Pakistan" width={1600} height={1068} priority /><div className="container"><div className="breadcrumbs"><Link href="/">HOME</Link> / CUSTOM TOUR</div><span className="eyebrow light-eyebrow"><i />A JOURNEY THAT IS ENTIRELY YOURS</span><h1>Custom <em>Tour.</em></h1><p>From mountain villages to the places you have always dreamed of, choose your destinations and let us shape a thoughtful journey around you.</p><a href="#explore-every-corner" className="button button-outline-light" style={{ marginTop: 24 }}>EXPLORE {destinations.length} PLACES <ArrowDown size={15} /></a></div></section>
    <section className="page-content"><div className="container"><div className="custom-how"><div><Compass size={22} /><span>01 / CHOOSE YOUR PLACES<small>Select destinations from the directory.</small></span></div><div><ListChecks size={22} /><span>02 / REVIEW YOUR JOURNEY<small>See your selection and planning details.</small></span></div><div><Send size={22} /><span>03 / REQUEST YOUR QUOTE<small>Use our familiar tour inquiry form.</small></span></div></div><CustomTourBuilder items={destinations} initialSlugs={initial.map((item) => item.slug)} /></div></section>
  </>;
}
