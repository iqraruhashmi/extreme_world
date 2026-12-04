"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { WHATSAPP_DISPLAY } from "@/lib/whatsapp";
import WhatsAppLink from "@/components/whatsapp-link";


export function WhatsAppIcon({ size = 22 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.5h-.01a9.43 9.43 0 0 1-4.81-1.32l-.35-.2-3.58.94.96-3.49-.23-.36a9.43 9.43 0 1 1 8.02 4.43zm8.03-17.46A11.3 11.3 0 0 0 12.05.72C5.8.72.71 5.8.71 12.05c0 2 .52 3.95 1.52 5.67L.62 23.6l6.01-1.58a11.3 11.3 0 0 0 5.42 1.38h.01c6.25 0 11.34-5.08 11.34-11.33 0-3.03-1.18-5.88-3.32-8.02z"/></svg>;
}

export default function WhatsAppWidget() {
  const [open, setOpen] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); launcher.current?.focus(); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  return <div className="travel-chat">
    {open && <section className="chat-panel wa-panel" id="whatsapp-panel" role="dialog" aria-modal="false" aria-label="Contact us on WhatsApp">
      <div className="chat-header wa-header"><div><span>EXTREME WORLD</span><h2>We&apos;re here to help.</h2><small>Typically replies on WhatsApp</small></div><button ref={closeButton} type="button" aria-label="Close WhatsApp panel" onClick={() => { setOpen(false); launcher.current?.focus(); }}><X size={21} /></button></div>
      <div className="chat-content">
        <div className="wa-bubble"><p>Need any help or additional information about our tours? Feel free to contact us on WhatsApp. Our team will be happy to assist you!</p></div>
        <WhatsAppLink className="wa-button"><WhatsAppIcon size={19} /> Chat on WhatsApp</WhatsAppLink>
        <p className="wa-number">WhatsApp: <WhatsAppLink ariaLabel={`Chat on WhatsApp at ${WHATSAPP_DISPLAY}`}>{WHATSAPP_DISPLAY}</WhatsAppLink></p>
      </div>
    </section>}
    <button type="button" ref={launcher} className={`chat-launcher wa-launcher ${open ? "open" : ""}`} onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="whatsapp-panel" aria-label={open ? "Close WhatsApp help" : "Contact us on WhatsApp"}>{open ? <X size={23} /> : <WhatsAppIcon size={23} />}<span>{open ? "Close" : "WhatsApp"}</span></button>
  </div>;
}
