import { useContext, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import * as api from "../api/api";
import { AuthContext } from "../context/AuthContext";

const mark = (watched, season, numbers, on) => {
  const now = new Set(watched[season] || []);
  numbers.forEach((n) => (on ? now.add(n) : now.delete(n)));
  return { ...watched, [season]: [...now] };
};

/**
 * Episodes of a series the profile in use has ticked off.
 *   watched      { season: [episode numbers] }, empty while loading or signed out
 *   setEpisode   (season, episode, on)
 *   setSeason    (season, numbers, on)   numbers: the season's aired episodes
 *
 * Ticks show straight away and are saved one after the other, so quick clicks can't overtake
 * each other. If one can't be saved, the list goes back to what the server has.
 */
const useWatchedEpisodes = (seriesId) => {
  const { user } = useContext(AuthContext);
  const [watched, setWatched] = useState({});
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    setWatched({});
    if (!user) return;
    let cancelled = false;
    api
      .getWatchedEpisodes(seriesId)
      .then((r) => !cancelled && setWatched(r.watched))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user, seriesId]);

  const save = (change, numbers) => {
    setWatched((w) => mark(w, change.season, numbers, change.watched));
    queue.current = queue.current.then(async () => {
      try {
        await api.setEpisodeWatched(seriesId, change);
      } catch {
        toast.error("Couldn't save your progress");
        await api.getWatchedEpisodes(seriesId).then((r) => setWatched(r.watched), () => {});
      }
    });
  };

  return {
    watched,
    setEpisode: (season, episode, on) => save({ season, episode, watched: on }, [episode]),
    setSeason: (season, numbers, on) => save({ season, watched: on }, numbers),
  };
};

export default useWatchedEpisodes;
