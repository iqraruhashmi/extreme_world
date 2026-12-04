import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdminPreviewEnabled } from "@/lib/admin-preview";
import AdminPreview from "@/components/admin-preview";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Admin Dashboard Preview | EXTREME WORLD",
  description: "Interactive live preview of the EXTREME WORLD Admin Dashboard UI.",
  robots: { index: false, follow: false },
};

/** Interactive Admin Dashboard UI preview with realistic sample data. */
export default function AdminPreviewPage() {
  if (!isAdminPreviewEnabled()) notFound();
  return (
    <section className="page-content admin-preview-page">
      <div className="container admin-shell">
        <div className="admin-hero-bar">
          <div>
            <span className="eyebrow"><i />EXTREME WORLD CONTROL CENTER</span>
            <h1>Admin Dashboard <em>Preview.</em></h1>
            <p>Explore the complete administration interface—manage tours, trekking, bookings, inquiries, reviews, customers, and currency settings interactively.</p>
          </div>
          <div className="admin-hero-links">
            <Link href="/tours" className="tm-ghost">View Public Tours</Link>
            <Link href="/admin" className="tm-ghost">Production Login</Link>
          </div>
        </div>
        <AdminPreview />
      </div>
    </section>
  );
}
