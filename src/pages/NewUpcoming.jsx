import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Helmet } from "react-helmet-async";
import * as api from "../api/api";
import { Button, Spinner } from "../components/ui";
import ReleaseCard from "../components/releases/ReleaseCard";
import useReminders from "../hooks/useReminders";
import { groupByRelease } from "../utils/releaseDates";

const TABS = [
  { value: "upcoming", label: "Coming soon" },
  { value: "new", label: "New releases" },
  { value: "reminders", label: "My reminders" },
];
const TYPES = [
  { value: "", label: "All" },
  { value: "film", label: "Movies" },
  { value: "series", label: "TV shows" },
];

const Notice = ({ title, text, children }) => (
  <div className="flex flex-col items-center gap-3 py-24 text-center">
    <p className="font-display text-2xl font-extrabold text-mm-ink">{title}</p>
    <p className="max-w-md text-mm-muted">{text}</p>
    {children && <div className="mt-2">{children}</div>}
  </div>
);

const CardGrid = ({ items, reminders }) => (
  <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
    {items.map((item) => (
      <li key={`${item.type}-${item.id}`}>
        <ReleaseCard item={item} reminders={reminders} />
      </li>
    ))}
  </ul>
);

// Films and series by release date: coming soon, just out, and the profile's reminders.
// The tab and the type are in the URL (?tab=new&type=film).
const NewUpcoming = () => {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.value === params.get("tab")) ? params.get("tab") : "upcoming";
  const type = TYPES.some((t) => t.value === params.get("type")) ? params.get("type") : "";
  const [lists, setLists] = useState({}); // { upcoming: [item], new: [item] } as they're opened
  const [failed, setFailed] = useState(null); // the tab that couldn't be loaded
  const reminders = useReminders();

  const loaded = Boolean(lists[tab]);
  useEffect(() => {
    if (tab === "reminders" || loaded) return;
    let cancelled = false;
    setFailed(null);
    api
      .getReleases(tab)
      .then(({ results }) => !cancelled && setLists((l) => ({ ...l, [tab]: results })))
      .catch(() => !cancelled && setFailed(tab));
    return () => {
      cancelled = true;
    };
  }, [tab, loaded]);

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    setParams(next);
  };

  const ofType = (items) => items.filter((item) => !type || item.type === type);
  const items = ofType(tab === "reminders" ? reminders.reminders : lists[tab] || []);

  let content;
  if (failed === tab) {
    content = (
      <Notice title="Couldn't load the releases" text="Please check your connection and try again.">
        <Button onClick={() => window.location.reload()}>Try again</Button>
      </Notice>
    );
  } else if (tab !== "reminders" && !loaded) {
    content = <Spinner fullPage label="Loading releases" />;
  } else if (!items.length) {
    content =
      tab === "reminders" ? (
        <Notice title="No reminders here" text="Press “Remind me” on something that's coming soon and it will show up here.">
          <Button onClick={() => setParam("tab", "")}>See what's coming</Button>
        </Notice>
      ) : (
        <Notice title="Nothing here right now" text="Try another type, or come back in a few days." />
      );
  } else if (tab === "reminders") {
    content = <CardGrid items={items} reminders={reminders} />;
  } else {
    content = groupByRelease(items).map((group) => (
      <section key={group.label} aria-label={group.label} className="flex flex-col gap-4">
        <h2 className="font-display text-xl font-extrabold text-mm-ink md:text-2xl">{group.label}</h2>
        <CardGrid items={group.items} reminders={reminders} />
      </section>
    ));
  }

  return (
    <div className="flex flex-col gap-8 px-4 pt-8 pb-20 sm:px-8 lg:px-14">
      <Helmet>
        <title>New & upcoming · Movie Matrix</title>
        <meta name="description" content="Movies and TV shows that just came out or are coming soon, by release date." />
      </Helmet>

      <div className="flex flex-col gap-5">
        <h1 className="font-display text-3xl font-extrabold text-mm-ink md:text-4xl">New & upcoming</h1>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
            {TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                aria-pressed={tab === t.value}
                onClick={() => setParam("tab", t.value === "upcoming" ? "" : t.value)}
                className={`h-10 cursor-pointer rounded-full px-4 text-sm font-semibold transition-colors ${
                  tab === t.value ? "bg-mm-ink text-mm-bg" : "bg-white/10 text-mm-ink hover:bg-white/15"
                }`}
              >
                {t.label}
                {t.value === "reminders" && reminders.reminders.length > 0 && ` (${reminders.reminders.length})`}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Type" className="flex gap-2">
            {TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                aria-pressed={type === t.value}
                onClick={() => setParam("type", t.value)}
                className={`h-9 cursor-pointer rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
                  type === t.value ? "border-mm-accent text-mm-accent" : "border-mm-field text-mm-ink/85 hover:border-mm-muted hover:text-mm-ink"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-12">{content}</div>
    </div>
  );
};

export default NewUpcoming;
