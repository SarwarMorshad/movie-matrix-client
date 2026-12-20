import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { Helmet } from "react-helmet-async";
import * as api from "../api/api";
import FilmCard from "../components/film/FilmCard";
import SeriesCard from "../components/tv/SeriesCard";
import { Button, MediaRow, Spinner } from "../components/ui";

const FIRST = 18; // titles shown before "Show all"
const LONG_BIO = 600; // characters; longer ones start folded

const formatDate = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

// Full years between two "YYYY-MM-DD" dates (until today without `to`)
const yearsBetween = (from, to) => {
  const [a, b] = [new Date(`${from}T00:00:00`), to ? new Date(`${to}T00:00:00`) : new Date()];
  const hadBirthday = b.getMonth() > a.getMonth() || (b.getMonth() === a.getMonth() && b.getDate() >= a.getDate());
  return b.getFullYear() - a.getFullYear() - (hadBirthday ? 0 : 1);
};

const titleCard = (item) => (item.type === "series" ? <SeriesCard series={item} /> : <FilmCard film={item} />);
const titleKey = (item) => `${item.type}-${item.id}`;

const Fact = ({ label, children }) =>
  children ? (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-2">
      <dt className="shrink-0 text-mm-muted">{label}:</dt>
      <dd className="text-mm-ink">{children}</dd>
    </div>
  ) : null;

// Every film or series, newest first, with the person's role under each
const Credits = ({ id, title, items }) => {
  const [showAll, setShowAll] = useState(false);
  if (!items.length) return null;
  const shown = showAll ? items : items.slice(0, FIRST);

  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-5 font-display text-2xl font-extrabold text-mm-ink">
        {title} <span className="text-base font-semibold text-mm-muted">{items.length}</span>
      </h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {shown.map((item) => (
          <li key={item.id} className="flex flex-col gap-1.5">
            {titleCard(item)}
            {item.role && (
              <p className="line-clamp-2 text-xs text-mm-muted">
                <span className="sr-only">Role: </span>
                {item.role}
              </p>
            )}
          </li>
        ))}
      </ul>
      {items.length > FIRST && (
        <div className="mt-8 text-center">
          <Button variant="outline" onClick={() => setShowAll(!showAll)} aria-expanded={showAll}>
            {showAll ? "Show fewer" : `Show all ${items.length}`}
          </Button>
        </div>
      )}
    </section>
  );
};

// An actor from TMDB: photo, biography, best-known titles and everything else they were in
const PersonPage = ({ id }) => {
  const [person, setPerson] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | notFound | error
  const [bioOpen, setBioOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .getPerson(id)
      .then((data) => {
        if (cancelled) return;
        setPerson(data);
        setStatus("ready");
      })
      .catch((error) => {
        if (!cancelled) setStatus([400, 404].includes(error.response?.status) ? "notFound" : "error");
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (status === "loading") return <Spinner fullPage label="Loading person" />;
  if (status !== "ready") {
    return (
      <div className="flex flex-col items-center gap-3 px-6 pt-40 pb-24 text-center">
        <p className="font-display text-2xl font-extrabold text-mm-ink">
          {status === "notFound" ? "We couldn't find that person" : "Couldn't load this page"}
        </p>
        <p className="text-mm-muted">{status === "notFound" ? "They may have been removed." : "Please check your connection and try again."}</p>
        <Button className="mt-2" to="/">
          Back to home
        </Button>
      </div>
    );
  }

  const { name, photoUrl, job, biography, birthday, deathday, birthplace, knownFor, films, series } = person;
  const longBio = biography.length > LONG_BIO;

  return (
    <>
      <Helmet>
        <title>{`${name} · Movie Matrix`}</title>
        <meta name="description" content={biography.slice(0, 160) || `Movies and TV shows with ${name} on Movie Matrix`} />
      </Helmet>

      <div className="flex flex-col gap-8 px-4 pt-28 pb-14 sm:px-8 md:flex-row md:gap-10 lg:px-14">
        <div className="flex aspect-2/3 w-44 shrink-0 items-center justify-center self-start overflow-hidden rounded-lg bg-mm-raised font-display text-6xl font-extrabold text-mm-muted md:w-64">
          {photoUrl ? <img src={photoUrl} alt={name} className="size-full object-cover" /> : <span aria-hidden="true">{name.charAt(0)}</span>}
        </div>

        <div className="flex min-w-0 max-w-3xl flex-1 flex-col gap-5">
          <h1 className="font-display text-4xl leading-[1.05] font-extrabold tracking-tight text-mm-ink md:text-5xl">{name}</h1>
          <dl className="flex flex-col gap-2 text-sm">
            <Fact label="Known for">{job}</Fact>
            <Fact label="Born">{birthday && `${formatDate(birthday)}${deathday ? "" : ` (age ${yearsBetween(birthday)})`}`}</Fact>
            <Fact label="Died">{deathday && `${formatDate(deathday)}${birthday ? ` (age ${yearsBetween(birthday, deathday)})` : ""}`}</Fact>
            <Fact label="Place of birth">{birthplace}</Fact>
          </dl>
          <section aria-labelledby="biography">
            <h2 id="biography" className="mb-2 font-display text-lg font-bold text-mm-ink">
              Biography
            </h2>
            <p className={`text-base leading-relaxed whitespace-pre-line text-mm-ink/85 ${longBio && !bioOpen ? "line-clamp-6" : ""}`}>
              {biography || `We don't have a biography for ${name} yet.`}
            </p>
            {longBio && (
              <button
                type="button"
                onClick={() => setBioOpen(!bioOpen)}
                aria-expanded={bioOpen}
                className="mt-1 cursor-pointer py-1 text-sm font-semibold text-mm-accent hover:underline"
              >
                {bioOpen ? "Read less" : "Read more"}
              </button>
            )}
          </section>
        </div>
      </div>

      {/* With only a handful of titles, the lists below already say it all */}
      {films.length + series.length > 6 && (
        <div className="pb-14">
          <MediaRow id="known-for" title="Best known for" items={knownFor} renderItem={titleCard} getKey={titleKey} />
        </div>
      )}

      <div className="flex flex-col gap-14 px-4 pb-14 sm:px-8 lg:px-14">
        <Credits id="person-films" title="Movies" items={films} />
        <Credits id="person-series" title="TV shows" items={series} />
        {films.length + series.length === 0 && <p className="text-mm-muted">There are no titles to show here.</p>}
        <p className="text-xs text-mm-faint">Data and images from TMDB.</p>
      </div>
    </>
  );
};

// A new person starts the page afresh (spinner, folded biography)
const Person = () => {
  const { id } = useParams();
  return <PersonPage key={id} id={id} />;
};

export default Person;
