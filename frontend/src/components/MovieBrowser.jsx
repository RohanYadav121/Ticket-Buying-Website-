import { useEffect, useState } from "react";
import MovieCard from "./MovieCard.jsx";
import { getMovies } from "../services/api.js";

const genres = [
  "All genres",
  "Action",
  "Animation",
  "Adventure",
  "Drama",
  "Fantasy",
  "Mystery",
  "Sci-Fi",
  "Thriller",
];

function MovieBrowser({
  initialStatus = "All movies",
  showGenreFilters = true,
  showSearch = true,
  showStatusFilters = true,
}) {
  const [search, setSearch] = useState("");
  const [activeGenre, setActiveGenre] = useState("All genres");
  const [activeStatus, setActiveStatus] = useState(initialStatus);
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const statusValue =
    activeStatus === "All movies"
      ? ""
      : activeStatus === "Now showing"
        ? "now-showing"
        : "upcoming";

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError("");

    getMovies({
      search: search.trim(),
      genre: activeGenre === "All genres" ? "" : activeGenre,
      status: statusValue,
      signal: controller.signal,
    })
      .then((result) => {
        if (active) {
          setMovies(result.movies);
        }
      })
      .catch((requestError) => {
        if (active && requestError.name !== "AbortError") {
          setError(requestError.message);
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
  }, [activeGenre, retryCount, search, statusValue]);

  const hasFilters = showGenreFilters || showStatusFilters || showSearch;

  return (
    <>
      {hasFilters && (
        <div className="flex flex-col gap-5">
          {showSearch && (
            <label className="relative block w-full lg:max-w-xs lg:self-end">
              <span className="sr-only">Search movies</span>
              <SearchIcon />
              <input
                className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-rose-400/50 focus:bg-white/[0.06] focus:ring-2 focus:ring-rose-400/10"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search films or genres"
                type="search"
                value={search}
              />
            </label>
          )}
          <div className="flex flex-col gap-3">
            {showStatusFilters && (
              <FilterGroup
                active={activeStatus}
                label="Filter movies by release status"
                onSelect={setActiveStatus}
                options={["All movies", "Now showing", "Coming soon"]}
              />
            )}
            {showGenreFilters && (
              <FilterGroup
                active={activeGenre}
                label="Filter movies by genre"
                onSelect={setActiveGenre}
                options={genres}
              />
            )}
          </div>
        </div>
      )}

      {loading ? (
        <p
          aria-live="polite"
          className="mt-8 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-6 py-12 text-center text-sm text-zinc-400"
          role="status"
        >
          Loading movies…
        </p>
      ) : error ? (
        <div
          aria-live="assertive"
          className="mt-8 rounded-2xl border border-rose-300/20 bg-rose-400/[0.06] px-6 py-12 text-center"
          role="alert"
        >
          <p className="text-sm text-rose-100">{error}</p>
          <button
            className="mt-5 text-sm font-semibold text-rose-200 hover:text-white"
            onClick={() => setRetryCount((count) => count + 1)}
            type="button"
          >
            Try again
          </button>
        </div>
      ) : movies.length > 0 ? (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {movies.map((movie, index) => (
            <MovieCard key={movie.id} movie={movie} index={index} />
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-dashed border-white/15 px-6 py-16 text-center">
          <p className="text-lg font-medium text-white">No films found</p>
          <p className="mt-2 text-sm text-zinc-500">
            Try another title or choose a different filter.
          </p>
          <button
            className="mt-5 text-sm font-semibold text-rose-300 hover:text-rose-200"
            onClick={() => {
              setSearch("");
              setActiveGenre("All genres");
              setActiveStatus(initialStatus);
            }}
            type="button"
          >
            Clear filters
          </button>
        </div>
      )}
    </>
  );
}

function FilterGroup({ active, label, onSelect, options }) {
  return (
    <div aria-label={label} className="flex gap-2 overflow-x-auto pb-2" role="group">
      {options.map((option) => (
        <button
          aria-pressed={active === option}
          className={`shrink-0 rounded-full border px-4 py-2 text-xs font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300 ${
            active === option
              ? "border-rose-400/50 bg-rose-400/15 text-rose-200"
              : "border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/25 hover:text-white"
          }`}
          key={option}
          onClick={() => onSelect(option)}
          type="button"
        >
          {option}
        </button>
      ))}
    </div>
  );
}

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="m16 16 4 4"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

export default MovieBrowser;
