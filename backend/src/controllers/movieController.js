import { findMovieBySlug, findMovies } from "../models/movieModel.js";
import { toPublicAssetUrl } from "../services/publicAssetUrl.js";

const validStatuses = new Set(["now-showing", "upcoming"]);

export async function listMovies(request, response, next) {
  const search = readQueryValue(request, response, "q", 100);
  if (search === null) {
    return;
  }

  const genre = readQueryValue(request, response, "genre", 40);
  if (genre === null) {
    return;
  }

  const status = readQueryValue(request, response, "status", 20);
  if (status === null) {
    return;
  }

  if (status && !validStatuses.has(status)) {
    response.status(400).json({
      error: "status must be now-showing or upcoming.",
    });
    return;
  }

  try {
    const rows = await findMovies({ search, genre, status });
    response.json({ movies: rows.map(serializeMovie) });
  } catch (error) {
    next(error);
  }
}

export async function getMovie(request, response, next) {
  const { slug } = request.params;

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    response.status(400).json({ error: "Movie slug is invalid." });
    return;
  }

  try {
    const row = await findMovieBySlug(slug);
    if (!row) {
      response.status(404).json({ error: "Movie not found." });
      return;
    }

    response.json({ movie: serializeMovie(row) });
  } catch (error) {
    next(error);
  }
}

function readQueryValue(request, response, key, maxLength) {
  const value = request.query[key];

  if (value === undefined) {
    return "";
  }

  if (typeof value !== "string") {
    response.status(400).json({ error: `${key} must be a single text value.` });
    return null;
  }

  const normalized = value.trim();
  if (normalized.length > maxLength) {
    response
      .status(400)
      .json({ error: `${key} must be ${maxLength} characters or fewer.` });
    return null;
  }

  return normalized;
}

function serializeMovie(row) {
  const runtimeHours = Math.floor(row.runtime_minutes / 60);
  const runtimeMinutes = String(row.runtime_minutes % 60).padStart(2, "0");
  const releaseDate = formatReleaseDate(row.release_date);

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    synopsis: row.synopsis,
    genres: row.genres,
    duration: `${runtimeHours}h ${runtimeMinutes}m`,
    runtimeMinutes: row.runtime_minutes,
    language: row.language,
    releaseDate,
    releaseLabel:
      row.status === "upcoming" ? `In cinemas · ${releaseDate}` : "Now showing",
    ageRating: row.age_rating,
    rating: row.rating === null ? null : Number(row.rating).toFixed(1),
    status: row.status,
    poster: toPublicAssetUrl(row.poster_url),
    backdrop: toPublicAssetUrl(row.backdrop_url),
    director: row.director,
    cast: row.cast_members,
    trailerUrl: row.trailer_url,
  };
}

function formatReleaseDate(value) {
  const date = value instanceof Date ? value : new Date(`${value}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
    year: "numeric",
  }).format(date);
}
