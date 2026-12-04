"use client";
import { useState } from "react";
import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { ButtonSpinner, useToast } from "@/components/toast";

/** Soul of Hunza keeps a personalised inquiry flow (separate from bookings and Custom Tour inquiries). */
export default function SoulInquiryForm({
  options,
  initialExperience = "",
}: {
  options: { group: string; items: string[] }[];
  initialExperience?: string;
}) {
  const { notify } = useToast();
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;

    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    const name = String(data.name || "").trim();
    const email = String(data.email || "").trim();
    const phone = String(data.phone || "").trim();
    const experience = String(data.experience || "").trim();

    if (name.length < 2) {
      const msg = "Please enter your full name (at least 2 characters).";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      const msg = "Please enter a valid email address.";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }
    if (!/^\+?[0-9 ()-]{6,30}$/.test(phone)) {
      const msg = "Please enter a valid phone or WhatsApp number with country code.";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }
    if (!experience) {
      const msg = "Please select the experience or package you are interested in.";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }

    setStatus("sending");
    setError("");
    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          name,
          email,
          phone,
          experience,
          inquiryType: "soul-of-hunza",
          package: experience,
        }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok || !json.ok) {
        throw new Error(json.error || "We could not send your inquiry. Please try again.");
      }
      setStatus("sent");
      form.reset();
      notify({
        kind: "success",
        title: "Soul of Hunza inquiry sent",
        message: "Our Hunza team has received your cultural inquiry.",
      });
    } catch (failure) {
      const msg = failure instanceof Error ? failure.message : "Please try again.";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Submission failed", message: msg });
    }
  }

  if (status === "sent") {
    return (
      <div className="success-box" role="status" aria-live="polite">
        <CheckCircle2 size={38} />
        <h3>Your inquiry has been received.</h3>
        <p>
          Thank you. Our Hunza team will review your request and contact you to shape your experience. This is an
          inquiry, not a confirmed booking.
        </p>
        <button type="button" className="text-link" onClick={() => setStatus("idle")}>
          SEND ANOTHER INQUIRY <ArrowRight size={15} />
        </button>
      </div>
    );
  }

  return (
    <form className="journey-form" onSubmit={submit} id="soul-inquiry-form" aria-label="Soul of Hunza inquiry" noValidate>
      <div className="form-grid">
        <label>
          Full name <span>*</span>
          <input name="name" required minLength={2} maxLength={160} autoComplete="name" placeholder="Your full name" />
        </label>
        <label>
          Email <span>*</span>
          <input name="email" type="email" required maxLength={254} autoComplete="email" placeholder="you@example.com" />
        </label>
        <label>
          Phone / WhatsApp <span>*</span>
          <input
            name="phone"
            type="tel"
            required
            maxLength={60}
            placeholder="Include country code"
            autoComplete="tel"
          />
        </label>
        <label>
          Number of travelers <span>*</span>
          <input name="travelers" type="number" min={1} max={100} defaultValue={2} required />
        </label>
        <label className="full-field">
          Experience or package <span>*</span>
          <select name="experience" required defaultValue={initialExperience}>
            <option value="" disabled>
              Choose an experience or package
            </option>
            {options.map((group) => (
              <optgroup key={group.group} label={group.group}>
                {group.items.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </optgroup>
            ))}
            <option value="Not sure yet — please advise">Not sure yet — please advise</option>
          </select>
        </label>
        <label className="full-field">
          Preferred dates
          <input name="preferredDates" maxLength={200} placeholder="e.g. late September 2026, flexible" />
        </label>
        <label className="full-field">
          Special requests
          <textarea
            name="requests"
            rows={4}
            maxLength={4000}
            placeholder="Interests, dietary needs, who you're travelling with…"
          />
        </label>
        <label className="honey" aria-hidden="true">
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className="form-note">
        We&apos;ll reply personally. Experiences with local hosts are arranged with their consent and subject to
        availability.
      </p>
      {status === "error" && (
        <div className="contact-error-banner" role="alert" style={{ marginBottom: 16 }}>
          <AlertCircle size={18} />
          <div>
            <strong>Could not send inquiry</strong>
            <p>{error}</p>
          </div>
        </div>
      )}
      <button className="button button-dark" disabled={status === "sending"}>
        {status === "sending" ? (
          <>
            <ButtonSpinner size={16} />
            <span>SENDING...</span>
          </>
        ) : (
          <>
            <span>SEND INQUIRY</span>
            <ArrowRight size={16} />
          </>
        )}
      </button>
    </form>
  );
}
