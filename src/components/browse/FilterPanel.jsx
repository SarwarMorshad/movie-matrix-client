import { FiLock } from "react-icons/fi";
import { Button } from "../ui";

/**
 * The advanced filters under the title bar of the Movies and TV Shows pages.
 * `locked` (Free plan or signed out) shows them greyed out with a link to the plans.
 *
 * <FilterPanel id="movies-filters" filters={FILM_FILTERS} values={{ year: "1990s" }} locked={false} onChange={(key, value) => …} onClear={…} />
 */
const FilterPanel = ({ id, filters, values, locked, onChange, onClear }) => (
  <div id={id} role="group" aria-label="Filters" className="flex w-full flex-col gap-4 rounded-lg border border-mm-border bg-mm-surface p-4 sm:p-5">
    {locked && (
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="flex items-center gap-2.5 text-sm text-mm-ink/85">
          <FiLock aria-hidden="true" className="shrink-0 text-mm-accent" />
          These filters come with the Pro and Premium plans.
        </p>
        <Button size="sm" to="/plans">
          See plans
        </Button>
      </div>
    )}
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {filters.map((f) => (
        <div key={f.key} className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor={`${id}-${f.key}`} className="text-xs font-semibold text-mm-muted">
            {f.label}
          </label>
          <select
            id={`${id}-${f.key}`}
            value={values[f.key] || ""}
            disabled={locked}
            onChange={(e) => onChange(f.key, e.target.value)}
            className={`h-11 w-full rounded-card border bg-mm-bg px-3 text-[15px] text-mm-ink focus:border-mm-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
              values[f.key] ? "border-mm-accent" : "border-mm-field"
            }`}
          >
            <option value="">{f.any}</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      ))}
    </div>
    {!locked && Object.keys(values).length > 0 && (
      <button type="button" onClick={onClear} className="self-start text-sm font-semibold text-mm-accent hover:underline">
        Clear filters
      </button>
    )}
  </div>
);

export default FilterPanel;
