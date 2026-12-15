// Shared values for the admin pages

export const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "—";

export const selectClass =
  "h-10 rounded-[6px] border border-white/20 bg-mm-surface px-3 text-sm text-mm-ink focus:border-mm-ink focus:outline-none";

export const rowClass = "border-b border-mm-border/60 last:border-0 hover:bg-white/[0.03]";
