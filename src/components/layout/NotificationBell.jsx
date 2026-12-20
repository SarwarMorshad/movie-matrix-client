import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { FiBell } from "react-icons/fi";
import * as api from "../../api/api";
import useDismiss from "../../hooks/useDismiss";
import { releaseDay } from "../../utils/releaseDates";

const REFRESH_AFTER = 30 * 60 * 1000; // coming back to the tab after this long checks again

// What a notification says under its title, and where it leads
const textOf = (n) => {
  if (n.kind === "released") return n.type === "series" ? "The first episode is out" : "Out now";
  const latest = `S${n.season} E${n.episode}${n.episodeName ? ` · ${n.episodeName}` : ""}`;
  return n.count > 1 ? `${n.count} new episodes, up to ${latest}` : `New episode: ${latest}`;
};
const linkOf = (n) => {
  if (n.type === "film") return `/film/${n.titleId}`;
  return n.season ? `/tv/${n.titleId}?season=${n.season}` : `/tv/${n.titleId}`;
};

/**
 * Bell with the profile's notifications: new episodes of series in My List and reminders that
 * are out. Opening it marks them as seen; the new ones keep their dot until it's closed.
 * Render it with key={profile id}, so switching profile starts afresh.
 */
const NotificationBell = () => {
  const [items, setItems] = useState(null); // null until loaded
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const loadedAt = useRef(0);

  const load = useCallback(() => {
    loadedAt.current = Date.now();
    return api
      .getNotifications()
      .then((data) => setItems(data.items))
      .catch(() => setItems((old) => old ?? [])); // the bell just stays quiet
  }, []);

  useEffect(() => {
    load();
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - loadedAt.current > REFRESH_AFTER) load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  const unseen = (items || []).filter((n) => !n.seen).length;

  // Closing turns the dots off; they were saved as seen when the list opened
  const change = useCallback((next) => {
    setOpen(next);
    if (!next) setItems((list) => list && list.map((n) => (n.shown ? { ...n, seen: true } : n)));
  }, []);
  useDismiss(open, change, ref);

  // Everything on an open list has been seen, also what arrives while it's open
  useEffect(() => {
    const fresh = (items || []).filter((n) => !n.seen && !n.shown);
    if (!open || !fresh.length) return;
    api.markNotificationsSeen(fresh.map((n) => n.id)).catch(() => {});
    setItems((list) => list.map((n) => ({ ...n, shown: true })));
  }, [open, items]);

  const badge = open ? 0 : unseen;

  return (
    <div ref={ref} className="sm:relative">
      <button
        type="button"
        onClick={() => change(!open)}
        aria-expanded={open}
        aria-label={badge ? `Notifications, ${badge} new` : "Notifications"}
        className="relative flex size-10 items-center justify-center text-xl text-mm-ink hover:text-mm-accent max-[359px]:w-8"
      >
        <FiBell aria-hidden="true" />
        {badge > 0 && (
          <span
            aria-hidden="true"
            className="absolute top-0.5 right-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-mm-accent px-1 font-display text-[11px] font-extrabold text-mm-on-accent"
          >
            {badge > 9 ? "9+" : badge}
          </span>
        )}
      </button>

      {open && (
        <section
          aria-label="Notifications"
          className="absolute top-full right-0 z-50 flex max-h-[calc(100dvh-5rem)] flex-col border border-white/15 bg-black shadow-2xl max-sm:inset-x-4 sm:mt-3 sm:w-[380px]"
        >
          <h2 className="border-b border-white/15 px-4 py-3 font-display text-base font-extrabold text-mm-ink">Notifications</h2>
          {!items ? (
            <p className="px-4 py-8 text-center text-sm text-mm-muted">Loading…</p>
          ) : !items.length ? (
            <p className="px-4 py-8 text-center text-sm leading-relaxed text-mm-muted">
              Nothing new. New episodes of series in My List and titles you asked to be reminded about show up here.
            </p>
          ) : (
            <ul className="min-h-0 overflow-y-auto">
              {items.map((n) => (
                <li key={n.id} className="border-b border-white/10 last:border-b-0">
                  <Link to={linkOf(n)} onClick={() => change(false)} className="flex items-center gap-3 px-4 py-3 hover:bg-white/10 focus-visible:bg-white/10">
                    <span className="aspect-video w-24 shrink-0 overflow-hidden rounded bg-mm-raised">
                      {(n.backdropUrl || n.posterUrl) && (
                        <img src={n.backdropUrl?.replace("/w1280/", "/w300/") || n.posterUrl} alt="" className="size-full object-cover object-top" />
                      )}
                    </span>
                    <span className="flex min-w-0 grow flex-col gap-0.5">
                      <span className="truncate text-sm font-semibold text-mm-ink">{n.title}</span>
                      <span className="line-clamp-2 text-[13px] leading-snug text-mm-ink/80">{textOf(n)}</span>
                      <span className="text-xs text-mm-muted">{releaseDay(n.date)}</span>
                    </span>
                    {!n.seen && <span role="img" aria-label="New" className="size-2.5 shrink-0 rounded-full bg-mm-accent" />}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link
            to="/new?tab=reminders"
            onClick={() => change(false)}
            className="border-t border-white/15 px-4 py-3 text-center text-sm font-semibold text-mm-accent hover:underline"
          >
            My reminders
          </Link>
        </section>
      )}
    </div>
  );
};

export default NotificationBell;
