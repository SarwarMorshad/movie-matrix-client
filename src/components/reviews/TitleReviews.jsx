import { useCallback, useContext, useEffect, useState } from "react";
import * as api from "../../api/api";
import { AuthContext } from "../../context/AuthContext";
import useProfiles from "../../hooks/useProfiles";
import { Button, Spinner } from "../ui";
import Reviews from "./Reviews";

/**
 * Members' reviews of a film or series from TMDB, loaded on their own so the page doesn't
 * wait for them. Not shown in Kids profiles: reviews appear before anyone has checked them.
 *
 * <TitleReviews type="film" id={film.id} />
 */
const TitleReviews = ({ type, id }) => {
  const { user } = useContext(AuthContext);
  const { isKids } = useProfiles();
  const uid = user?.uid; // reload after signing in or out, so "your review" is right
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);

  const load = useCallback(
    () =>
      api
        .getTitleReviews(type, id)
        .then((result) => {
          setData(result);
          setError(false);
        })
        .catch(() => setError(true)),
    [type, id]
  );

  useEffect(() => {
    if (!isKids) load();
  }, [load, isKids, uid]);

  if (isKids) return null;
  if (error) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-mm-border bg-mm-surface p-5">
        <p className="text-mm-muted">Couldn't load the reviews.</p>
        <Button variant="outline" onClick={load}>
          Try again
        </Button>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="py-12 text-center">
        <Spinner label="Loading reviews" />
      </div>
    );
  }

  return (
    <Reviews
      target={{ type, tmdbId: id }}
      noun={type === "series" ? "series" : "movie"}
      reviews={data.reviews}
      communityRating={data.communityRating}
      onChanged={load}
    />
  );
};

export default TitleReviews;
