import { useContext, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { FiCheck } from "react-icons/fi";
import * as api from "../../api/api";
import { AuthContext } from "../../context/AuthContext";
import useWatchedEpisodes from "../../hooks/useWatchedEpisodes";
import { Button, Spinner } from "../ui";
import { formatRuntime } from "../../utils/format";

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : null;

const hasAired = (ep) => Boolean(ep.airDate) && ep.airDate <= new Date().toISOString().slice(0, 10);

// "4 of 10 watched" with a bar, and a button for the whole season
const SeasonProgress = ({ done, total, onToggle }) => {
  const finished = done === total;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-48 flex-1 items-center gap-3">
        <span aria-hidden="true" className="h-1.5 max-w-64 flex-1 overflow-hidden rounded-full bg-mm-raised">
          <span className="block h-full rounded-full bg-mm-accent transition-[width] duration-300" style={{ width: `${(done / total) * 100}%` }} />
        </span>
        <p aria-live="polite" className="text-sm font-semibold text-mm-muted">
          {done} of {total} watched
        </p>
      </div>
      <Button size="sm" variant="outline" onClick={() => onToggle(!finished)}>
        {finished ? "Clear season" : "Mark season watched"}
      </Button>
    </div>
  );
};

/**
 * "Episodes" section: a season picker and the selected season's episode list, where the
 * profile in use can tick off what it has watched. Logged-out users are sent to log in.
 * The parent owns the chosen season so it can live in the URL.
 */
const SeasonEpisodes = ({ seriesId, seasons, season, onSeasonChange }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const { watched, setEpisode, setSeason } = useWatchedEpisodes(seriesId);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError(false);
    api
      .getSeason(seriesId, season)
      .then((s) => !cancelled && setData(s))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [seriesId, season]);

  if (!seasons.length) return null;
  const current = seasons.find((s) => s.number === season);
  const seen = new Set(watched[season]);
  const aired = (data?.episodes || []).filter(hasAired).map((ep) => ep.number);
  const orLogIn = (change) => (user ? change() : navigate("/login", { state: { from: location } }));

  return (
    <section aria-labelledby="episodes-title" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="episodes-title" className="font-display text-2xl font-extrabold text-mm-ink">
          Episodes
        </h2>
        {seasons.length > 1 ? (
          <>
            <label htmlFor="season-picker" className="sr-only">
              Season
            </label>
            <select
              id="season-picker"
              value={season}
              onChange={(e) => onSeasonChange(Number(e.target.value))}
              className="h-11 rounded-[4px] border border-mm-field bg-mm-surface px-3 text-base font-semibold text-mm-ink focus:border-mm-ink focus:outline-none"
            >
              {seasons.map((s) => (
                <option key={s.number} value={s.number}>
                  {s.name} ({s.episodeCount} episodes)
                </option>
              ))}
            </select>
          </>
        ) : (
          <p className="text-base font-semibold text-mm-muted">{current?.name}</p>
        )}
      </div>

      {current?.overview && <p className="max-w-3xl text-sm leading-relaxed text-mm-muted">{current.overview}</p>}

      {error ? (
        <p className="rounded-lg border border-mm-border bg-mm-surface p-6 text-mm-muted">Couldn't load this season's episodes.</p>
      ) : !data ? (
        <div className="py-12">
          <Spinner label="Loading episodes" />
        </div>
      ) : (
        <>
          {user && aired.length > 0 && (
            <SeasonProgress
              done={aired.filter((n) => seen.has(n)).length}
              total={aired.length}
              onToggle={(on) => setSeason(season, aired, on)}
            />
          )}
          <ol className="flex flex-col">
            {data.episodes.map((ep) => (
              <li key={ep.number} className="flex flex-col gap-4 border-b border-mm-border py-5 sm:flex-row sm:items-center sm:gap-6">
                <span aria-hidden="true" className="hidden w-8 shrink-0 text-center font-display text-2xl text-mm-muted sm:block">
                  {ep.number}
                </span>
                <div className="aspect-video w-full shrink-0 overflow-hidden rounded-md bg-mm-raised sm:w-44">
                  {ep.stillUrl && <img src={ep.stillUrl} alt="" loading="lazy" className="size-full object-cover" />}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h3 className="font-semibold text-mm-ink">
                      <span className="sm:hidden">{ep.number}. </span>
                      {ep.name}
                    </h3>
                    <p className="text-sm text-mm-muted">
                      {[formatRuntime(ep.runtime), formatDate(ep.airDate)].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  {ep.overview && <p className="line-clamp-3 text-sm leading-relaxed text-mm-muted">{ep.overview}</p>}
                </div>
                {hasAired(ep) && (
                  <button
                    type="button"
                    onClick={() => orLogIn(() => setEpisode(season, ep.number, !seen.has(ep.number)))}
                    aria-pressed={seen.has(ep.number)}
                    aria-label={`Watched episode ${ep.number}, ${ep.name}`}
                    title={seen.has(ep.number) ? "Watched" : "Mark as watched"}
                    className={`flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mm-accent sm:w-11 sm:px-0 ${
                      seen.has(ep.number)
                        ? "border-mm-accent bg-mm-accent text-mm-on-accent"
                        : "border-mm-field text-mm-muted hover:border-mm-muted hover:text-mm-ink"
                    }`}
                  >
                    <FiCheck aria-hidden="true" className="text-lg" />
                    <span className="sm:hidden">{seen.has(ep.number) ? "Watched" : "Mark as watched"}</span>
                  </button>
                )}
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
};

export default SeasonEpisodes;
