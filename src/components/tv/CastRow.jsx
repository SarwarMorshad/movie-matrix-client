import { Link } from "react-router";

// Horizontal list of cast members with round photos, each opening the actor's page
const CastRow = ({ cast }) => {
  if (!cast?.length) return null;

  return (
    <section aria-labelledby="cast-title" className="flex flex-col gap-4">
      <h2 id="cast-title" className="font-display text-2xl font-extrabold text-mm-ink">
        Cast
      </h2>
      <ul className="flex gap-5 overflow-x-auto pt-1 pb-2 [scrollbar-width:thin]">
        {cast.map((person) => (
          <li key={`${person.id}-${person.character}`} className="w-28 shrink-0">
            <Link to={`/people/${person.id}`} className="group flex flex-col items-center gap-2 rounded-card text-center focus-visible:outline-none">
              <span className="flex size-24 items-center justify-center overflow-hidden rounded-full bg-mm-raised font-display text-2xl font-extrabold text-mm-muted ring-mm-accent transition-shadow group-hover:ring-2 group-focus-visible:ring-2">
                {person.photoUrl ? (
                  <img src={person.photoUrl} alt="" loading="lazy" className="size-full object-cover" />
                ) : (
                  person.name.charAt(0)
                )}
              </span>
              <span className="text-sm font-semibold text-mm-ink group-hover:text-mm-accent">{person.name}</span>
              {person.character && <span className="line-clamp-2 text-xs text-mm-muted">{person.character}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default CastRow;
