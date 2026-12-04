"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X, MapPin } from "lucide-react";
import type { SiteSettings } from "@/lib/data";
import { CurrencySelect } from "@/components/currency";
import { UserRound } from "lucide-react";

const nav = [
  { href: "/", label: "Home" },
  { href: "/destinations", label: "Destinations" },
  { href: "/customTour", label: "Custom Tour" },
  { href: "/soul-of-hunza", label: "The Soul of Hunza" },
  { href: "/tours", label: "Our Tours" },
  { href: "/trekking-tours", label: "Trekking" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Brand({ settings, light = false }: { settings: SiteSettings; light?: boolean }) {
  return <Link href="/" className={`brand ${light ? "brand-light" : ""}`} aria-label="Extreme World home">{settings.logoUrl ? <img src={settings.logoUrl} alt="EXTREME WORLD" className="brand-image" /> : <span className="brand-text">EXTREME<span>WORLD</span><small>EXPLORE BEYOND LIMITS.</small></span>}</Link>;
}

export default function Header({ settings }: { settings: SiteSettings }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const drawer = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    const onResize = () => { if (window.innerWidth >= 1024) setOpen(false); };
    function keyboard(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
      if (event.key !== "Tab") return;
      const elements = drawer.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
      if (!elements?.length) return;
      const first = elements[0], last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", keyboard);
    window.addEventListener("resize", onResize);
    return () => { document.body.style.overflow = previous; document.removeEventListener("keydown", keyboard); window.removeEventListener("resize", onResize); trigger.current?.focus(); };
  }, [open]);

  const active = (href: string) => href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return <>
    <header className={`site-header ${scrolled ? "site-header-scrolled" : ""}`}>
      <div className="container header-inner">
        <Brand settings={settings} />
        <div className="header-right">
          <nav className="desktop-nav" aria-label="Main navigation">
            {nav.map((item) => <Link key={item.href} href={item.href} aria-current={active(item.href) ? "page" : undefined} className={active(item.href) ? "active" : ""}>{item.label}</Link>)}
          </nav>
          <div className="header-actions">
            <Link href="/login" className={`header-signin ${active("/login") ? "active" : ""}`}><UserRound size={15} /><span>Sign In</span></Link>
            <CurrencySelect />
            <Link href="/contact" className="header-cta">PLAN YOUR JOURNEY <ArrowUpRight size={14} /></Link>
            <button ref={trigger} className="menu-toggle" type="button" onClick={() => setOpen((value) => !value)} aria-label={open ? "Close navigation menu" : "Open navigation menu"} aria-expanded={open} aria-controls="site-navigation-drawer">{open ? <X size={22} /> : <Menu size={22} />}</button>
          </div>
        </div>
      </div>
    </header>
    <div className="topbar"><div className="container topbar-inner"><span><MapPin size={12} /> ROOTED IN HUNZA, PAKISTAN</span><span className="topbar-motto">EXPLORE THE MOUNTAINS. DISCOVER THE CULTURE. CONNECT WITH THE PEOPLE.</span><Link href="/contact">LET&apos;S PLAN YOUR JOURNEY <ArrowUpRight size={12} /></Link></div></div>
    {open && <div className="drawer-layer">
      <button type="button" className="drawer-backdrop" onClick={() => setOpen(false)} tabIndex={-1} aria-label="Dismiss navigation backdrop" />
      <aside className="navigation-drawer" id="site-navigation-drawer" ref={drawer} role="dialog" aria-modal="true" aria-label="Navigation menu">
        <div className="drawer-top"><span className="eyebrow">EXPLORE BEYOND LIMITS</span><button className="drawer-close" ref={closeButton} type="button" aria-label="Close navigation menu" onClick={() => setOpen(false)}><X size={23} /></button></div>
        <h2>A world of <em>possibility.</em></h2>
        <nav aria-label="Side navigation">{nav.map((item, index) => <Link key={item.href} href={item.href} className={active(item.href) ? "active" : ""} aria-current={active(item.href) ? "page" : undefined} onClick={() => setOpen(false)}><span><small>{String(index + 1).padStart(2, "0")}</small>{item.label}</span><ArrowUpRight size={18} /></Link>)}</nav>
        <div className="drawer-account"><Link href="/login" onClick={() => setOpen(false)}><UserRound size={16} /> Sign In</Link><CurrencySelect /></div>
        <Link href="/contact" className="button button-dark" onClick={() => setOpen(false)}>PLAN YOUR JOURNEY <ArrowUpRight size={16} /></Link>
        <p>Explore the mountains. Discover the culture.<br />Connect with the people.</p>
      </aside>
    </div>}
  </>;
}
