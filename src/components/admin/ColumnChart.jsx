import { useState } from "react";

// Round top for the axis: 1, 2, 5, 10, 20, 50, … (whole numbers, since these are counts)
const niceMax = (n) => {
  const p = 10 ** Math.floor(Math.log10(Math.max(n, 1)));
  return [1, 2, 5, 10].map((m) => m * p).find((v) => v >= n);
};

/**
 * Column chart for one series of counts over time. Each column has a tooltip on
 * hover, tap and keyboard focus; the page should also offer the numbers as a table.
 *
 * <ColumnChart label="New accounts" data={[{ key, label: "Dec 14", title: "Dec 14, 2026", value: 3 }]} noun={(n) => "account"} />
 */
const ColumnChart = ({ label, data, noun }) => {
  const [active, setActive] = useState(null); // index of the column being read
  const max = niceMax(Math.max(...data.map((d) => d.value)));
  const ticks = max === 1 ? [1, 0] : max % 2 ? [max, 0] : [max, max / 2, 0];
  const every = Math.ceil(data.length / 6); // at most about 6 dates under the chart, half that on phones
  const tip = data[active];
  const side = active < data.length * 0.15 ? "" : active > data.length * 0.85 ? "-translate-x-full" : "-translate-x-1/2";

  return (
    <div className="flex gap-3">
      <div aria-hidden="true" className="relative h-52 w-8 shrink-0 text-right text-xs text-mm-muted tabular-nums">
        {ticks.map((t) => (
          <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(t / max) * 100}%` }}>
            {t.toLocaleString("en-US")}
          </span>
        ))}
      </div>

      <div className="min-w-0 grow">
        <div role="group" aria-label={label} className="relative h-52" onMouseLeave={() => setActive(null)}>
          {ticks.map((t) => (
            <span key={t} aria-hidden="true" className="absolute inset-x-0 h-px bg-mm-border" style={{ bottom: `${(t / max) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex">
            {data.map((d, i) => (
              <button
                key={d.key}
                type="button"
                aria-label={`${d.title}: ${d.value} ${noun(d.value)}`}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                onClick={() => setActive(i)}
                className="flex h-full min-w-0 flex-1 cursor-default items-end justify-center px-px focus-visible:outline-2 focus-visible:outline-mm-ink"
              >
                <span
                  className={`block w-full max-w-6 rounded-t-[4px] transition-colors ${active === i ? "bg-mm-accent-hover" : "bg-mm-accent"}`}
                  style={{ height: `${(d.value / max) * 100}%` }}
                />
              </button>
            ))}
          </div>
          {tip && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -top-2 z-10 rounded-[6px] border border-mm-field bg-mm-raised px-3 py-2 whitespace-nowrap shadow-lg ${side}`}
              style={{ left: `${((active + 0.5) / data.length) * 100}%` }}
            >
              <p className="text-sm font-bold text-mm-ink">
                {tip.value} {noun(tip.value)}
              </p>
              <p className="text-xs text-mm-muted">{tip.title}</p>
            </div>
          )}
        </div>
        <div aria-hidden="true" className="mt-2 flex text-xs text-mm-muted">
          {data.map((d, i) => (
            <span key={d.key} className="flex min-w-0 flex-1 justify-center">
              {(data.length - 1 - i) % every === 0 && (
                <span className={`whitespace-nowrap ${(data.length - 1 - i) % (every * 2) ? "hidden sm:inline" : ""}`}>{d.label}</span>
              )}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ColumnChart;
