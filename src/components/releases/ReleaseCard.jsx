import { Link } from "react-router";
import RemindButton from "./RemindButton";
import { dateParts, isReleased, releaseDay } from "../../utils/releaseDates";
import { FILM_GENRE_NAMES, TV_GENRE_NAMES } from "../../config/movies";

/**
 * A film or series with its release date, as on the New & upcoming page.
 *
 * <ReleaseCard item={{ ...card, type, releaseDate }} reminders={useReminders()} />
 */
const ReleaseCard = ({ item, reminders }) => {
  const names = item.type === "series" ? TV_GENRE_NAMES : FILM_GENRE_NAMES;
  const genres = (item.genreIds || []).map((id) => names[id]).filter(Boolean).slice(0, 2);
  const date = item.releaseDate ? dateParts(item.releaseDate) : null;

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-mm-border bg-mm-surface transition-colors hover:border-mm-field">
      <div className="aspect-video overflow-hidden bg-mm-raised">
        {(item.backdropUrl || item.posterUrl) && (
          <img
            src={item.backdropUrl ? item.backdropUrl.replace("/w1280/", "/w780/") : item.posterUrl}
            alt=""
            loading="lazy"
            className="size-full object-cover object-top transition-transform duration-300 motion-safe:group-hover:scale-105"
          />
        )}
      </div>
      <div className="flex grow gap-4 p-4">
        <div aria-hidden="true" className="w-11 shrink-0 text-center font-display">
          {date ? (
            <>
              <span className="block text-xs font-bold tracking-[0.1em] text-mm-accent uppercase">{date.month}</span>
              <span className="block text-3xl leading-none font-extrabold text-mm-ink">{date.day}</span>
            </>
          ) : (
            <span className="block text-xs font-bold text-mm-muted uppercase">No date</span>
          )}
        </div>
        <div className="flex min-w-0 grow flex-col gap-1.5">
          <h3 className="font-display text-lg leading-snug font-extrabold text-mm-ink">
            {/* The link covers the whole card; the button sits above it */}
            <Link
              to={item.type === "series" ? `/tv/${item.id}` : `/film/${item.id}`}
              className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-mm-accent"
            >
              {item.title}
            </Link>
          </h3>
          <p className="text-[13px] text-mm-muted">
            {[item.releaseDate ? releaseDay(item.releaseDate) : "Date to be announced", item.type === "series" ? "TV show" : "Movie", ...genres].join(" · ")}
          </p>
          {item.overview && <p className="line-clamp-3 text-sm leading-relaxed text-mm-ink/80">{item.overview}</p>}
          {(!isReleased(item.releaseDate) || reminders.has(item)) && (
            <div className="relative z-10 mt-auto self-start pt-2">
              <RemindButton item={item} reminders={reminders} />
            </div>
          )}
        </div>
      </div>
    </article>
  );
};

export default ReleaseCard;
