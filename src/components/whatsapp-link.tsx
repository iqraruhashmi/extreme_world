"use client";
import type { ReactNode } from "react";
import { whatsappLink } from "@/lib/whatsapp";

/**
 * A plain anchor to https://wa.me/ that opens in a new tab.
 * If the site itself is shown inside a frame (e.g. a preview pane), we explicitly open a
 * top-level tab so WhatsApp never loads inside the frame (which causes ERR_BLOCKED_BY_RESPONSE).
 */
export default function WhatsAppLink({ className, children, href = whatsappLink(), ariaLabel }: { className?: string; children: ReactNode; href?: string; ariaLabel?: string }) {
  function handleClick(event: React.MouseEvent<HTMLAnchorElement>) {
    let framed = false;
    try { framed = window.self !== window.top; } catch { framed = true; }
    if (!framed) return; // normal sites: let the browser follow target="_blank"
    event.preventDefault();
    const tab = window.open(href, "_blank");
    if (tab) { try { tab.opener = null; } catch { /* ignore */ } return; }
    try { if (window.top) window.top.location.href = href; } catch { /* popups blocked by the host frame */ }
  }
  return <a className={className} href={href} target="_blank" rel="noopener noreferrer" aria-label={ariaLabel} onClick={handleClick}>{children}</a>;
}
