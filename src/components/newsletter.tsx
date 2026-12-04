"use client";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { ButtonSpinner, useToast } from "@/components/toast";

export default function Newsletter() {
  const { notify } = useToast();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      const err = "Please enter a valid email address.";
      setMessage(err);
      notify({ kind: "error", title: "Invalid email", message: err });
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Unable to subscribe right now.");
      setMessage("Thank you for joining us.");
      setEmail("");
      notify({
        kind: "success",
        title: "Subscribed",
        message: "You're subscribed to EXTREME WORLD travel stories.",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Please try again.";
      setMessage(msg);
      notify({ kind: "error", title: "Subscription failed", message: msg });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="newsletter-form" onSubmit={submit} noValidate>
      <label htmlFor="newsletter-email">YOUR EMAIL ADDRESS</label>
      <div>
        <input
          id="newsletter-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email address"
          required
          disabled={loading}
        />
        <button type="submit" disabled={loading} aria-label="Subscribe to newsletter">
          {loading ? <ButtonSpinner size={18} /> : <ArrowRight size={19} />}
        </button>
      </div>
      <p aria-live="polite">{message || "By subscribing, you agree to receive travel inspiration from us."}</p>
    </form>
  );
}
