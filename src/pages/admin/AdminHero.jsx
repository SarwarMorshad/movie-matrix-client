import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import toast from "react-hot-toast";
import { FiArrowDown, FiArrowUp, FiPlus, FiX } from "react-icons/fi";
import * as api from "../../api/api";
import AdminLayout from "../../components/admin/AdminLayout";
import { SearchBox, Thumb } from "../../components/admin/AdminUi";
import { formatDate } from "../../components/admin/adminStyles";
import { Button, ConfirmDialog, Spinner } from "../../components/ui";
import useDebounced from "../../hooks/useDebounced";

const MAX = 6;
const keyOf = (t) => `${t.type}-${t.id}`;
const kindOf = (t) => (t.type === "series" ? "Series" : "Film");

/**
 * Admin → Home hero: choose up to 6 films or series, in order, for the big slider
 * at the top of the members' home page. With none chosen it shows this week's
 * trending titles; Kids profiles always get the automatic, kid-safe hero.
 */
const AdminHero = () => {
  const [saved, setSaved] = useState(null); // { items, updatedAt, updatedBy } from the server
  const [picks, setPicks] = useState([]);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const [query, setQuery] = useState("");
  const q = useDebounced(query.trim(), 300);
  const [results, setResults] = useState({ q: "", items: [] });

  const apply = (data) => {
    setSaved(data);
    setPicks(data.items);
  };

  useEffect(() => {
    api.adminGetHero().then(apply, () => setError(true));
  }, []);

  // Films and series from TMDB that match what's typed
  useEffect(() => {
    if (q.length < 2) return;
    const controller = new AbortController();
    api
      .search(q, { type: "all" }, { signal: controller.signal })
      .then((r) => setResults({ q, items: (r.results || []).slice(0, 10) }))
      .catch(() => {});
    return () => controller.abort();
  }, [q]);
  const shown = q.length >= 2 && results.q === q ? results.items : [];
  const searching = q.length >= 2 && results.q !== q;

  const chosen = new Set(picks.map(keyOf));
  const changed = saved && picks.map(keyOf).join() !== saved.items.map(keyOf).join();

  const add = (t) => setPicks((list) => [...list, { ...t, featured: true }]);
  const removeAt = (i) => setPicks((list) => list.filter((_, j) => j !== i));
  const move = (i, by) =>
    setPicks((list) => {
      const next = [...list];
      [next[i], next[i + by]] = [next[i + by], next[i]];
      return next;
    });

  const save = async (items) => {
    setSaving(true);
    try {
      apply(await api.adminSaveHero(items.map(({ type, id }) => ({ type, id }))));
      toast.success(items.length ? "Home hero updated" : "The hero shows trending titles again");
      setConfirmReset(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't save the hero");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Home hero"
      description="Pick up to 6 films or series for the big slider on the home page. With none picked, it shows this week's trending titles."
      actions={
        saved && (
          <div className="flex flex-wrap gap-2">
            {saved.items.length > 0 && (
              <Button variant="ghost" onClick={() => setConfirmReset(true)} disabled={saving}>
                Use trending instead
              </Button>
            )}
            <Button onClick={() => save(picks)} disabled={!changed || saving}>
              {saving ? "Saving…" : "Save hero"}
            </Button>
          </div>
        )
      }
    >
      <Helmet>
        <title>Home hero · Admin · Movie Matrix</title>
      </Helmet>

      {error && <p className="rounded-card border border-mm-border bg-mm-surface px-5 py-8 text-center text-mm-muted">Couldn't load the hero. Please try again.</p>}
      {!saved && !error && (
        <div className="py-16 text-center">
          <Spinner label="Loading the hero" />
        </div>
      )}

      {saved && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
          <section aria-labelledby="picks-title" className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="picks-title" className="font-display text-lg font-bold text-mm-ink">
                In the hero <span className="text-mm-muted">({picks.length}/{MAX})</span>
              </h2>
              <p className="text-xs text-mm-muted">
                {saved.items.length
                  ? `Last saved ${formatDate(saved.updatedAt)}${saved.updatedBy ? ` by ${saved.updatedBy}` : ""}`
                  : "Now showing: trending this week"}
              </p>
            </div>

            {picks.length === 0 && (
              <p className="rounded-card border border-dashed border-mm-border px-5 py-10 text-center text-mm-muted">
                No titles picked, so the home page shows this week's trending films and series. Search on the right to add some.
              </p>
            )}

            <ol className="flex flex-col gap-3">
              {picks.map((t, i) => (
                <li key={keyOf(t)} className="flex items-center gap-4 rounded-card border border-mm-border bg-mm-surface p-3">
                  <span className="w-5 text-center font-display text-lg font-bold text-mm-muted">{i + 1}</span>
                  <Thumb src={t.backdropUrl} className="aspect-video w-36" />
                  <div className="min-w-0 grow">
                    <p className="truncate font-semibold text-mm-ink">{t.title}</p>
                    <p className="text-xs text-mm-muted">{[kindOf(t), t.year].filter(Boolean).join(" · ")}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${t.title} up`} className="rounded-[6px] p-2 text-mm-muted hover:bg-white/10 hover:text-mm-ink disabled:opacity-30">
                      <FiArrowUp aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(i, 1)}
                      disabled={i === picks.length - 1}
                      aria-label={`Move ${t.title} down`}
                      className="rounded-[6px] p-2 text-mm-muted hover:bg-white/10 hover:text-mm-ink disabled:opacity-30"
                    >
                      <FiArrowDown aria-hidden="true" />
                    </button>
                    <button type="button" onClick={() => removeAt(i)} aria-label={`Remove ${t.title}`} className="rounded-[6px] p-2 text-mm-danger-ink hover:bg-mm-danger/15">
                      <FiX aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
            {changed && <p className="text-sm text-mm-accent">You have unsaved changes.</p>}
          </section>

          <section aria-labelledby="add-title" className="flex flex-col gap-3">
            <h2 id="add-title" className="font-display text-lg font-bold text-mm-ink">
              Add a title
            </h2>
            <SearchBox value={query} onChange={setQuery} label="Search films and series" placeholder="Search films and series" />
            {searching && <Spinner label="Searching" />}
            {q.length >= 2 && !searching && shown.length === 0 && <p className="text-sm text-mm-muted">Nothing found for "{q}".</p>}
            <ul className="flex flex-col gap-2">
              {shown.map((t) => {
                const already = chosen.has(keyOf(t));
                const reason = already ? "Added" : !t.backdropUrl ? "No wide picture" : picks.length >= MAX ? `Max ${MAX}` : null;
                return (
                  <li key={keyOf(t)} className="flex items-center gap-3 rounded-[6px] bg-mm-surface p-2">
                    <Thumb src={t.posterUrl} className="h-14 w-10" />
                    <div className="min-w-0 grow">
                      <p className="truncate text-sm font-semibold text-mm-ink">{t.title}</p>
                      <p className="text-xs text-mm-muted">{[kindOf(t), t.year].filter(Boolean).join(" · ")}</p>
                    </div>
                    {reason ? (
                      <span className="shrink-0 px-2 text-xs text-mm-faint">{reason}</span>
                    ) : (
                      <button type="button" onClick={() => add(t)} aria-label={`Add ${t.title}`} className="flex shrink-0 items-center gap-1 rounded-[6px] px-2.5 py-1.5 text-xs font-semibold text-mm-ink hover:bg-white/10">
                        <FiPlus aria-hidden="true" /> Add
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className="text-xs text-mm-muted">Kids profiles always see the automatic, kid-safe hero.</p>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={confirmReset}
        title="Go back to trending titles?"
        message="Your picks are cleared and the home page hero shows this week's trending films and series again."
        confirmLabel="Use trending"
        busy={saving}
        onConfirm={() => save([])}
        onCancel={() => setConfirmReset(false)}
      />
    </AdminLayout>
  );
};

export default AdminHero;
