"use client";
import Link from "next/link";
import { AlertCircle, ArrowRight, RotateCcw } from "lucide-react";

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="page-content">
      <div className="container">
        <div className="empty-state ew-error-state" role="alert">
          <AlertCircle size={38} className="ew-error-icon" />
          <h2>Something interrupted this page.</h2>
          <p>{error?.message || "We could not load this section right now. Please try again."}</p>
          <div className="ew-error-actions">
            <button type="button" className="button button-dark" onClick={() => reset()}>
              <RotateCcw size={15} /> TRY AGAIN
            </button>
            <Link href="/" className="text-link">
              RETURN HOME <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
