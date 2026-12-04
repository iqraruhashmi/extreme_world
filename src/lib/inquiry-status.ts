/** Inquiry workflow statuses (Custom Tour & Soul of Hunza use the full pipeline; legacy values kept for history). */
export const INQUIRY_STATUSES = ["new", "contacted", "in_discussion", "proposal_sent", "accepted", "rejected", "closed", "confirmed", "cancelled"] as const;
export const PIPELINE_STATUSES = ["new", "contacted", "in_discussion", "proposal_sent", "accepted", "rejected", "closed"] as const;
export const statusLabel = (s: string) => s.split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
