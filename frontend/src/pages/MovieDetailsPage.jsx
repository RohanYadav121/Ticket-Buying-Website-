import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import SectionHeading from "../components/SectionHeading.jsx";
import { getMovieBySlug } from "../services/api.js";

function MovieDetailsPage() {
  const { movieId } = useParams();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError(null);

    getMovieBySlug(movieId, controller.signal)
      .then((result) => {
        if (active) {
          setMovie(result.movie);
        }
      })
      .catch((requestError) => {
        if (active && requestError.name !== "AbortError") {
          setError(requestError);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [movieId, retryCount]);

  if (loading) {
    return (
      <main
        aria-live="polite"
        className="mx-auto max-w-7xl px-5 pb-24 pt-40 text-center text-sm text-zinc-400 sm:px-8"
        role="status"
      >
        Loading movie details…
      </main>
    );
  }

  if (error && error.status !== 404) {
    return (
      <main
        aria-live="assertive"
        className="mx-auto max-w-7xl px-5 pb-24 pt-40 text-center sm:px-8"
        role="alert"
      >
        <p className="text-sm text-rose-100">{error.message}</p>
        <button
          className="mt-6 rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-white transition hover:border-white/30"
          onClick={() => setRetryCount((count) => count + 1)}
          type="button"
        >
          Try again
        </button>
      </main>
    );
  }

  if (error?.status === 404 || !movie) {
    return (
      <main className="mx-auto max-w-7xl px-5 pb-24 pt-40 text-center sm:px-8">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-rose-300">
          Film not found
        </p>
        <h1 className="mt-4 text-3xl font-semibold">
          We couldn’t find that title.
        </h1>
        <Link
          className="mt-8 inline-flex rounded-lg bg-rose-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-400"
          to="/movies"
        >
          Browse all movies
        </Link>
      </main>
    );
  }

  return (
    <main className="pb-24 pt-24">
      <section
        aria-labelledby="movie-title"
        className="relative isolate flex min-h-[430px] items-end overflow-hidden border-b border-white/[0.08] sm:min-h-[500px]"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-20 bg-cover bg-center"
          style={{ backgroundImage: `url("${movie.backdrop}")` }}
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#09090b] via-[#09090b]/80 to-[#09090b]/15" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#09090b] via-transparent to-[#09090b]/25" />
        <div className="mx-auto w-full max-w-7xl px-5 pb-12 pt-20 sm:px-8 lg:px-12">
          <Link
            className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-zinc-300 transition hover:text-white"
            to="/movies"
          >
            <ArrowLeftIcon />
            All movies
          </Link>
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-white/15 bg-black/30 px-3 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur">
                {movie.status === "upcoming" ? movie.releaseLabel : "Now showing"}
              </span>
              <span className="rounded-full border border-white/15 bg-black/30 px-3 py-1.5 text-xs font-medium text-zinc-200 backdrop-blur">
                {movie.ageRating}
              </span>
              {movie.rating && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/30 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
                  <StarIcon />
                  {movie.rating} / 10
                </span>
              )}
            </div>
            <h1
              className="mt-5 text-4xl font-semibold tracking-[-0.05em] sm:text-6xl"
              id="movie-title"
            >
              {movie.title}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-300 sm:text-lg">
              {movie.synopsis}
            </p>
            <div className="mt-6 flex flex-wrap gap-x-3 gap-y-2 text-sm text-zinc-300">
              <span>{movie.duration}</span>
              <span aria-hidden="true" className="text-zinc-600">•</span>
              <span>{movie.language}</span>
              <span aria-hidden="true" className="text-zinc-600">•</span>
              <span>{movie.releaseDate}</span>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {movie.genres.map((genre) => (
                <span
                  className="rounded-full border border-rose-300/20 bg-rose-400/10 px-3 py-1.5 text-xs font-medium text-rose-100"
                  key={genre}
                >
                  {genre}
                </span>
              ))}
            </div>
            {movie.status === "now-showing" ? (
              <Link
                className="mt-8 inline-flex rounded-xl bg-rose-500 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-rose-400"
                to={`/booking/${movie.slug}`}
              >
                Choose a showtime
              </Link>
            ) : (
              <button
                className="mt-8 cursor-not-allowed rounded-xl bg-zinc-700 px-6 py-3.5 text-sm font-semibold text-zinc-300"
                disabled
                type="button"
              >
                Booking opens soon
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-12 px-5 pt-14 sm:px-8 lg:grid-cols-[1.25fr_0.75fr] lg:px-12">
        <div className="space-y-12">
          <section aria-labelledby="story-title">
            <SectionHeading
              description="A closer look at the story."
              eyebrow="The story"
              id="story-title"
              title="A world worth stepping into."
            />
            <p className="mt-5 max-w-3xl text-sm leading-7 text-zinc-400 sm:text-base">
              {movie.synopsis} Follow every turn, meet the people behind the
              journey, and experience the story the way it was meant to be seen:
              on the big screen.
            </p>
          </section>

          <section aria-labelledby="trailer-title">
            <SectionHeading
              description="A preview will be added when official film media is connected."
              eyebrow="Watch"
              id="trailer-title"
              title="Trailer"
            />
            <div className="relative mt-5 flex aspect-video items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-zinc-900">
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-cover bg-center opacity-30"
                style={{ backgroundImage: `url("${movie.backdrop}")` }}
              />
              <div className="absolute inset-0 bg-gradient-to-br from-rose-950/25 via-transparent to-black/70" />
              <p className="relative rounded-full border border-white/15 bg-black/40 px-5 py-3 text-sm font-medium text-zinc-200 backdrop-blur">
                Official trailer coming soon
              </p>
            </div>
          </section>
        </div>

        <aside className="space-y-8">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-900">
            <img
              alt={`Poster for ${movie.title}`}
              className="aspect-[2/3] w-full object-cover"
              src={movie.poster}
            />
          </div>
          <section
            aria-labelledby="details-title"
            className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-6"
          >
            <h2 className="text-lg font-semibold" id="details-title">
              Film details
            </h2>
            <dl className="mt-5 space-y-4">
              <DetailRow label="Release date" value={movie.releaseDate} />
              <DetailRow label="Duration" value={movie.duration} />
              <DetailRow label="Language" value={movie.language} />
              <DetailRow label="Age rating" value={movie.ageRating} />
              <DetailRow label="Director" value={movie.director} />
            </dl>
          </section>

          <section
            aria-labelledby="cast-title"
            className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-6"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-300">
              Cast & crew
            </p>
            <h2 className="mt-2 text-lg font-semibold" id="cast-title">
              The people behind the story
            </h2>
            <p className="mt-5 text-xs font-medium uppercase tracking-[0.15em] text-zinc-500">
              Director
            </p>
            <p className="mt-1 text-sm text-zinc-200">{movie.director}</p>
            <p className="mt-5 text-xs font-medium uppercase tracking-[0.15em] text-zinc-500">
              Starring
            </p>
            <ul className="mt-2 space-y-2">
              {movie.cast.map((person) => (
                <li className="text-sm text-zinc-300" key={person}>
                  {person}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </main>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <dt className="text-zinc-500">{label}</dt>
      <dd className="text-right font-medium text-zinc-200">{value}</dd>
    </div>
  );
}

function ArrowLeftIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
      <path
        d="M19 12H5m6 6-6-6 6-6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg aria-hidden="true" className="h-3.5 w-3.5 text-amber-300" fill="currentColor" viewBox="0 0 20 20">
      <path d="m10 1.8 2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4-3.9 5.6-.8L10 1.8Z" />
    </svg>
  );
}

export default MovieDetailsPage;
