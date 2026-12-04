"use client";
import { useState } from "react";
import { AlertCircle, ArrowRight, CheckCircle2, ImagePlus, Star, X } from "lucide-react";
import type { PublicReview } from "@/lib/reviews";
import { ButtonSpinner, useToast } from "@/components/toast";

export function Stars({ rating, size = 15 }: { rating: number; size?: number }) {
  return (
    <span className="review-stars" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} fill={n <= rating ? "currentColor" : "none"} className={n <= rating ? "on" : "off"} />
      ))}
    </span>
  );
}

export function ReviewCard({ review, showDate = false }: { review: PublicReview; showDate?: boolean }) {
  const initials = review.name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <article className="review-card">
      <Stars rating={review.rating} />
      <blockquote>“{review.body}”</blockquote>
      <div className="review-author">
        {review.photo ? (
          <img src={review.photo} alt={`Photo of ${review.name}`} loading="lazy" />
        ) : (
          <span className="review-initials" aria-hidden="true">
            {initials}
          </span>
        )}
        <span>
          <strong>{review.name}</strong>
          <small>{review.tripName}</small>
          {showDate && (
            <time dateTime={review.createdAt}>
              {new Date(review.createdAt).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </time>
          )}
        </span>
      </div>
    </article>
  );
}

async function shrinkImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
    const scale = Math.min(1, 480 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ReviewForm({ tripOptions }: { tripOptions: string[] }) {
  const { notify } = useToast();
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [photo, setPhoto] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function choosePhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10_000_000) {
      const msg = "Please choose a JPG, PNG or WebP image under 10 MB.";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Invalid photo", message: msg });
      return;
    }
    try {
      setPhoto(await shrinkImage(file));
      setError("");
    } catch {
      const msg = "We could not read that image. Please try another photo.";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Photo error", message: msg });
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;

    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    const name = String(data.name || "").trim();
    const tripName = String(data.tripName || "").trim();
    const body = String(data.body || "").trim();

    if (name.length < 2) {
      const msg = "Please enter your name (at least 2 characters).";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }
    if (!tripName) {
      const msg = "Please tell us which trip or tour you took.";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }
    if (rating < 1 || rating > 5) {
      const msg = "Please choose a star rating from 1 to 5.";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }
    if (body.length < 10) {
      const msg = "Please write at least 10 characters about your experience.";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }

    setStatus("sending");
    setError("");
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, name, tripName, body, rating, photo }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok || !json.ok) throw new Error(json.error || "Could not submit your review. Please try again.");
      setStatus("sent");
      form.reset();
      setRating(5);
      setPhoto(null);
      notify({
        kind: "success",
        title: "Review submitted",
        message: "Thank you! Your review will appear once approved by our team.",
      });
    } catch (failure) {
      const msg = failure instanceof Error ? failure.message : "Please try again.";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Review submission failed", message: msg });
    }
  }

  if (status === "sent") {
    return (
      <div className="success-box" role="status" aria-live="polite">
        <CheckCircle2 size={38} />
        <h3>Thank you for sharing.</h3>
        <p>Your review has been received and will appear on our website once our team has approved it.</p>
        <button type="button" className="text-link" onClick={() => setStatus("idle")}>
          WRITE ANOTHER REVIEW <ArrowRight size={15} />
        </button>
      </div>
    );
  }

  const shown = hover || rating;
  return (
    <form className="journey-form review-form" onSubmit={submit} id="write-review" noValidate>
      <div className="form-grid">
        <label>
          Your name <span>*</span>
          <input name="name" required minLength={2} maxLength={120} autoComplete="name" placeholder="As you'd like it shown" />
        </label>
        <label>
          Trip or tour <span>*</span>
          <input name="tripName" required maxLength={160} list="review-trips" placeholder="e.g. Hunza Skardu" />
          <datalist id="review-trips">
            {tripOptions.map((trip) => (
              <option key={trip} value={trip} />
            ))}
          </datalist>
        </label>
        <fieldset className="full-field review-rating">
          <legend>
            Your rating <span>*</span>
          </legend>
          <div onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                aria-pressed={rating === n}
                onMouseEnter={() => setHover(n)}
                onFocus={() => setHover(n)}
                onBlur={() => setHover(0)}
                onClick={() => setRating(n)}
              >
                <Star size={28} fill={n <= shown ? "currentColor" : "none"} />
              </button>
            ))}
            <small>{shown ? ["", "Poor", "Fair", "Good", "Very good", "Excellent"][shown] : "Select 1–5 stars"}</small>
          </div>
        </fieldset>
        <label className="full-field">
          Your review <span>*</span>
          <textarea
            name="body"
            required
            minLength={10}
            maxLength={3000}
            rows={5}
            placeholder="What made your journey memorable? (at least 10 characters)"
          />
        </label>
        <div className="full-field review-photo">
          <span>
            Your photo <em>(optional)</em>
          </span>
          {photo ? (
            <div className="review-photo-preview">
              <img src={photo} alt="Selected photo preview" />
              <button type="button" onClick={() => setPhoto(null)} aria-label="Remove photo">
                <X size={14} /> Remove
              </button>
            </div>
          ) : (
            <label className="review-photo-pick">
              <ImagePlus size={18} /> Add a photo
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} />
            </label>
          )}
        </div>
        <label className="honey" aria-hidden="true">
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className="form-note">
        Reviews are published after approval by our team. Please share only genuine experiences from trips you took with us.
      </p>
      {error && (
        <div className="contact-error-banner" role="alert" style={{ marginBottom: 16 }}>
          <AlertCircle size={18} />
          <div>
            <strong>Could not submit review</strong>
            <p>{error}</p>
          </div>
        </div>
      )}
      <button className="button button-dark" disabled={status === "sending"}>
        {status === "sending" ? (
          <>
            <ButtonSpinner size={16} />
            <span>SUBMITTING...</span>
          </>
        ) : (
          <>
            <span>SUBMIT YOUR REVIEW</span>
            <ArrowRight size={16} />
          </>
        )}
      </button>
    </form>
  );
}

/** Review form bound to a single tour: name, star rating and comment. */
export function TourReviewForm({ tourSlug, tourTitle }: { tourSlug: string; tourTitle: string }) {
  const { notify } = useToast();
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;

    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    const name = String(data.name || "").trim();
    const body = String(data.body || "").trim();

    if (name.length < 2) {
      const msg = "Please enter your name (at least 2 characters).";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }
    if (rating < 1 || rating > 5) {
      const msg = "Please choose a star rating from 1 to 5.";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }
    if (body.length < 10) {
      const msg = "Please write at least 10 characters about your experience.";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Validation error", message: msg });
      return;
    }

    setStatus("sending");
    setError("");
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, name, body, rating, tourSlug }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok || !json.ok) throw new Error(json.error || "Could not submit your review. Please try again.");
      setStatus("sent");
      form.reset();
      setRating(5);
      notify({
        kind: "success",
        title: "Review submitted",
        message: `Thank you! Your review of ${tourTitle} is pending approval.`,
      });
    } catch (failure) {
      const msg = failure instanceof Error ? failure.message : "Please try again.";
      setError(msg);
      setStatus("error");
      notify({ kind: "error", title: "Review submission failed", message: msg });
    }
  }

  if (status === "sent") {
    return (
      <div className="success-box" role="status" aria-live="polite">
        <CheckCircle2 size={34} />
        <h3>Thank you for your review.</h3>
        <p>Your review of {tourTitle} will appear on this page once our team has approved it.</p>
        <button type="button" className="text-link" onClick={() => setStatus("idle")}>
          WRITE ANOTHER REVIEW <ArrowRight size={15} />
        </button>
      </div>
    );
  }

  const shown = hover || rating;
  return (
    <form className="journey-form review-form tour-review-form" onSubmit={submit} aria-label={`Review ${tourTitle}`} noValidate>
      <div className="form-grid">
        <label className="full-field">
          Your name <span>*</span>
          <input name="name" required minLength={2} maxLength={120} autoComplete="name" placeholder="As you'd like it shown" />
        </label>
        <fieldset className="full-field review-rating">
          <legend>
            Your rating <span>*</span>
          </legend>
          <div onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                aria-pressed={rating === n}
                onMouseEnter={() => setHover(n)}
                onFocus={() => setHover(n)}
                onBlur={() => setHover(0)}
                onClick={() => setRating(n)}
              >
                <Star size={26} fill={n <= shown ? "currentColor" : "none"} />
              </button>
            ))}
            <small>{shown ? ["", "Poor", "Fair", "Good", "Very good", "Excellent"][shown] : "Select 1–5 stars"}</small>
          </div>
        </fieldset>
        <label className="full-field">
          Your review <span>*</span>
          <textarea
            name="body"
            required
            minLength={10}
            maxLength={3000}
            rows={4}
            placeholder={`How was ${tourTitle}? (at least 10 characters)`}
          />
        </label>
        <label className="honey" aria-hidden="true">
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className="form-note">Reviews are published after approval and appear only on this tour.</p>
      {error && (
        <div className="contact-error-banner" role="alert" style={{ marginBottom: 16 }}>
          <AlertCircle size={18} />
          <div>
            <strong>Could not submit review</strong>
            <p>{error}</p>
          </div>
        </div>
      )}
      <button className="button button-dark" disabled={status === "sending"}>
        {status === "sending" ? (
          <>
            <ButtonSpinner size={16} />
            <span>SUBMITTING...</span>
          </>
        ) : (
          <>
            <span>SUBMIT REVIEW</span>
            <ArrowRight size={16} />
          </>
        )}
      </button>
    </form>
  );
}
