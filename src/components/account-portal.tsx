"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Compass, LogOut, ShieldCheck, UserRound } from "lucide-react";
import type { TravelerSessionUser } from "@/lib/traveler-auth";

type SavedInquiry = {
  id: number;
  kind: string;
  status: string;
  createdAt: string;
  details: Record<string, string>;
};

export default function AccountPortal({
  user,
  inquiries,
  initialMode = "login",
}: {
  user: TravelerSessionUser | null;
  inquiries: SavedInquiry[];
  initialMode?: "login" | "signup";
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const formData = new FormData(event.currentTarget);
    const payload = {
      mode,
      name: String(formData.get("name") || ""),
      email: String(formData.get("email") || ""),
      password: String(formData.get("password") || ""),
    };
    try {
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Please check your details and try again.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setBusy(true);
    try {
      await fetch("/api/account", { method: "DELETE" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  if (user) {
    return (
      <div className="account-dashboard">
        <div className="account-welcome-card">
          <div>
            <span className="eyebrow"><i />TRAVELER ACCOUNT</span>
            <h2>Welcome back, <em>{user.name}.</em></h2>
            <p>Signed in as <strong>{user.email}</strong>. Track your tour and custom journey requests or start planning your next Northern Pakistan experience.</p>
          </div>
          <div className="account-welcome-actions">
            <Link href="/customTour" className="button button-gold">BUILD A CUSTOM TOUR <ArrowRight size={15} /></Link>
            <button type="button" className="account-signout" onClick={handleSignOut} disabled={busy}>
              <LogOut size={15} /> {busy ? "SIGNING OUT..." : "SIGN OUT"}
            </button>
          </div>
        </div>

        <div className="account-inquiries-head">
          <div>
            <span className="eyebrow"><i />YOUR JOURNEY REQUESTS</span>
            <h3>Saved inquiries ({inquiries.length})</h3>
          </div>
          <Link href="/contact" className="text-link">NEW JOURNEY INQUIRY <ArrowRight size={15} /></Link>
        </div>

        {inquiries.length === 0 ? (
          <div className="empty-state">
            <p>You have not submitted any journey inquiries under {user.email} yet.</p>
            <div style={{ marginTop: 20 }}>
              <Link href="/tours" className="button button-dark">EXPLORE OUR TOURS <ArrowRight size={15} /></Link>
            </div>
          </div>
        ) : (
          <div className="account-inquiry-list">
            {inquiries.map((item) => (
              <article key={item.id} className="account-inquiry-card">
                <div className="account-inquiry-top">
                  <span className="eyebrow">
                    {item.kind === "custom-tour" ? "CUSTOM TOUR INQUIRY" : item.kind === "chat" ? "TRAVEL TEAM MESSAGE" : "TOUR INQUIRY"}
                  </span>
                  <span className="account-status-badge">{item.status.toUpperCase()}</span>
                </div>
                <h4>{item.details.package || item.details.destination || "Northern Pakistan Journey"}</h4>
                {item.details.destinations && <p><strong>Selected places:</strong> {item.details.destinations}</p>}
                {!item.details.destinations && item.details.destination && <p><strong>Destination:</strong> {item.details.destination}</p>}
                {(item.details.arrivalDate || item.details.departureDate) && (
                  <p><strong>Preferred dates:</strong> {item.details.arrivalDate || "Flexible"} → {item.details.departureDate || "Flexible"}</p>
                )}
                {item.details.requests && <p>{item.details.requests}</p>}
                <small>Submitted {new Date(item.createdAt).toLocaleDateString()} · Reference #{item.id}</small>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="contact-grid">
      <div className="contact-intro">
        <span className="eyebrow"><i />YOUR PERSONAL TRAVEL SPACE</span>
        <h2>Plan thoughtfully. <em>Keep every detail close.</em></h2>
        <p>Create an EXTREME WORLD traveler account or sign in to view the tour inquiries, custom place selections and messages submitted with your email address.</p>
        <div className="account-benefits">
          <div><Compass size={20} /><span><strong>Custom Tour Continuity</strong><small>Review inquiries for Hunza, Skardu and custom multi-stop routes in one place.</small></span></div>
          <div><UserRound size={20} /><span><strong>Tailored Personal Support</strong><small>Keep your travel requests organized while coordinating with our Hunza-rooted team.</small></span></div>
          <div><ShieldCheck size={20} /><span><strong>Private &amp; Secure</strong><small>Encrypted password protection with private HTTP-only sessions.</small></span></div>
        </div>
        <div className="contact-info">
          <span className="eyebrow"><i />WEBSITE ADMINISTRATOR?</span>
          <p>Manage tours, destinations and incoming inquiries from the <Link href="/admin" className="text-link">Administrator Portal</Link>.</p>
        </div>
      </div>

      <div className="journey-form account-auth-box">
        <div className="account-auth-tabs" role="tablist" aria-label="Account access mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={mode === "login" ? "active" : ""}
            onClick={() => { setMode("login"); setError(""); }}
          >
            LOGIN
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "signup"}
            className={mode === "signup" ? "active" : ""}
            onClick={() => { setMode("signup"); setError(""); }}
          >
            SIGN UP
          </button>
        </div>

        <form onSubmit={handleSubmit} className="account-auth-form">
          {mode === "signup" && (
            <label>
              Full name <span>*</span>
              <input name="name" required maxLength={160} autoComplete="name" placeholder="Your full name" />
            </label>
          )}
          <label>
            Email address <span>*</span>
            <input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="you@example.com" />
          </label>
          <label>
            Password <span>*</span>
            <input
              name="password"
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
            />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="button button-dark" disabled={busy}>
            {busy ? "PLEASE WAIT..." : mode === "login" ? "LOG IN TO YOUR ACCOUNT" : "CREATE TRAVELER ACCOUNT"} <ArrowRight size={16} />
          </button>
          <p className="form-note">
            {mode === "login" ? (
              <>New to EXTREME WORLD? <button type="button" className="inline-switch-btn" onClick={() => { setMode("signup"); setError(""); }}>Create an account</button></>
            ) : (
              <>Already have an account? <button type="button" className="inline-switch-btn" onClick={() => { setMode("login"); setError(""); }}>Log in instead</button></>
            )}
          </p>
        </form>
      </div>
    </div>
  );
}
