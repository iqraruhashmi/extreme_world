"use client";
import { useEffect, useState } from "react";

/**
 * Lightweight, responsive brand preloader for EXTREME WORLD.
 * Dismisses automatically once the document is interactive or after a short failsafe timeout
 * so users are never stuck on the loading screen.
 */
export default function Preloader({ logoUrl }: { logoUrl?: string }) {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let dismissed = false;
    const hide = () => {
      if (dismissed) return;
      dismissed = true;
      setLeaving(true);
      window.setTimeout(() => setVisible(false), 320);
    };

    if (document.readyState === "complete" || document.readyState === "interactive") {
      const quickTimer = window.setTimeout(hide, 180);
      return () => window.clearTimeout(quickTimer);
    }

    window.addEventListener("DOMContentLoaded", hide, { once: true });
    window.addEventListener("load", hide, { once: true });
    // Failsafe so loading failures never leave users stuck
    const failsafe = window.setTimeout(hide, 1200);

    return () => {
      window.removeEventListener("DOMContentLoaded", hide);
      window.removeEventListener("load", hide);
      window.clearTimeout(failsafe);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`ew-preloader ${leaving ? "ew-preloader-hide" : ""}`}
      role="status"
      aria-live="polite"
      aria-label="Loading EXTREME WORLD"
    >
      <div className="ew-preloader-inner">
        <div className="ew-preloader-emblem" aria-hidden="true">
          <svg width="46" height="28" viewBox="0 0 46 28" fill="none">
            <path
              d="M2 26L15.5 5L24.5 18L31.5 9L44 26H2Z"
              stroke="#c8ab7b"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        {logoUrl ? (
          <img src={logoUrl} alt="EXTREME WORLD" className="ew-preloader-logo" />
        ) : (
          <div className="ew-preloader-brand">
            EXTREME<span>WORLD</span>
            <small>EXPLORE BEYOND LIMITS.</small>
          </div>
        )}
        <div className="ew-preloader-bar" aria-hidden="true">
          <span />
        </div>
      </div>
    </div>
  );
}
