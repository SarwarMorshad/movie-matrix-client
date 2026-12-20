import { useContext, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import toast from "react-hot-toast";
import { FiThumbsDown, FiThumbsUp } from "react-icons/fi";
import * as api from "../../api/api";
import { AuthContext } from "../../context/AuthContext";

const CHOICES = [
  { value: "like", label: "Like", Icon: FiThumbsUp, done: "Liked. We'll suggest more like this" },
  { value: "dislike", label: "Not for me", Icon: FiThumbsDown, done: "Got it. We won't suggest this" },
];

/**
 * 👍 / 👎 for the profile in use; pressing the same one again takes it back.
 * Logged-out users are sent to log in and brought back afterwards.
 *
 * <LikeButtons type="film" id={film.id} />   type: film | series (TMDB ids) | movie (MongoDB id)
 */
const LikeButtons = ({ type, id }) => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [value, setValue] = useState(null); // like | dislike | null
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setValue(null);
    if (!user) return;
    let cancelled = false;
    api
      .getLike(type, id)
      .then((result) => !cancelled && setValue(result.value))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user, type, id]);

  const choose = async (choice) => {
    if (!user) return navigate("/login", { state: { from: location } });
    const next = value === choice.value ? null : choice.value;
    setBusy(true);
    try {
      await api.setLike(type, id, next);
      setValue(next);
      toast.success(next ? choice.done : "Rating removed");
    } catch {
      toast.error("Couldn't save your rating");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div role="group" aria-label="Rate this title" className="flex gap-2">
      {CHOICES.map((choice) => {
        const { label, Icon } = choice;
        const pressed = value === choice.value;
        return (
          <button
            key={choice.value}
            type="button"
            onClick={() => choose(choice)}
            disabled={busy}
            aria-label={label}
            aria-pressed={pressed}
            title={label}
            className={`flex size-12 cursor-pointer items-center justify-center rounded-full border text-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mm-accent disabled:cursor-not-allowed disabled:opacity-50 ${
              pressed ? "border-mm-accent bg-mm-accent text-mm-on-accent" : "border-white/25 bg-white/10 text-mm-ink hover:bg-white/20"
            }`}
          >
            <Icon aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
};

export default LikeButtons;
