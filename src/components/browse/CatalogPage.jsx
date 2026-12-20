import { useContext, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { Helmet } from "react-helmet-async";
import { FiSliders } from "react-icons/fi";
import { Button, MediaRow, Pagination, Spinner } from "../ui";
import FeaturedHero from "./FeaturedHero";
import FilterPanel from "./FilterPanel";
import { AuthContext } from "../../context/AuthContext";
import useAccount from "../../hooks/useAccount";
import useProfiles from "../../hooks/useProfiles";

const SORTS = [
  { value: "popular", label: "Most popular" },
  { value: "rating", label: "Top rated" },
  { value: "newest", label: "Newest" },
];

const selectClass =
  "h-10 rounded-[4px] border border-white/40 bg-black/70 px-3 text-sm font-semibold text-mm-ink focus:border-mm-ink focus:outline-none";

const Notice = ({ title, text, children }) => (
  <div className="flex flex-col items-center gap-3 px-6 py-32 text-center">
    <p className="font-display text-2xl font-extrabold text-mm-ink">{title}</p>
    <p className="text-mm-muted">{text}</p>
    <div className="mt-2">{children}</div>
  </div>
);

const LoadError = ({ noun }) => (
  <Notice title={`Couldn't load ${noun}`} text="Please check your connection and try again.">
    <Button onClick={() => window.location.reload()}>Try again</Button>
  </Notice>
);

// Rows view (no genre or filter picked): featured hero + Netflix-style rows
const CatalogRows = ({ config, genreName }) => {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    Promise.allSettled(config.rows.map((r) => config.getList(r.list))).then((results) => {
      if (results.every((r) => r.status === "rejected")) return setError(true);
      setRows(config.rows.map((r, i) => ({ ...r, items: results[i].status === "fulfilled" ? results[i].value.results : [] })));
    });
  }, [config]);

  if (error) return <LoadError noun={config.noun} />;
  if (!rows) return <Spinner fullPage label={`Loading ${config.noun}`} />;

  const featured = rows[0].items.find((item) => item.backdropUrl);
  return (
    <>
      <FeaturedHero
        item={featured}
        eyebrow={config.heroEyebrow}
        to={featured ? config.linkTo(featured) : "#"}
        listType={config.listType}
        genreNames={(featured?.genreIds || []).map(genreName).filter(Boolean).slice(0, 3)}
      />
      <div className="relative z-10 -mt-12 flex flex-col gap-10 pb-16 md:-mt-20">
        {rows.map((row, i) => (
          <MediaRow
            key={row.list}
            id={`row-${row.list}`}
            title={row.title}
            items={i === 0 ? row.items.filter((item) => item.id !== featured?.id) : row.items}
            renderItem={config.renderCard}
          />
        ))}
        {config.extraRows}
      </div>
    </>
  );
};

// Grid view: one genre and / or the advanced filters, with sort and pages.
// `query` is the search part of the request, e.g. "genre=28&year=1990s&sort=rating&page=2".
const CatalogGrid = ({ config, query, onPage, onClear }) => {
  const [result, setResult] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setResult(null);
    setError(false);
    config
      .discover(Object.fromEntries(new URLSearchParams(query)))
      .then((data) => !cancelled && setResult(data))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [config, query]);

  if (error) return <LoadError noun={config.noun} />;
  if (!result) return <Spinner fullPage label={`Loading ${config.noun}`} />;
  if (!result.results.length) {
    return (
      <Notice title={`No ${config.noun} match`} text={onClear ? "Try a different mix, or clear the filters." : "Try another genre."}>
        {onClear && <Button onClick={onClear}>Clear filters</Button>}
      </Notice>
    );
  }

  return (
    <div className="flex flex-col gap-10 px-4 pt-4 pb-16 sm:px-8 lg:px-14">
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {result.results.map((item) => (
          <li key={item.id}>{config.renderCard(item)}</li>
        ))}
      </ul>
      <Pagination page={result.page} totalPages={result.totalPages} onChange={onPage} />
    </div>
  );
};

/**
 * Shared layout for the TV Shows and Movies pages: a title bar with a genre
 * picker and filters; with none picked, a featured hero and rows; else a sortable grid.
 * Pass a config object that stays the same between renders (define it outside the component):
 *
 *   title, noun          "TV Shows", "TV shows"
 *   rows                 [{ list, title }] — the first one feeds the hero
 *   getList(list)        -> { results }
 *   getGenres()          -> [{ id, name }]
 *   filters              the advanced filters (Pro and Premium), see config/filters.js
 *   discover(params)     -> { results, page, totalPages }   params: { genre, sort, page, year, minRating, length, language }
 *   renderCard(item)     the card for one item
 *   linkTo(item)         its page, for the hero's "More info"
 *   heroEyebrow, listType, description
 *   extraRows            optional elements shown after the rows (e.g. members' movies)
 */
const CatalogPage = ({ config }) => {
  const [params, setParams] = useSearchParams();
  const genre = params.get("genre") || "";
  const sort = params.get("sort") || "popular";
  const page = Math.max(parseInt(params.get("page"), 10) || 1, 1);
  const [genres, setGenres] = useState([]);

  // Advanced filters in the URL; values that aren't on offer are ignored
  const filters = Object.fromEntries(
    config.filters.map((f) => [f.key, params.get(f.key)]).filter(([key, value]) => config.filters.find((f) => f.key === key).options.some((o) => o.value === value))
  );
  const filterCount = Object.keys(filters).length;
  const [filtersOpen, setFiltersOpen] = useState(filterCount > 0);
  const { user } = useContext(AuthContext);
  const { account, loading: accountLoading } = useAccount();
  const { isKids } = useProfiles();
  // If the account couldn't be loaded, leave the decision to the server
  const locked = !user || (account ? !account.limits?.filters : false);

  useEffect(() => {
    config.getGenres().then(setGenres).catch(() => {});
  }, [config]);

  const genreName = useMemo(() => {
    const byId = Object.fromEntries(genres.map((g) => [g.id, g.name]));
    return (id) => byId[id];
  }, [genres]);

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next);
  };
  const goToPage = (p) => {
    setParam("page", p > 1 ? String(p) : "");
    window.scrollTo({ top: 0 });
  };

  const clearFilters = () => {
    const next = new URLSearchParams(params);
    [...config.filters.map((f) => f.key), "page"].forEach((key) => next.delete(key));
    setParams(next);
  };

  const showGrid = Boolean(genre || filterCount);
  const query = new URLSearchParams({ ...(genre && { genre }), ...filters, sort, page }).toString();
  const currentGenre = genre ? genreName(Number(genre)) : null;
  const id = config.noun.replace(/\W+/g, "-");

  return (
    <div className="relative">
      <Helmet>
        <title>{`${currentGenre ? `${currentGenre} ${config.noun}` : config.title} · Movie Matrix`}</title>
        <meta name="description" content={config.description} />
      </Helmet>

      {/* Page title bar with the genre picker and filters, under the navbar like on streaming sites */}
      <div className={`z-20 flex flex-wrap items-center gap-x-6 gap-y-3 px-4 sm:px-8 lg:px-14 ${showGrid || filtersOpen ? "pt-24 pb-6" : "absolute inset-x-0 top-16 pt-4 lg:top-[68px]"}`}>
        <h1 className="font-display text-3xl font-extrabold text-mm-ink md:text-4xl">
          {currentGenre ? (
            <>
              <span className="text-mm-muted">{config.title} ›</span> {currentGenre}
            </>
          ) : (
            config.title
          )}
        </h1>
        <label htmlFor={`${id}-genre`} className="sr-only">
          Genre
        </label>
        <select id={`${id}-genre`} value={genre} onChange={(e) => setParam("genre", e.target.value)} className={selectClass}>
          <option value="">Genres</option>
          {genres.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        {showGrid && (
          <>
            <label htmlFor={`${id}-sort`} className="sr-only">
              Sort by
            </label>
            <select
              id={`${id}-sort`}
              value={sort}
              onChange={(e) => setParam("sort", e.target.value === "popular" ? "" : e.target.value)}
              className={selectClass}
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </>
        )}
        {/* A Kids profile isn't asked to upgrade */}
        {!accountLoading && !(isKids && locked) && (
          <button
            type="button"
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
            aria-controls={`${id}-filters`}
            className={`${selectClass} flex cursor-pointer items-center gap-2 hover:border-mm-ink`}
          >
            <FiSliders aria-hidden="true" /> Filters{filterCount > 0 && ` (${filterCount})`}
          </button>
        )}
        {filtersOpen && !accountLoading && !(isKids && locked) && (
          <FilterPanel id={`${id}-filters`} filters={config.filters} values={filters} locked={locked} onChange={setParam} onClear={clearFilters} />
        )}
      </div>

      {filterCount > 0 && accountLoading ? (
        <Spinner fullPage label={`Loading ${config.noun}`} />
      ) : filterCount > 0 && locked ? (
        <Notice title="This view uses filters" text={isKids ? "They aren't available here." : "Filtering by year, rating, length and language comes with Pro and Premium."}>
          <Button variant="secondary" onClick={clearFilters}>
            Show without filters
          </Button>
        </Notice>
      ) : showGrid ? (
        <CatalogGrid config={config} query={query} onPage={goToPage} onClear={filterCount > 0 ? clearFilters : null} />
      ) : (
        <CatalogRows config={config} genreName={genreName} />
      )}
    </div>
  );
};

export default CatalogPage;
