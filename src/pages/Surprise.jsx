import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Helmet } from "react-helmet-async";
import { FaPlay } from "react-icons/fa";
import { FiInfo, FiShuffle } from "react-icons/fi";
import * as api from "../api/api";
import LikeButtons from "../components/common/LikeButtons";
import MyListButton from "../components/common/MyListButton";
import { Button, Spinner, TrailerModal } from "../components/ui";
import useProfiles from "../hooks/useProfiles";
import useTitleDetails from "../hooks/useTitleDetails";
import { formatRating, formatRuntime } from "../utils/format";

const PAGES = { film: (id) => `/film/${id}`, series: (id) => `/tv/${id}` };

// Titles shown since the page was loaded, so "Another one" doesn't bring one back
const SHOWN_MAX = 40;
let shown = [];
const remember = ({ type, id }) => {
  const key = `${type}-${id}`;
  shown = [...shown.filter((k) => k !== key), key].slice(-SHOWN_MAX);
};

const reasonFor = (because) =>
  because ? `Because you ${because.reason === "liked" ? "liked" : "watched"} ${because.title}` : "Well rated, and new to you";

// One random title picked for the profile in use. The pick is kept with the
// history entry, so coming back from its page shows the same one; opening the link again,
// or "Another one", picks a new one.
const SurprisePick = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { current } = useProfiles();
  const profileId = current?.id ?? null;
  // A pick made for another profile doesn't count (it may not be right for a Kids one)
  const saved = location.state?.surprise?.profileId === profileId ? location.state.surprise : null;

  const [pick, setPick] = useState(saved); // { profileId, item, because }
  const [status, setStatus] = useState(saved ? "ready" : "loading"); // loading | ready | empty | error
  const [trailerOpen, setTrailerOpen] = useState(false);

  useEffect(() => {
    if (saved) {
      setPick(saved);
      setStatus("ready");
      return;
    }
    let cancelled = false;
    setStatus("loading");
    api
      .getSurprise(shown)
      .then(({ item, because }) => {
        if (cancelled) return;
        if (!item) return setStatus("empty");
        remember(item);
        navigate("/surprise", { replace: true, state: { surprise: { profileId, item, because } } });
      })
      .catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
    };
    // Every visit has its own location.key, also when the link to this same page is pressed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);

  const another = () => navigate("/surprise", { replace: true, state: null });

  const item = pick?.item;
  const loaded = useTitleDetails(item?.type, item?.id);
  const details = loaded?.id === item?.id ? loaded : null; // not the previous pick's
  const loading = status === "loading";

  if (status === "empty" || status === "error" || !item) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-6 text-center">
        {loading ? (
          <Spinner size="lg" label="Picking something for you" />
        ) : (
          <>
            <h1 className="font-display text-3xl font-extrabold text-mm-ink">
              {status === "empty" ? "Nothing new to suggest right now" : "Couldn't pick a title"}
            </h1>
            <p className="max-w-md text-mm-muted">
              {status === "empty" ? "Like a few titles, and we'll have more to go on." : "Please try again in a moment."}
            </p>
            <Button onClick={another} icon={<FiShuffle />}>
              Try again
            </Button>
          </>
        )}
      </div>
    );
  }

  const meta = [
    item.type === "series" ? "TV series" : "Movie",
    item.year,
    item.type === "series"
      ? details?.numberOfSeasons && `${details.numberOfSeasons} ${details.numberOfSeasons === 1 ? "Season" : "Seasons"}`
      : formatRuntime(details?.runtime),
    details?.genres?.slice(0, 3).join(" · "),
    details?.contentRating,
  ].filter(Boolean);

  return (
    <section aria-labelledby="surprise-title" aria-busy={loading} className="relative isolate flex min-h-[88vh] items-end overflow-hidden bg-mm-raised">
      {item.backdropUrl && (
        <img
          key={item.backdropUrl}
          src={item.backdropUrl}
          alt=""
          className="absolute inset-0 -z-20 size-full object-cover object-top motion-safe:animate-[heroFade_0.9s_ease-out]"
        />
      )}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-mm-bg via-mm-bg/70 to-transparent" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-linear-to-t from-mm-bg to-transparent" />

      <div className="flex w-full max-w-3xl flex-col gap-[18px] px-4 pt-32 pb-16 sm:px-8 lg:px-14">
        <div aria-live="polite" className={`flex flex-col gap-[18px] transition-opacity ${loading ? "opacity-40" : ""}`}>
          <p className="font-display text-[13px] font-bold tracking-[0.14em] text-mm-accent uppercase">{reasonFor(pick.because)}</p>
          <h1 id="surprise-title" className="font-display text-4xl leading-[1.02] font-extrabold tracking-tight text-balance text-mm-ink md:text-6xl">
            {item.title}
          </h1>
        </div>
        <div className={`flex flex-col gap-[18px] transition-opacity ${loading ? "opacity-40" : ""}`}>
          <div className="flex min-h-7 flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-mm-ink/85">
            <span className="rounded-[3px] border-[1.5px] border-mm-accent px-2 py-[2px] font-bold text-mm-accent">
              <span className="sr-only">Rating </span>
              <span aria-hidden="true">★ </span>
              {formatRating(item.rating)}
            </span>
            {meta.map((part) => (
              <span key={part}>{part}</span>
            ))}
          </div>
          {item.overview && <p className="line-clamp-4 max-w-2xl text-base leading-relaxed text-mm-ink/85 md:text-lg">{item.overview}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1.5">
          <Button size="lg" onClick={another} disabled={loading} icon={<FiShuffle />}>
            {loading ? "Picking…" : "Another one"}
          </Button>
          {details?.trailerKey && (
            <Button size="lg" variant="light" onClick={() => setTrailerOpen(true)} icon={<FaPlay className="text-xs" />}>
              Play trailer
            </Button>
          )}
          <Button size="lg" variant="secondary" to={PAGES[item.type](item.id)} icon={<FiInfo />}>
            More info
          </Button>
          <MyListButton type={item.type} id={item.id} variant="secondary" />
          <LikeButtons type={item.type} id={item.id} />
        </div>
      </div>

      <TrailerModal youtubeKey={details?.trailerKey} title={item.title} open={trailerOpen} onClose={() => setTrailerOpen(false)} />
    </section>
  );
};

// "Surprise me" page
const Surprise = () => (
  <>
    <Helmet>
      <title>Surprise me · Movie Matrix</title>
    </Helmet>
    <SurprisePick />
  </>
);

export default Surprise;
