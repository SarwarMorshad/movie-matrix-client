// The advanced filters on the Movies and TV Shows pages (Pro and Premium).
// The values must match what the server's src/utils/discoverFilters.js understands.

const thisYear = new Date().getFullYear();
const recentYears = Array.from({ length: 6 }, (_, i) => String(thisYear - i));
const decades = [];
for (let d = Math.floor(thisYear / 10) * 10; d >= 1970; d -= 10) decades.push(`${d}s`);

const YEARS = [...recentYears, ...decades].map((y) => ({ value: y, label: y })).concat({ value: "older", label: "Before 1970" });

const RATINGS = [9, 8, 7, 6, 5].map((r) => ({ value: String(r), label: `★ ${r} and up` }));

const FILM_LENGTHS = [
  { value: "short", label: "Under 90 min" },
  { value: "medium", label: "90 min to 2 hours" },
  { value: "long", label: "Over 2 hours" },
];
const EPISODE_LENGTHS = [
  { value: "short", label: "Under 30 min" },
  { value: "medium", label: "30 to 59 min" },
  { value: "long", label: "1 hour or more" },
];

const LANGUAGES = Object.entries({
  ar: "Arabic", bn: "Bengali", zh: "Chinese", da: "Danish", nl: "Dutch", en: "English", fr: "French", de: "German",
  hi: "Hindi", id: "Indonesian", it: "Italian", ja: "Japanese", ko: "Korean", ml: "Malayalam", no: "Norwegian",
  fa: "Persian", pl: "Polish", pt: "Portuguese", ru: "Russian", es: "Spanish", sv: "Swedish", ta: "Tamil",
  te: "Telugu", th: "Thai", tr: "Turkish", ur: "Urdu",
}).map(([value, label]) => ({ value, label }));

const filtersWith = (length) => [
  { key: "year", label: "Year", any: "Any", options: YEARS },
  { key: "minRating", label: "Rating", any: "Any", options: RATINGS },
  length,
  { key: "language", label: "Original language", any: "Any", options: LANGUAGES },
];

export const FILM_FILTERS = filtersWith({ key: "length", label: "Length", any: "Any", options: FILM_LENGTHS });
export const TV_FILTERS = filtersWith({ key: "length", label: "Episode length", any: "Any", options: EPISODE_LENGTHS });
