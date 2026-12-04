"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, CheckCircle2, ChevronDown, ChevronUp, Mail, MapPin, Send } from "lucide-react";
import type { Tour, Destination } from "@/lib/data";
import { customTourUrl } from "@/lib/customTour";
import { ButtonSpinner, useToast } from "@/components/toast";

const CONTACT_EMAIL = "extremeworld203@gmail.com";
const FORMSUBMIT_ACTION = `https://formsubmit.co/${CONTACT_EMAIL}`;
const FORMSUBMIT_AJAX = `https://formsubmit.co/ajax/${CONTACT_EMAIL}`;

type Props = {
  tours?: Tour[];
  destinations?: Destination[];
  initialTour?: string;
  initialDestination?: string;
  initialRequests?: string;
  selectedPlaces?: Destination[];
  tourSlug?: string;
  initiallySent?: boolean;
};

export default function JourneyForm({
  tours = [],
  destinations = [],
  initialTour = "",
  initialDestination = "",
  initialRequests = "",
  selectedPlaces = [],
  tourSlug = "",
  initiallySent = false,
}: Props) {
  const { notify } = useToast();
  const isCustomOrTourInquiry = Boolean(selectedPlaces.length > 0 || initialTour || initialDestination);
  const [showTravelDetails, setShowTravelDetails] = useState(isCustomOrTourInquiry);

  const defaultSubject =
    selectedPlaces.length > 0
      ? `Custom Tour Inquiry (${selectedPlaces.map((p) => p.name).join(", ")})`
      : initialTour
        ? `Inquiry about ${initialTour}`
        : initialDestination
          ? `Inquiry about ${initialDestination}`
          : "";

  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(initiallySent ? "sent" : "idle");
  const [error, setError] = useState("");
  const [nextUrl, setNextUrl] = useState("");
  const [submittedData, setSubmittedData] = useState<{ subject: string; body: string }>({
    subject: `[EXTREME WORLD] ${defaultSubject || "Website Contact Inquiry"}`,
    body: "",
  });

  useEffect(() => {
    setNextUrl(`${window.location.origin}/contact?sent=1`);
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    if (formData.get("_honey") || formData.get("website")) return;

    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const whatsapp = String(formData.get("whatsapp") || "").trim();
    const subjectText = String(formData.get("subject") || defaultSubject || "Website Contact Inquiry").trim();
    const messageText = String(formData.get("message") || formData.get("requests") || "").trim();
    const arrivalDate = String(formData.get("arrivalDate") || "").trim();
    const departureDate = String(formData.get("departureDate") || "").trim();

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
    if (phone && !/^\+?[0-9 ()-]{6,30}$/.test(phone)) {
      const msg = "Please enter a valid phone or WhatsApp number, or leave it blank.";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }
    if (arrivalDate && departureDate && departureDate < arrivalDate) {
      const msg = "Departure date must be on or after the arrival date.";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }
    if (subjectText.length < 2) {
      const msg = "Please enter a subject for your message.";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }
    if (!isCustomOrTourInquiry && messageText.length < 5) {
      const msg = "Please write your message (at least 5 characters).";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }

    setStatus("sending");
    setError("");

    const payload = {
      ...Object.fromEntries(formData.entries()),
      name,
      email,
      phone,
      whatsapp,
      subject: subjectText,
      package: String(formData.get("package") || initialTour || (selectedPlaces.length > 0 ? "Custom Tour" : subjectText)),
      destination: String(formData.get("destination") || initialDestination || selectedPlaces[0]?.name || ""),
      destinationSlugs: selectedPlaces.map((p) => p.slug).join(","),
      tourSlug,
      inquiryType: selectedPlaces.length > 0 ? "custom-tour" : undefined,
      requests: messageText || `Inquiry regarding ${subjectText}`,
      message: messageText || `Inquiry regarding ${subjectText}`,
    };

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok || !json.ok) {
        throw new Error(json.error || "Could not send your message. Please check your details and try again.");
      }

      // Browser-side FormSubmit relay, only when the server could not email the team itself
      // (otherwise every inquiry would arrive twice).
      if (!json.delivered && !json.duplicate) {
        const fsData = new FormData();
        fsData.append("name", name);
        fsData.append("email", email);
        fsData.append("phone", phone || "Not provided");
        fsData.append("subject", subjectText);
        if (selectedPlaces.length > 0) {
          fsData.append("selected_destinations", selectedPlaces.map((p) => `${p.name} (${p.region})`).join(" | "));
        }
        fsData.append("message", messageText || `Inquiry regarding ${subjectText}`);
        fsData.append("_subject", `[EXTREME WORLD] ${subjectText}`);
        fsData.append("_replyto", email);
        fsData.append("_template", "table");
        fsData.append("_captcha", "false");
        fetch(FORMSUBMIT_AJAX, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: fsData,
        }).catch(() => undefined);
      }

      setSubmittedData({
        subject: `[EXTREME WORLD] ${subjectText}`,
        body: `Name: ${name}\nEmail: ${email}\nPhone: ${phone || "N/A"}\n\n${messageText}`,
      });
      setStatus("sent");
      form.reset();
      notify({
        kind: "success",
        title: "Message sent",
        message: `Your inquiry has been saved and routed to ${CONTACT_EMAIL}.`,
      });
    } catch (failure) {
      const msg =
        failure instanceof Error ? failure.message : "Could not send your message right now. Please try again.";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Submission failed", message: msg });
    }
  }

  if (status === "sent") {
    const mailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(submittedData.subject)}&body=${encodeURIComponent(submittedData.body)}`;
    return (
      <div className="contact-form-card contact-success-card" role="status" aria-live="polite">
        <div className="contact-success-icon">
          <CheckCircle2 size={36} />
        </div>
        <span className="eyebrow">MESSAGE RECEIVED</span>
        <h3>Your journey starts here.</h3>
        <p>
          Thank you for reaching out. Your inquiry has been received and routed to our travel team at{" "}
          <a href={mailtoHref} className="contact-email-highlight">
            {CONTACT_EMAIL}
          </a>
          . Please note that an inquiry is a request, not a confirmed reservation.
        </p>
        <div className="contact-success-actions">
          <a href={mailtoHref} className="button button-gold">
            <Mail size={15} /> EMAIL {CONTACT_EMAIL.toUpperCase()} DIRECTLY
          </a>
          <button className="text-link" type="button" onClick={() => setStatus("idle")}>
            SEND ANOTHER MESSAGE <ArrowRight size={15} />
          </button>
        </div>
      </div>
    );
  }

  const destinationOptions = selectedPlaces.length ? selectedPlaces : destinations;

  return (
    <form
      id="inquiry"
      action={FORMSUBMIT_ACTION}
      method="POST"
      onSubmit={submit}
      className="contact-form-card journey-form"
      aria-label="Contact and Custom Journey Inquiry Form"
      noValidate
    >
      <div className="contact-form-header">
        <span className="eyebrow">
          <i />
          {selectedPlaces.length > 0 ? "CUSTOM TOUR INQUIRY" : "SEND US A MESSAGE"}
        </span>
        <h3>{selectedPlaces.length > 0 ? "Request Your Custom Journey" : "Get in Touch"}</h3>
        <p>
          Fill out the form below and your message will be saved and delivered to{" "}
          <strong>{CONTACT_EMAIL}</strong>.
        </p>
      </div>

      {selectedPlaces.length > 0 && (
        <section className="inquiry-places" aria-label="Custom tour destinations">
          <span className="eyebrow">
            <MapPin size={14} />
            YOUR SELECTED DESTINATIONS
          </span>
          <div className="tag-list">
            {selectedPlaces.map((place) => (
              <span key={place.slug}>
                {place.name} · {place.region}
              </span>
            ))}
          </div>
          <Link className="text-link" href={customTourUrl("/customTour", selectedPlaces.map((place) => place.slug))}>
            EDIT SELECTION <ArrowRight size={13} />
          </Link>
        </section>
      )}

      {/* FormSubmit configuration fields */}
      <input type="hidden" name="_subject" value={`[EXTREME WORLD] ${defaultSubject || "New Contact Form Submission"}`} />
      <input type="hidden" name="_template" value="table" />
      <input type="hidden" name="_captcha" value="false" />
      {nextUrl && <input type="hidden" name="_next" value={nextUrl} />}
      <input type="text" name="_honey" style={{ display: "none" }} tabIndex={-1} autoComplete="off" />
      <label className="honey" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>

      <input type="hidden" name="tourSlug" value={tourSlug} />
      <input type="hidden" name="destinationSlugs" value={selectedPlaces.map((place) => place.slug).join(",")} />
      {selectedPlaces.length > 0 && (
        <>
          <input type="hidden" name="inquiryType" value="custom-tour" />
          <input
            type="hidden"
            name="selected_destinations"
            value={selectedPlaces.map((p) => `${p.name} (${p.region})`).join(" | ")}
          />
        </>
      )}

      <div className="contact-fields-grid">
        <label className="contact-field">
          <span>
            Full Name <em>*</em>
          </span>
          <input
            type="text"
            name="name"
            required
            minLength={2}
            maxLength={160}
            placeholder="Enter your full name"
            autoComplete="name"
          />
        </label>

        <label className="contact-field">
          <span>
            Email Address <em>*</em>
          </span>
          <input
            type="email"
            name="email"
            required
            maxLength={254}
            placeholder="you@example.com"
            autoComplete="email"
          />
        </label>

        <label className="contact-field">
          <span>Phone / WhatsApp Number</span>
          <input
            type="tel"
            name="phone"
            maxLength={60}
            placeholder="+1 234 567 8900 (optional)"
            autoComplete="tel"
          />
        </label>

        <label className="contact-field">
          <span>
            Subject <em>*</em>
          </span>
          <input
            type="text"
            name="subject"
            required
            minLength={2}
            maxLength={200}
            defaultValue={defaultSubject || "General Inquiry"}
            placeholder="e.g. General Inquiry, Custom Tour, Trekking Question"
          />
        </label>

        <div className="contact-field-full">
          <button
            type="button"
            className="contact-toggle-travel"
            aria-expanded={showTravelDetails}
            onClick={() => setShowTravelDetails((prev) => !prev)}
          >
            <span>
              {showTravelDetails
                ? "Hide optional travel & custom tour preferences"
                : "Planning a trip or custom tour? Add travel dates, destinations & preferences"}
            </span>
            {showTravelDetails ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>

        {showTravelDetails && (
          <>
            <label className="contact-field">
              <span>{selectedPlaces.length ? "Primary Destination" : "Destination"}</span>
              <select name="destination" defaultValue={initialDestination || selectedPlaces[0]?.name || ""}>
                <option value="">Where would you like to go?</option>
                {destinationOptions.map((place) => (
                  <option key={place.slug} value={place.name}>
                    {place.name} — {place.region}
                  </option>
                ))}
              </select>
            </label>

            <label className="contact-field">
              <span>Tour or Package</span>
              <select name="package" defaultValue={initialTour || (selectedPlaces.length ? "Custom Tour" : "")}>
                <option value="">Help me choose / custom journey</option>
                {!tours.some((tour) => tour.title === "Custom Tour") && (
                  <option value="Custom Tour">Custom Tour — your selected places</option>
                )}
                {tours.map((tour) => (
                  <option key={tour.slug} value={tour.title}>
                    {tour.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="contact-field">
              <span>Arrival Date</span>
              <input type="date" name="arrivalDate" />
            </label>

            <label className="contact-field">
              <span>Departure Date</span>
              <input type="date" name="departureDate" />
            </label>

            <label className="contact-field">
              <span>Adults</span>
              <input name="adults" type="number" min="1" max="100" defaultValue="2" />
            </label>

            <label className="contact-field">
              <span>Children</span>
              <input name="children" type="number" min="0" max="100" defaultValue="0" />
            </label>

            <label className="contact-field">
              <span>Accommodation Preference</span>
              <select name="accommodation" defaultValue="">
                <option value="">Choose your preferred stay</option>
                <option>Luxury hotel</option>
                <option>Comfort hotel</option>
                <option>Local guesthouse</option>
                <option>Homestay, if available</option>
                <option>Open to suggestions</option>
              </select>
            </label>

            <label className="contact-field">
              <span>Transportation Preference</span>
              <select name="transport" defaultValue="">
                <option value="">No preference</option>
                <option>Private car / SUV</option>
                <option>4×4 jeep where needed</option>
                <option>Minibus for groups</option>
                <option>Include domestic flights where possible</option>
              </select>
            </label>

            <label className="contact-field">
              <span>Travel Preferences</span>
              <input
                name="preferences"
                maxLength={200}
                placeholder="e.g. slow pace, photography, culture, light trekking"
              />
            </label>

            <label className="contact-field">
              <span>Estimated Budget</span>
              <input name="budget" maxLength={200} placeholder="e.g. USD 1,500 per person" />
            </label>
          </>
        )}

        <label className="contact-field contact-field-full">
          <span>
            Your Message <em>*</em>
          </span>
          <textarea
            name="message"
            required={!isCustomOrTourInquiry}
            minLength={isCustomOrTourInquiry ? 2 : 5}
            rows={5}
            maxLength={4000}
            defaultValue={initialRequests}
            placeholder="Write your message, questions, or travel requirements here..."
          />
        </label>
      </div>

      {status === "error" && (
        <div className="contact-error-banner" role="alert">
          <AlertCircle size={18} />
          <div>
            <strong>Could not submit form</strong>
            <p>{error}</p>
          </div>
        </div>
      )}

      <div className="contact-form-footer">
        <button type="submit" className="contact-submit-btn" disabled={status === "sending"}>
          {status === "sending" ? (
            <>
              <ButtonSpinner size={15} />
              <span>Sending...</span>
            </>
          ) : (
            <>
              <span>{selectedPlaces.length > 0 ? "Request Your Journey" : "Send Message"}</span>
              <Send size={15} />
            </>
          )}
        </button>
        <small className="contact-direct-note">
          Delivered to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </small>
      </div>
    </form>
  );
}
