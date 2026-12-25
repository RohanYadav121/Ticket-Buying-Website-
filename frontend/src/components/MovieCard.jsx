import { Link } from "react-router-dom";

function MovieCard({ movie, index }) {
  const comingSoon = movie.status === "upcoming";

  return (
    <article
      className="movie-card group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#121215] transition duration-300 hover:-translate-y-1 hover:border-white/20 hover:shadow-[0_24px_70px_-35px_rgba(0,0,0,0.9)]"
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <div className="relative aspect-[1.65/1] overflow-hidden bg-zinc-900">
        <img
          alt=""
          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          loading="lazy"
          src={movie.backdrop}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-black/10 to-black/20" />
        <div className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full border border-white/10 bg-black/45 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
          {comingSoon ? (
            <span className="text-rose-200">Coming soon</span>
          ) : (
            <>
              <StarIcon />
              {movie.rating}
            </>
          )}
        </div>
        <p className="absolute bottom-4 left-4 right-4 text-xs font-medium uppercase tracking-[0.18em] text-white/80">
          {comingSoon ? movie.releaseLabel : movie.language}
        </p>
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-white">
              {movie.title}
            </h3>
            <p className="mt-1 text-xs text-zinc-500">
              {movie.duration} <span className="mx-1.5 text-zinc-700">•</span>{" "}
              {movie.language}
            </p>
          </div>
          <span className="mt-1 rounded-md border border-white/[0.08] px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            {movie.ageRating}
          </span>
        </div>
        <p className="mt-4 min-h-12 text-sm leading-6 text-zinc-400">
          {movie.synopsis}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {movie.genres.map((genre) => (
            <span
              className="rounded-full bg-white/[0.05] px-2.5 py-1 text-[10px] font-medium text-zinc-400"
              key={genre}
            >
              {genre}
            </span>
          ))}
        </div>
        <Link
          aria-label={`View details for ${movie.title}`}
          className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-rose-300 transition hover:text-rose-200"
          to={`/movies/${movie.slug}`}
        >
          View film details
          <ArrowRightIcon />
        </Link>
      </div>
    </article>
  );
}

function ArrowRightIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
      <path
        d="M5 12h14m-6-6 6 6-6 6"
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

export default MovieCard;
