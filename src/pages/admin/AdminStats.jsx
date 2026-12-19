import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Helmet } from "react-helmet-async";
import * as api from "../../api/api";
import AdminLayout from "../../components/admin/AdminLayout";
import ColumnChart from "../../components/admin/ColumnChart";
import { Stat, Thumb } from "../../components/admin/AdminUi";
import { selectClass } from "../../components/admin/adminStyles";
import { Spinner } from "../../components/ui";
import { planFor } from "../../config/plans";

const RANGES = [
  ["30", "Last 30 days"],
  ["90", "Last 13 weeks"],
  ["365", "Last 12 months"],
  ["all", "All time"],
];
const PER = { day: "Per day", week: "Per week", month: "Per month" };
const KINDS = { film: "Film", series: "Series", movie: "Members' movie" };
const PAGES = { film: (id) => `/film/${id}`, series: (id) => `/tv/${id}`, movie: (id) => `/movies/${id}` };

const money = (cents) => (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const accounts = (n) => (n === 1 ? "account" : "accounts");
const profiles = (n) => (n === 1 ? "profile" : "profiles");

// The server's slots are UTC days, weeks (from that day) or months
const slotText = (start, unit) => {
  const text = (options) => new Date(start).toLocaleDateString("en-US", { timeZone: "UTC", ...options });
  if (unit === "month") return { label: `${text({ month: "short" })} ’${text({ year: "2-digit" })}`, title: text({ month: "long", year: "numeric" }) };
  const full = text({ month: "short", day: "numeric", year: "numeric" });
  return { label: text({ month: "short", day: "numeric" }), title: unit === "week" ? `Week from ${full}` : full };
};

const Panel = ({ title, note, children }) => (
  <section className="flex min-w-0 flex-col gap-5 rounded-card border border-mm-border bg-mm-surface p-5">
    <div>
      <h2 className="font-display text-lg font-bold text-mm-ink">{title}</h2>
      {note && <p className="text-sm text-mm-muted">{note}</p>}
    </div>
    {children}
  </section>
);

// A thin horizontal bar; the number is written beside it
const Bar = ({ value, max }) => (
  <span aria-hidden="true" className="block h-2 w-full">
    <span className="block h-full rounded-r-[4px] bg-mm-accent" style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
  </span>
);

// Ranked titles with a bar each
const TopTitles = ({ items, empty }) => {
  if (!items.length) return <p className="py-6 text-center text-sm text-mm-muted">{empty}</p>;
  return (
    <ol className="flex flex-col gap-4">
      {items.map((t) => (
        <li key={`${t.type}-${t.id}`} className="flex items-center gap-3">
          <Thumb src={t.posterUrl} className="h-14 w-10" />
          <div className="min-w-0 grow">
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <p className="min-w-0 truncate text-sm">
                <Link to={PAGES[t.type](t.id)} className="font-semibold text-mm-ink hover:underline">
                  {t.title}
                </Link>{" "}
                <span className="text-xs text-mm-muted">{[KINDS[t.type], t.year].filter(Boolean).join(" · ")}</span>
              </p>
              <span className="shrink-0 text-xs text-mm-muted">
                <span className="text-sm font-semibold text-mm-ink">{t.count}</span> {profiles(t.count)}
              </span>
            </div>
            <Bar value={t.count} max={items[0].count} />
          </div>
        </li>
      ))}
    </ol>
  );
};

/**
 * Admin → Stats: accounts, plans and income as they are now, then sign-ups and
 * the most saved / viewed titles for a chosen period (kept in the URL as ?days=).
 */
const AdminStats = () => {
  const [params, setParams] = useSearchParams();
  const days = RANGES.some(([value]) => value === params.get("days")) ? params.get("days") : "30";
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(null); // the period that couldn't be loaded

  useEffect(() => {
    let alive = true;
    api.adminGetStats(days).then(
      (result) => {
        if (!alive) return;
        setData(result);
        setFailed(null);
      },
      () => alive && setFailed(days)
    );
    return () => {
      alive = false;
    };
  }, [days]);

  const error = failed === days;
  const now = data?.now;
  const slots = (data?.signups || []).map((s) => ({ key: s.start, value: s.count, ...slotText(s.start, data.unit) }));
  const joined = slots.reduce((sum, s) => sum + s.value, 0);
  const updating = data && data.days !== days && !error; // keep the old charts, dimmed, until the new ones arrive

  return (
    <AdminLayout title="Stats" description="How Movie Matrix is doing: accounts, plans and what people watch.">
      <Helmet>
        <title>Stats · Admin · Movie Matrix</title>
      </Helmet>

      {error && <p role="alert" className="rounded-card border border-mm-border bg-mm-surface px-5 py-8 text-center text-mm-muted">Couldn't load the stats. Please try again.</p>}
      {!data && !error && (
        <div className="py-16 text-center">
          <Spinner label="Loading stats" />
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <Stat label="Accounts" value={now.accounts} />
            <Stat label="On a paid plan" value={now.paid} />
            <Stat label="Monthly income" value={money(now.monthlyCents)} />
            <Stat label="Members' movies" value={now.movies} />
            <Stat label="Reviews" value={now.reviews} />
          </div>

          <Panel title="Plans" note="Accounts on each plan now. Income counts active subscriptions, with yearly ones spread over 12 months.">
            <dl className="flex flex-col gap-3">
              {now.plans.map(({ plan, count }) => (
                <div key={plan} className="grid grid-cols-[5rem_minmax(0,1fr)_7rem] items-center gap-3 text-sm">
                  <dt className="text-mm-ink">{planFor(plan).name}</dt>
                  <dd className="col-start-3 row-start-1 text-right text-mm-muted">
                    <span className="font-semibold text-mm-ink">{count}</span> {accounts(count)}
                  </dd>
                  <dd aria-hidden="true" className="col-start-2 row-start-1">
                    <Bar value={count} max={Math.max(...now.plans.map((p) => p.count))} />
                  </dd>
                </div>
              ))}
            </dl>
          </Panel>

          <label className="flex items-center gap-3 text-sm text-mm-muted">
            Period
            <select value={days} onChange={(e) => setParams(e.target.value === "30" ? {} : { days: e.target.value })} className={selectClass}>
              {RANGES.map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          </label>

          {!error && (
            <div aria-busy={Boolean(updating)} className={`flex flex-col gap-6 transition-opacity ${updating ? "opacity-50" : ""}`}>
              <Panel title="New accounts" note={`${PER[data.unit]} · ${joined} in total`}>
                <ColumnChart key={data.days} label={`New accounts, ${PER[data.unit].toLowerCase()}`} data={slots} noun={accounts} />
                <details className="text-sm">
                  <summary className="cursor-pointer text-mm-muted hover:text-mm-ink">Show as a table</summary>
                  <div className="mt-3 max-h-64 overflow-y-auto">
                    <table className="w-full max-w-sm text-left">
                      <thead>
                        <tr className="text-xs text-mm-muted">
                          <th scope="col" className="py-1.5 font-semibold">Period</th>
                          <th scope="col" className="py-1.5 text-right font-semibold">New accounts</th>
                        </tr>
                      </thead>
                      <tbody>
                        {slots.map((s) => (
                          <tr key={s.key} className="border-t border-mm-border">
                            <td className="py-1.5 text-mm-muted">{s.title}</td>
                            <td className="py-1.5 text-right text-mm-ink tabular-nums">{s.value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              </Panel>

              <div className="grid gap-6 xl:grid-cols-2">
                <Panel title="Most saved" note="Profiles that added the title to My List">
                  <TopTitles items={data.saved} empty="Nothing was saved in this period." />
                </Panel>
                <Panel title="Most viewed" note="Profiles that last opened the title in this period">
                  <TopTitles items={data.viewed} empty="Nothing was viewed in this period." />
                </Panel>
              </div>
            </div>
          )}
        </>
      )}
    </AdminLayout>
  );
};

export default AdminStats;
