import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import * as api from "../api/api";
import HeroSlider from "../components/home/HeroSlider";
import FilmCard from "../components/film/FilmCard";
import SeriesCard from "../components/tv/SeriesCard";
import { MediaRow, PosterCard, Spinner } from "../components/ui";
import useProfiles from "../hooks/useProfiles";

const filmCard = (film) => <FilmCard film={film} />;
const seriesCard = (series) => <SeriesCard series={series} />;
// A series the profile is in the middle of: which episode comes next, opening its season
const nextCard = (item) => (
  <div className="flex flex-col gap-1.5">
    <SeriesCard series={item} badge={item.note} to={item.page} />
    <p className="truncate text-xs text-mm-muted">{item.next.name}</p>
  </div>
);
const toNextItem = (item) => ({ ...item, note: `S${item.next.season} E${item.next.episode}`, page: `/tv/${item.id}?season=${item.next.season}` });
const memberCard = (movie) => <PosterCard movie={movie} />;
// "Recently viewed" mixes all three kinds of title
const anyCard = (item) => (item.type === "film" ? filmCard(item) : item.type === "series" ? seriesCard(item) : memberCard(item));
const anyKey = (item) => `${item.type}-${item.id ?? item._id}`;
const memberKey = (movie) => movie._id;
const SEE_MEMBERS = { label: "See all", to: "/movies/community" };

// Every row on the home page, in order: movies and TV shows take turns,
// with the members' own movies in between. `load` returns the row's items.
// `because: n` is the place of the nth "Because you liked / watched …" row (hidden until there is one).
// `skip: <row id>` leaves out what that row and the hero already show.
const ROWS = [
  { id: "films-top10", title: "Top 10 movies today", load: () => api.getFilmList("trending_today"), renderItem: filmCard, ranked: true },
  // From the episodes the profile has ticked off; hidden until there is one to watch next
  { id: "next-episode", title: "Next episode", nextUp: true, renderItem: nextCard },
  // The profile's own history; empty (so hidden) until it has opened a few titles
  { id: "recently-viewed", title: "Recently viewed", load: () => api.getHistory(20), renderItem: anyCard, getKey: anyKey },
  { id: "because-1", because: 0, renderItem: anyCard },
  { id: "tv-top10", title: "Top 10 TV shows today", load: () => api.getTvList("trending_today"), renderItem: seriesCard, ranked: true },
  { id: "films-trending", title: "Trending movies this week", load: () => api.getFilmList("trending"), renderItem: filmCard, skip: "films-top10" },
  { id: "tv-trending", title: "Trending TV shows", load: () => api.getTvList("trending"), renderItem: seriesCard, skip: "tv-top10", action: { label: "See all", to: "/tv" } },
  { id: "films-popular", title: "Popular movies", load: () => api.getFilmList("popular"), renderItem: filmCard, action: { label: "See all", to: "/movies" } },
  { id: "because-2", because: 1, renderItem: anyCard },
  { id: "tv-popular", title: "Popular TV shows", load: () => api.getTvList("popular"), renderItem: seriesCard },
  { id: "because-3", because: 2, renderItem: anyCard },
  { id: "members-top", title: "Top rated by our members", load: () => api.getTopRatedMovies(20), renderItem: memberCard, getKey: memberKey, action: SEE_MEMBERS },
  { id: "films-now", title: "Now in cinemas", load: () => api.getFilmList("now_playing"), renderItem: filmCard },
  { id: "tv-on-air", title: "New episodes this week", load: () => api.getTvList("on_the_air"), renderItem: seriesCard },
  { id: "films-upcoming", title: "Coming soon", load: () => api.getFilmList("upcoming"), renderItem: filmCard },
  { id: "tv-top", title: "Top rated TV shows", load: () => api.getTvList("top_rated"), renderItem: seriesCard },
  { id: "films-top", title: "All-time top rated movies", load: () => api.getFilmList("top_rated"), renderItem: filmCard },
  { id: "members-new", title: "Just added by members", load: () => api.getRecentMovies(20), renderItem: memberCard, getKey: memberKey, action: SEE_MEMBERS },
];
const becauseTitle = (seed) => (seed ? `Because you ${seed.reason === "liked" ? "liked" : "watched"} ${seed.title}` : "");
const LISTS = ROWS.filter((row) => row.load);

// TMDB lists come as { results }, history as { items }, the members' lists as plain arrays
const itemsOf = (value) => (Array.isArray(value) ? value : value?.results || value?.items || []);

// Hero slides: the top 3 trending films and top 3 trending series that have a backdrop,
// taking turns (film, series, film, …), each keeping its place in its own trending list
const HERO_EACH = 3;
const pickHero = (films = [], series = []) => {
  const top = (list) =>
    list
      .map((item, i) => ({ ...item, rank: i + 1 }))
      .filter((item) => item.backdropUrl)
      .slice(0, HERO_EACH);
  const [f, s] = [top(films), top(series)];
  return Array.from({ length: HERO_EACH }, (_, i) => [f[i], s[i]]).flat().filter(Boolean);
};

// Home page for signed-in members: trending films and series hero, then Netflix-style rows
// of movies, TV shows and the community's own movies
const BrowseHome = () => {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState({}); // row id -> items
  const [heroPicks, setHeroPicks] = useState([]); // titles an admin chose; none = trending
  const [because, setBecause] = useState([]); // "Because you liked / watched …" rows
  const [nextUp, setNextUp] = useState([]); // series with an episode to watch next
  const { isKids } = useProfiles();

  useEffect(() => {
    // Each row loads on its own, so one failing request doesn't blank the page
    api.getHeroPicks().then((r) => setHeroPicks(r.items || []), () => {});
    // These take longer to work out, so the page doesn't wait for them
    api.getNextEpisodes().then((r) => setNextUp((r.items || []).map(toNextItem)), () => {});
    api.getRecommendations().then((r) => setBecause(r.rows || []), () => {});
    Promise.allSettled(LISTS.map((row) => row.load()))
      .then((results) => {
        const byRow = {};
        results.forEach((r, i) => {
          if (r.status === "fulfilled") byRow[LISTS[i].id] = itemsOf(r.value);
        });
        setItems(byRow);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner fullPage label="Loading movies and TV shows" />;

  const hero = heroPicks.length ? heroPicks : pickHero(items["films-trending"], items["tv-trending"]);
  const topTen = (id) => (items[id] || []).slice(0, 10);
  const itemsFor = (row) => {
    if (row.nextUp) return nextUp;
    if (row.because !== undefined) return because[row.because]?.items;
    if (row.ranked) return topTen(row.id);
    if (!row.skip) return items[row.id];
    const above = new Set([...hero, ...topTen(row.skip)].map(anyKey));
    return (items[row.id] || []).filter((t) => !above.has(anyKey(t)));
  };

  return (
    <>
      <Helmet>
        <title>Movie Matrix · Discover and track movies and TV shows</title>
        <meta name="description" content="Trending movies and TV shows, new releases and the community's favourite movies on Movie Matrix." />
      </Helmet>

      {/* Without TMDB there's no hero, so keep the page clear of the fixed navbar */}
      {hero.length ? <HeroSlider items={hero} /> : <div className="pt-24" />}

      {/* Every section is a row right under the hero, Netflix style */}
      <div className="relative z-10 -mt-10 flex flex-col gap-10 pb-16">
        {ROWS.map((row) => (
          <MediaRow
            key={row.id}
            id={row.id}
            title={row.title || becauseTitle(because[row.because]?.because)}
            items={itemsFor(row)}
            renderItem={row.renderItem}
            ranked={row.ranked}
            getKey={row.getKey}
            action={isKids && row.action === SEE_MEMBERS ? undefined : row.action} // the full members' catalogue isn't for kids
          />
        ))}
      </div>
    </>
  );
};

export default BrowseHome;
