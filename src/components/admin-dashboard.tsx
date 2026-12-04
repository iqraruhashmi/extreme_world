"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminTourManager from "@/components/admin-tour-manager";
import AdminDestinationManager from "@/components/admin-destination-manager";
import { AdminOverview } from "@/components/admin-overview";
import { AdminBookingsManager, AdminCurrency, AdminInquiries, AdminReviews, type BookingRow, type DepartureRow, type InquiryRow } from "@/components/admin-management";
import type { ExchangeRates } from "@/lib/currency";
import AdminTravelers, { type TravelerProfile } from "@/components/admin-travelers";
import type { AdminTour } from "@/lib/tours-db";
import type { Destination } from "@/lib/data";
import { ButtonSpinner } from "@/components/toast";

type Item = { slug: string; [key: string]: unknown };
type Data = { destinations: Item[]; tours: Item[]; experiences: Item[]; articles: Item[]; testimonials: Item[]; settings: Record<string, string> };
type Inquiry = { id: number; kind?: string; name: string; email: string; status: string; createdAt: string; details: Record<string, string> };
type Subscriber = { id: number; email: string; createdAt: string };
type Override = { type: string; slug: string; data: Record<string, unknown> };
type ReviewRow = { id: number; name: string; tripName: string; rating: number; body: string; photo: string | null; status: string; createdAt: string; scope?: string; tourSlug?: string | null };
export function AdminLogin({ configured }: { configured: boolean }) {
  const router = useRouter(); const [password, setPassword] = useState(""); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  async function login(e: React.FormEvent) { e.preventDefault(); setBusy(true); setMessage(""); try { const res = await fetch("/api/admin/auth", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({password}) }); const json = await res.json(); if (!res.ok) throw new Error(json.error); router.refresh(); } catch(err) { setMessage(err instanceof Error ? err.message : "Please try again."); } finally { setBusy(false); } }
  return (
    <div className="admin-login-card">
      <span className="eyebrow"><i/>MAIN ADMINISTRATION LOGIN</span>
      <h3>Sign in to the Admin Dashboard</h3>
      <p>Enter your administrator password to manage all tours, trekking packages, bookings, inquiries, reviews, customers, and currency settings.</p>
      {!configured && <p className="admin-login-notice">Production admin credentials are not configured yet. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET (32+ characters) when deploying.</p>}
      <form onSubmit={login} className="admin-login-form">
        <label>
          <span>ADMINISTRATOR PASSWORD</span>
          <input type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter administrator password"/>
        </label>
        {message && <p className="admin-login-error" role="alert">{message}</p>}
        <button className="button button-gold" disabled={busy}>{busy ? <><ButtonSpinner size={15} /><span>SIGNING IN...</span></> : "SIGN IN TO DASHBOARD →"}</button>
      </form>
    </div>
  );
}
const categories = ["Overview", "Tours", "Trekking", "Bookings", "Inquiries", "Reviews", "Customers", "Currency", "Destinations", "Experiences", "Articles", "Testimonials", "Settings", "Newsletter"] as const;
type Category = typeof categories[number];
const types: Record<string, string> = { Experiences:"experience", Articles:"article", Testimonials:"testimonial" };
const keys: Record<string, keyof Data> = { Experiences:"experiences", Articles:"articles", Testimonials:"testimonials" };
const templates: Record<string, Record<string, unknown>> = {
  destination: { name:"New destination", region:"Hunza & Nagar", description:"Description", image:"/images/hunza-village.jpg", imageAlt:"A regional view of Hunza", imageCaption:"Regional view of Hunza", season:"Season on request", activities:["Photography"], nearby:[], difficulty:"Ask our team", travelInfo:"Contact us for current information.", relatedTours:["private-hunza-experience"] },
  tour: { title:"New journey", subtitle:"A journey worth remembering.", category:"Private", duration:"Flexible", groupSize:"On request", accommodation:"Confirmed in quote", transport:"Confirmed in quote", meals:"Confirmed in quote", priceUsd:"On request", pricePkr:"On request", image:"/images/hunza-village.jpg", imageAlt:"Hunza village", summary:"A journey through Northern Pakistan.", activities:[], included:["As confirmed in your quote"], excluded:["International flights"], itinerary:[{title:"Arrival",description:"A tailored arrival day."}], signature:false },
  experience: { title:"New experience", eyebrow:"THE SOUL OF HUNZA", description:"Experience description", image:"/images/hunza-village.jpg", imageAlt:"Hunza village", details:["Available on request"] },
  article: { title:"New article", category:"TRAVEL NOTES", excerpt:"An introduction to this story.", image:"/images/hunza-village.jpg", imageAlt:"Hunza village", readTime:"5 MIN READ", paragraphs:["Write your story here."] },
  testimonial: { name:"Traveller name", location:"", quote:"A genuine review shared with permission." },
};
export default function AdminDashboard({ data, inquiries: initialInquiries, subscribers, overrides, reviews: initialReviews = [], adminTours = [], travelers = [], preview = false, bookings = [], departures = [], rates = null, fallbackRates = null }: { preview?: boolean; bookings?: BookingRow[]; departures?: DepartureRow[]; rates?: ExchangeRates | null; fallbackRates?: { rates?: { EUR: number; GBP: number }; updatedAt?: string } | null; data: Data; inquiries: Inquiry[]; subscribers: Subscriber[]; overrides: Override[]; reviews?: ReviewRow[]; adminTours?: AdminTour[]; travelers?: TravelerProfile[] }) {
  const [reviewList, setReviewList] = useState(initialReviews); const [reviewFilter, setReviewFilter] = useState("pending");
  async function moderate(id: number, status: string) { const res = await fetch("/api/admin/reviews", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) }); if (res.ok) { setReviewList(list => list.map(r => r.id === id ? { ...r, status } : r)); router.refresh(); } else setMessage("Could not update review."); }
  async function removeReview(id: number) { if (!confirm("Permanently delete this review?")) return; const res = await fetch("/api/admin/reviews", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }); if (res.ok) setReviewList(list => list.filter(r => r.id !== id)); else setMessage("Could not delete review."); }
  const router = useRouter(); const [tab,setTab] = useState<Category>("Overview"); const [inquiryList,setInquiryList] = useState(initialInquiries); const [filter,setFilter] = useState(""); const [selected,setSelected] = useState(""); const [slug,setSlug] = useState(""); const [editor,setEditor] = useState(""); const [message,setMessage] = useState(""); const [settings,setSettings] = useState(data.settings); const [busy,setBusy] = useState(false);
  useEffect(() => { setReviewList(initialReviews); }, [initialReviews]);
  useEffect(() => { setInquiryList(initialInquiries); }, [initialInquiries]);
  useEffect(() => { setSettings(data.settings); }, [data.settings]);
  const type = types[tab];
  const baseItems = type ? (data[keys[tab]] as Item[]) : [];
  const hiddenItems: Item[] = type ? overrides.filter(o => o.type === type && o.data.hidden === true && !baseItems.some(i => i.slug === o.slug)).map(o => ({...o.data, slug:o.slug} as Item)) : [];
  const items = [...baseItems, ...hiddenItems].filter(i => `${i.slug} ${String(i.name || i.title || "")}`.toLowerCase().includes(filter.toLowerCase()));
  function switchTab(t: Category) { setTab(t); setSelected(""); setSlug(""); setEditor(""); setFilter(""); setMessage(""); }
  function choose(value: string) { setSelected(value); const item = [...baseItems,...hiddenItems].find(i=>i.slug===value); setSlug(value); setEditor(item ? JSON.stringify(item,null,2) : ""); setMessage(""); }
  function add() { setSelected("new"); setSlug(""); setEditor(JSON.stringify(templates[type],null,2)); setMessage("Choose a unique lowercase slug, then edit and save the content."); }
  async function saveContent() { try { setBusy(true); setMessage(""); const parsed = JSON.parse(editor); if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Content must be a JSON object."); const res = await fetch("/api/admin/content", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type,slug,data:parsed})}); const result = await res.json(); if (!res.ok) throw new Error(result.error); setMessage("Saved. Refreshing the website content…"); router.refresh(); } catch(e) { setMessage(e instanceof Error ? e.message : "Could not save."); } finally { setBusy(false); } }
  async function resetContent() { if (!slug || !confirm("Remove the saved override? Built-in content will return to its original values; custom content will be removed.")) return; const res = await fetch("/api/admin/content",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({type,slug})}); if (res.ok) { setMessage("Override removed."); setSelected(""); setEditor(""); router.refresh(); } else setMessage("Could not remove content."); }
  async function saveSettings() { setBusy(true); try { const res = await fetch("/api/admin/content", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:"settings",slug:"site",data:settings})}); if (!res.ok) throw new Error("Could not save settings."); setMessage("Settings saved."); router.refresh(); } catch(e) { setMessage(e instanceof Error ? e.message : "Could not save settings."); } finally { setBusy(false); } }
  function uploadLogo(e: React.ChangeEvent<HTMLInputElement>) { const file = e.target.files?.[0]; if (!file) return; if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size > 900000) { setMessage("Use a PNG, JPG or WebP logo smaller than 900 KB."); return; } const reader = new FileReader(); reader.onload = () => setSettings(s => ({...s,logoUrl:String(reader.result)})); reader.readAsDataURL(file); }
  async function status(id:number, value:string) { const res=await fetch("/api/admin/content",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status:value})}); if(res.ok)setInquiryList(list=>list.map(i=>i.id===id?{...i,status:value}:i)); else setMessage("Could not update inquiry."); }
  async function removeInquiry(id:number) { if(!confirm("Permanently delete this inquiry?"))return; const res=await fetch("/api/admin/content",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({inquiryId:id})}); if(res.ok)setInquiryList(list=>list.filter(i=>i.id!==id)); else setMessage("Could not delete inquiry."); }
  async function logout() { await fetch("/api/admin/auth",{method:"DELETE"}); router.refresh(); }
  return <><div className="admin-actions"><button onClick={logout}>Sign out</button></div><div className="admin-tabs">{categories.map(c=><button key={c} className={tab===c?"selected":""} onClick={()=>switchTab(c)}>{c}</button>)}</div><div className="admin-panel">{message && <p className="admin-notice" role="status">{message}</p>}
    {tab === "Inquiries" && <AdminInquiries inquiries={inquiryList as InquiryRow[]} />}
    {tab === "Overview" && <AdminOverview tours={adminTours} bookings={bookings} inquiries={inquiryList as InquiryRow[]} reviews={reviewList} customers={travelers.length} onNavigate={(t) => switchTab(t as Category)} />}
    {tab === "Bookings" && <AdminBookingsManager bookings={bookings} departures={departures} tours={adminTours.map((t) => ({ id: t.id, title: t.title, section: t.section }))} />}
    {tab === "Currency" && (rates ? <AdminCurrency rates={rates} fallback={fallbackRates} /> : <p>Exchange-rate settings are unavailable.</p>)}
    {tab === "Tours" && <AdminTourManager section="tours" tours={adminTours} />}
    {tab === "Trekking" && <AdminTourManager section="trekking" tours={adminTours} />}
    {tab === "Destinations" && <AdminDestinationManager destinations={data.destinations as unknown as Destination[]} tours={adminTours.map((t) => ({ slug: t.slug, title: t.title }))} />}
    {tab === "Customers" && <AdminTravelers travelers={travelers} />}
    {tab === "Reviews" && <AdminReviews reviews={reviewList} tours={adminTours.map((t) => ({ slug: t.slug, title: t.title }))} />}
    {tab === "Newsletter" && <><h2 style={{fontSize:34}}>Newsletter subscribers</h2><p>{subscribers.length} email {subscribers.length===1?"address":"addresses"} saved.</p>{subscribers.map(s=><div className="admin-inquiry" key={s.id}>{s.email} <small> · {new Date(s.createdAt).toLocaleDateString()}</small></div>)}</>}
    {tab === "Settings" && <><h2 style={{fontSize:34}}>Brand, social media and contact settings</h2><p>Upload your original company logo and manage your Instagram, Facebook, TikTok and contact URLs displayed in the website footer.</p><label>Original logo (PNG, JPG or WebP, max 900 KB)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={uploadLogo}/></label>{settings.logoUrl && <><img src={settings.logoUrl} alt="Current company logo" style={{maxWidth:220,maxHeight:100,objectFit:"contain",margin:"15px 0"}}/><button onClick={()=>setSettings(s=>({...s,logoUrl:""}))}>Remove logo</button></>}{[["instagram","Instagram URL"],["facebook","Facebook URL"],["tiktok","TikTok URL"],["email","Contact email"],["phone","Contact phone"],["whatsapp","WhatsApp number with country code"],["videoUrl","Travel video URL"]].map(([key,label])=><label key={key}>{label}<input value={settings[key]||""} placeholder={key === "instagram" || key === "facebook" || key === "tiktok" ? `https://www.${key}.com/...` : ""} onChange={e=>setSettings(s=>({...s,[key]:e.target.value}))}/></label>)}<div className="admin-actions"><button className="primary" disabled={busy} onClick={saveSettings}>Save settings</button></div></>}
    {type && <><h2 style={{fontSize:34}}>Manage {tab.toLowerCase()}</h2><p>Edit descriptions, prices, itineraries, image paths, and other fields below. Images can be changed using a valid URL or local path. Set <code>hidden</code> to <code>true</code> to hide an entry. Only publish genuine testimonials with permission.</p><label>Find an entry<input value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Search by name or slug"/></label><label>Select an entry<select value={selected} onChange={e=>choose(e.target.value)}><option value="">Choose an entry</option>{items.map(i=><option key={i.slug} value={i.slug}>{String(i.name||i.title||i.slug)}{i.hidden===true?" (hidden)":""}</option>)}</select></label><div className="admin-actions"><button onClick={add}>Add new {type}</button></div>{editor && <><label>URL slug<input value={slug} onChange={e=>setSlug(e.target.value)} disabled={selected!=="new"} placeholder="example-journey"/></label><label>Content (JSON)<textarea rows={22} value={editor} onChange={e=>setEditor(e.target.value)} spellCheck={false}/></label><div className="admin-actions"><button className="primary" disabled={busy} onClick={saveContent}>Save content</button>{selected!=="new" && <button onClick={resetContent}>Remove override / reset</button>}</div><p>For a built-in entry, reset restores the original. For a custom entry, reset removes it.</p></>}</>}
  </div></>;
}
