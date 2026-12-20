// Release dates come as "2027-01-14". They're read as a day on the visitor's own calendar.

const DAY = 24 * 60 * 60 * 1000;
const toDate = (iso) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

// Whole days from today: 0 today, 1 tomorrow, -1 yesterday
export const daysUntil = (iso) => {
  const now = new Date();
  return Math.round((toDate(iso) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / DAY);
};

export const isReleased = (iso) => Boolean(iso) && daysUntil(iso) <= 0;

// { month: "Jan", day: 14 } for the date block on a card
export const dateParts = (iso) => ({ month: toDate(iso).toLocaleDateString("en-US", { month: "short" }), day: toDate(iso).getDate() });

// "Today", "Tomorrow", "Thursday, January 14" (with the year when it isn't this one)
export const releaseDay = (iso) => {
  const days = daysUntil(iso);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  const date = toDate(iso);
  const year = date.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" };
  return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", ...year });
};

// Puts sorted titles under headings: "Next 7 days" / "Last 7 days", then by month
export const groupByRelease = (items) => {
  const groups = [];
  items.forEach((item) => {
    const days = daysUntil(item.releaseDate);
    const label =
      Math.abs(days) <= 7 ? (days > 0 ? "Next 7 days" : "Last 7 days") : toDate(item.releaseDate).toLocaleDateString("en-US", { month: "long", year: "numeric" });
    const last = groups.at(-1);
    if (last?.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  });
  return groups;
};
