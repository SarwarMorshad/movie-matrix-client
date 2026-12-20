import { useEffect, useState } from "react";
import { FiExternalLink } from "react-icons/fi";
import * as api from "../../api/api";
import useProfiles from "../../hooks/useProfiles";

const GROUPS = [
  { key: "stream", label: "Stream" },
  { key: "free", label: "Free" },
  { key: "ads", label: "Free with ads" },
  { key: "rent", label: "Rent" },
  { key: "buy", label: "Buy" },
];

// The country picked last is remembered on this device
const STORAGE_KEY = "mm.watchCountry";
const readCountry = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) || undefined;
  } catch {
    return undefined; // storage blocked: the server uses the visitor's own country
  }
};
const saveCountry = (code) => {
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // only this page remembers it
  }
};

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const countryName = (code) => {
  try {
    return regionNames.of(code);
  } catch {
    return code;
  }
};

/**
 * Streaming services, rentals and shops that have a film or series, in the visitor's
 * country or one they pick. Hidden if it can't be loaded, or has no service anywhere.
 *
 * <WhereToWatch type="film" id={film.id} />   type: film | series (TMDB ids)
 */
const WhereToWatch = ({ type, id }) => {
  const { isKids } = useProfiles();
  const [country, setCountry] = useState(readCountry); // undefined = let the server work it out
  const [data, setData] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getWatchOptions(type, id, country)
      .then((result) => !cancelled && setData(result))
      .catch(() => !cancelled && setData(null));
    return () => {
      cancelled = true;
    };
  }, [type, id, country]);

  if (!data?.countries.length) return null;

  const groups = GROUPS.filter(({ key }) => data[key].length > 0);
  // The current country stays in the menu even when nothing is available there
  const options = [...new Set([...data.countries, data.country])]
    .map((code) => ({ code, name: countryName(code) }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const changeCountry = (e) => {
    saveCountry(e.target.value);
    setCountry(e.target.value);
  };

  return (
    <section aria-labelledby="where-to-watch" className="rounded-lg border border-mm-border bg-mm-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="where-to-watch" className="font-display text-[22px] font-extrabold text-mm-ink">
          Where to watch
        </h2>
        <label className="max-w-full">
          <span className="sr-only">Country</span>
          <select
            value={data.country}
            onChange={changeCountry}
            className="h-10 max-w-full rounded-card border border-mm-field bg-mm-bg px-3 text-sm text-mm-ink focus:border-mm-accent focus:outline-none"
          >
            {options.map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div aria-live="polite" className="mt-5">
        {groups.length > 0 ? (
          <dl className="flex flex-col gap-5">
            {groups.map(({ key, label }) => (
              <div key={key} className="flex flex-col gap-2 sm:flex-row sm:gap-4">
                <dt className="shrink-0 text-sm font-semibold text-mm-muted sm:w-28 sm:pt-2.5">{label}</dt>
                <dd className="m-0 min-w-0">
                  <ul className="flex flex-wrap gap-2">
                    {data[key].map((service) => (
                      <li key={service.id} className="flex items-center gap-2.5 rounded-card bg-mm-raised py-1.5 pr-3 pl-1.5 text-sm text-mm-ink">
                        {service.logoUrl && <img src={service.logoUrl} alt="" loading="lazy" className="size-8 rounded-[6px]" />}
                        {service.name}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-mm-muted">We have no listings for {countryName(data.country)}. Pick another country to see where it's available.</p>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-mm-faint">
        <p>Availability data by JustWatch.</p>
        {/* No way out of the app from a Kids profile */}
        {data.link && !isKids && (
          <a href={data.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-mm-ink hover:underline">
            Watch options on TMDB <FiExternalLink aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )}
      </div>
    </section>
  );
};

export default WhereToWatch;
