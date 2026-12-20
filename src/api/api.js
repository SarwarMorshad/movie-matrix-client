// Every call to the Movie Matrix API lives in this file.
// Components import the functions below; they never call axios directly.

import axios from "axios";
import { signOut } from "firebase/auth";
import auth from "../config/firebase";

export const API_URL = import.meta.env.VITE_API_URL || "https://movie-matrix-server-tan.vercel.app";

const api = axios.create({ baseURL: API_URL });

// Attach the logged-in user's Firebase ID token to every request.
// getIdToken() returns a cached token and refreshes it when it expires.
api.interceptors.request.use(async (config) => {
  const currentUser = auth.currentUser;
  if (currentUser) {
    config.headers.Authorization = `Bearer ${await currentUser.getIdToken()}`;
  }
  return config;
});

// Sign out only when the server says it rejected the token (TOKEN_INVALID).
// getIdToken() already refreshes expired tokens, so other errors, such as a
// server problem, never log the user out.
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    // A suspended account: sign out and explain on the login page
    if (error.response?.data?.code === "ACCOUNT_BANNED" && auth.currentUser) {
      await signOut(auth);
      window.location.assign("/login?suspended=1");
      return Promise.reject(error);
    }
    if (error.response?.data?.code === "TOKEN_INVALID" && auth.currentUser) {
      await signOut(auth);
      if (window.location.pathname !== "/login") window.location.assign("/login");
    }
    return Promise.reject(error);
  }
);

// While a Kids profile is in use, catalogue requests ask the server for titles
// up to PG only (?kids=1). ProfileProvider switches this on and off.
let kidsMode = false;
export const setKidsMode = (on) => {
  kidsMode = Boolean(on);
};
export const isKidsMode = () => kidsMode;
const KIDS_FILTERED = /^\/(films|tv|people|search|releases|movies-top-rated|movies-recent|movies-browse)(\/|\?|$)/;
api.interceptors.request.use((config) => {
  if (kidsMode && (config.method || "get") === "get" && KIDS_FILTERED.test(config.url || "")) {
    config.params = { ...config.params, kids: 1 };
  }
  return config;
});

// The profile in use goes with every request (ProfileProvider sets it). A PIN-locked
// profile also sends the token the server gave when its PIN was entered.
let activeProfileId = null;
export const setActiveProfile = (id) => {
  activeProfileId = id || null;
};
const tokenKey = (id) => `mm.profileToken.${id}`;
export const saveProfileToken = (id, token) => {
  try {
    if (token) localStorage.setItem(tokenKey(id), token);
    else localStorage.removeItem(tokenKey(id));
  } catch {
    // storage blocked: the PIN is simply asked again next time
  }
};
export const forgetProfileTokens = () => {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith("mm.profileToken."))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    // nothing to forget
  }
};
const readProfileToken = (id) => {
  try {
    return localStorage.getItem(tokenKey(id));
  } catch {
    return null;
  }
};
api.interceptors.request.use((config) => {
  if (activeProfileId) {
    config.headers["X-Profile-Id"] = activeProfileId;
    const token = readProfileToken(activeProfileId);
    if (token) config.headers["X-Profile-Token"] = token;
  }
  return config;
});
// The server no longer accepts this profile here (its PIN was changed elsewhere, or it was
// deleted): ProfileProvider hears this and goes back to "Who's watching?"
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const code = error.response?.data?.code;
    if (code === "PROFILE_LOCKED" || code === "PROFILE_NOT_FOUND") window.dispatchEvent(new Event("mm:profile-rejected"));
    return Promise.reject(error);
  }
);

const data = (request) => request.then((res) => res.data);

// ---------- Movies ----------
export const getMovies = () => data(api.get("/movies"));
export const getMovie = (id) => data(api.get(`/movies/${id}`));
// params: { search, genre, language, minRating, sort, page, limit } -> { movies, total, page, totalPages, limit }
export const browseMovies = (params) => data(api.get("/movies-browse", { params }));
export const getTopRatedMovies = (limit) => data(api.get("/movies-top-rated", { params: { limit } }));
export const getRecentMovies = (limit) => data(api.get("/movies-recent", { params: { limit } }));
export const getMyMovies = () => data(api.get("/my-movies"));
export const addMovie = (movie) => data(api.post("/movies", movie));
export const updateMovie = (id, movie) => data(api.put(`/movies/${id}`, movie));
export const deleteMovie = (id) => data(api.delete(`/movies/${id}`));

// ---------- Reviews ----------
export const getMovieReviews = (movieId) => data(api.get(`/reviews/${movieId}`));
export const getMyReviews = () => data(api.get("/my-reviews"));
export const getTitleReviews = (type, id) => data(api.get(`/reviews/${type}/${id}`)); // type: film | series -> { reviews, communityRating }
export const addReview = (review) => data(api.post("/reviews", review)); // { movieId } or { type, tmdbId }, plus { rating, comment }
export const updateReview = (id, review) => data(api.put(`/reviews/${id}`, review));
export const deleteReview = (id) => data(api.delete(`/reviews/${id}`));

// ---------- Watchlist / My List (always the logged-in user's own list) ----------
export const getWatchlist = () => data(api.get("/watchlist/me")); // saved movies only
export const getMyList = () => data(api.get("/watchlist/me/all")); // { items: [{ type: "movie" | "series" | "film", ... }] }
export const addToWatchlist = (movieId) => data(api.post("/watchlist", { movieId }));
export const removeFromWatchlist = (movieId) => data(api.delete(`/watchlist/me/${movieId}`));
export const addSeriesToList = (seriesId) => data(api.post("/watchlist/series", { seriesId }));
export const removeSeriesFromList = (seriesId) => data(api.delete(`/watchlist/me/series/${seriesId}`));
export const addFilmToList = (filmId) => data(api.post("/watchlist/films", { filmId }));
export const removeFilmFromList = (filmId) => data(api.delete(`/watchlist/me/films/${filmId}`));

// ---------- TV series (TMDB data via our server) ----------
// Lists and searches return { results, page, totalPages, total }; each result is a series card
export const getTvList = (list, page) => data(api.get(`/tv/lists/${list}`, { params: { page } })); // trending | trending_today | popular | top_rated | airing_today | on_the_air
export const getTvGenres = () => data(api.get("/tv/genres")); // [{ id, name }]
export const discoverTv = (params) => data(api.get("/tv/discover", { params })); // { genre, sort, page, year, minRating, length, language }
export const searchTv = (q, page) => data(api.get("/tv/search", { params: { q, page } }));
export const getSeries = (id) => data(api.get(`/tv/${id}`));
export const getSeason = (id, number) => data(api.get(`/tv/${id}/season/${number}`));

// ---------- Films (movies from TMDB via our server) ----------
export const getFilmList = (list, page) => data(api.get(`/films/lists/${list}`, { params: { page } })); // trending | trending_today | popular | top_rated | now_playing | upcoming
export const getFilm = (id) => data(api.get(`/films/${id}`));
// An actor's photo, biography and titles; cards in knownFor / films / series also have `role`
export const getPerson = (id) => data(api.get(`/people/${id}`));
// Where to watch a film or series; no country = the visitor's own
// -> { country, countries: [code], link, stream, free, ads, rent, buy } with services as { id, name, logoUrl }
export const getWatchOptions = (type, id, country) => data(api.get(`/watch/${type}/${id}`, { params: { country } }));
export const getFilmGenres = () => data(api.get("/films/genres")); // [{ id, name }]
export const discoverFilms = (params) => data(api.get("/films/discover", { params })); // { genre, sort, page, year, minRating, length, language }

// ---------- Search (films + series from TMDB, and members' movies) ----------
// -> { query, results, members, page, totalPages, total }
export const search = (q, { type = "all", page = 1 } = {}, config) =>
  data(api.get("/search", { params: { q, type, page }, ...config })); // type: all | film | series; config e.g. { signal }

// ---------- Users ----------
export const saveUser = (user) => data(api.post("/users", user));
export const getMe = () => data(api.get("/users/me")); // includes role, plan, limits and billing { interval, status, renewsAt, endsAt, canManage }
export const updateMe = (changes) => data(api.patch("/users/me", changes)); // { name?, photoURL? }

// ---------- Viewer profiles ("Who's watching?") ----------
// profile: { id, name, avatar, isPrimary, hasPin, createdAt }
export const getProfiles = () => data(api.get("/profiles")); // creates the main profile on first use
export const createProfile = (profile) => data(api.post("/profiles", profile)); // { name, avatar, pin? }
export const updateProfile = (id, changes) => data(api.patch(`/profiles/${id}`, changes)); // { name?, avatar?, pin?, removePin?, currentPin? }
export const deleteProfile = (id, currentPin) => data(api.delete(`/profiles/${id}`, { data: { currentPin } }));
export const unlockProfile = (id, pin) => data(api.post(`/profiles/${id}/unlock`, { pin })); // -> { unlocked, token? }; 403 WRONG_PIN, 429 PIN_LOCKED
// Forgotten PIN, right after confirmIdentity(): set a new PIN, or remove the lock with none. 403 RECENT_SIGN_IN_REQUIRED
export const resetProfilePin = (id, pin) => data(api.post(`/profiles/${id}/reset-pin`, { pin })); // -> { ...profile, token? }

// ---------- Viewing history ("Recently viewed"), for the profile in use ----------
// item: { type: "film" | "series" | "movie", viewedAt, ...card }
export const getHistory = (limit = 20) => data(api.get("/history/me", { params: { limit } })); // -> { items }
export const recordView = (type, id) => data(api.post("/history", { type, id }));
export const removeFromHistory = (type, id) => data(api.delete(`/history/me/${type}/${id}`));
export const clearHistory = () => data(api.delete("/history/me"));
// "Because you liked / watched …" rows -> { rows: [{ because: { type, id, title, reason: "liked" | "watched" }, items }] }
export const getRecommendations = () => data(api.get("/recommendations/me"));
// One random title to suit the profile -> { item: card | null, because: { type, id, title, reason } | null }
// skip: ["film-550", "series-1396"], titles it was just shown
export const getSurprise = (skip = []) => data(api.get("/surprise/me", { params: { skip: skip.join(",") || undefined } }));

// ---------- Watched episodes, for the profile in use ----------
export const getWatchedEpisodes = (seriesId) => data(api.get(`/episodes/me/${seriesId}`)); // -> { watched: { season: [episode] } }
// { season, episode?, watched } -> { watched }; without `episode` it's the whole season
export const setEpisodeWatched = (seriesId, change) => data(api.put(`/episodes/me/${seriesId}`, change));
export const getNextEpisodes = () => data(api.get("/episodes/me/next")); // -> { items: [{ ...card, next: { season, episode, name, airDate } }] }

// ---------- Like / dislike, for the profile in use ----------
// type: film | series | movie; value: "like" | "dislike" | null (no answer)
export const getLike = (type, id) => data(api.get(`/likes/me/${type}/${id}`)); // -> { value }
export const setLike = (type, id, value) => data(api.put("/likes", { type, id, value })); // -> { value }

// ---------- New & upcoming, and the profile's reminders ----------
export const getReleases = (when) => data(api.get(`/releases/${when}`)); // upcoming | new -> { results: [{ ...card, type, releaseDate }] }
export const getReminders = () => data(api.get("/reminders/me")); // -> { items }, soonest first
export const addReminder = (type, id) => data(api.post("/reminders", { type, id })); // type: film | series -> { ...card, releaseDate }
export const removeReminder = (type, id) => data(api.delete(`/reminders/me/${type}/${id}`));

// ---------- Notifications (the bell), per profile ----------
export const getNotifications = () => data(api.get("/notifications/me")); // -> { items, unseen }
export const markNotificationsSeen = (ids) => data(api.post("/notifications/me/seen", { ids }));

// ---------- Billing (Stripe Checkout, test mode) ----------
export const startCheckout = (plan, interval) => data(api.post("/billing/checkout", { plan, interval })); // -> { url }
export const confirmCheckout = (sessionId) => data(api.get(`/billing/checkout/${sessionId}`)); // -> { plan, interval }
export const openBillingPortal = () => data(api.post("/billing/portal")); // -> { url } of Stripe's Customer Portal
export const syncBilling = () => data(api.post("/billing/sync")); // -> { plan, limits, billing }

// ---------- Admin (admins only) ----------
// user row: { uid, email, name, photoURL, provider, emailVerified, createdAt, lastSignIn, role, plan, banned, bannedAt, banReason, moviesAdded, reviews, profiles }
export const adminListUsers = (params) => data(api.get("/admin/users", { params })); // { search, role, plan, status, page } -> { users, total, page, totalPages, summary }
export const adminUpdateUser = (uid, changes) => data(api.patch(`/admin/users/${uid}`, changes)); // { role?, banned?, reason? }
// -> { reviews, total, page, totalPages, summary: { total, hidden } }; delete with deleteReview(id)
export const adminListReviews = (params) => data(api.get("/admin/reviews", { params })); // { search, status: visible | hidden, page }
export const adminSetReviewHidden = (id, hidden) => data(api.patch(`/admin/reviews/${id}`, { hidden }));
// -> { movies, total, page, totalPages, summary: { total, contributors } }; edit with updateMovie, delete with deleteMovie
export const adminListMovies = (params) => data(api.get("/admin/movies", { params })); // { search, sort: newest | oldest | title | rating | reviews, page }
export const adminGetStats = (days) => data(api.get("/admin/stats", { params: { days } })); // 30 | 90 | 365 | all -> { days, unit, now, signups, saved, viewed }
export const adminGetHero = () => data(api.get("/admin/hero")); // -> { items: [card], updatedAt, updatedBy }
export const adminSaveHero = (items) => data(api.put("/admin/hero", { items })); // [{ type: film | series, id }], up to 6; [] = trending

// ---------- Home hero ----------
export const getHeroPicks = () => data(api.get("/hero")); // -> { items: [card] }; [] = use trending

// ---------- Stats ----------
export const getMoviesCount = () => data(api.get("/stats/movies-count"));
export const getUsersCount = () => data(api.get("/stats/users-count"));
export const getReviewsCount = () => data(api.get("/stats/reviews-count"));
export const getGenreCounts = () => data(api.get("/stats/genres")); // [{ genre, count }]
export const getLanguageCounts = () => data(api.get("/stats/languages")); // [{ language, count }]
