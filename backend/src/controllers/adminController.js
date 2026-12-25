import { z } from "zod";
import {
  createAdminMovie,
  createAdminScreen,
  createAdminShow,
  createAdminTheatre,
  deleteAdminMovie,
  deleteAdminScreen,
  deleteAdminTheatre,
  findAdminBookings,
  findAdminMovies,
  findAdminShowSeats,
  findAdminShows,
  findAdminTheatres,
  findAdminUsers,
  getDashboardStats,
  updateAdminScreen,
  updateAdminTheatre,
  updateAdminMovie,
} from "../models/adminModel.js";
import { removePoster, savePoster } from "../services/posterStorage.js";
import { toPublicAssetUrl } from "../services/publicAssetUrl.js";

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const movieSchema = z.object({
  title: z.string().trim().min(1).max(180),
  synopsis: z.string().trim().min(10).max(5000),
  genres: z.array(z.string().trim().min(1).max(40)).min(1).max(12),
  runtimeMinutes: z.number().int().min(1).max(600),
  language: z.string().trim().min(1).max(80),
  releaseDate: z.string().refine(isDateOnly, "Enter a valid release date."),
  ageRating: z.string().trim().min(1).max(20),
  rating: z.number().min(0).max(10).nullable(),
  status: z.enum(["now-showing", "upcoming"]),
  backdropUrl: z.string().url().max(2048).refine(isHttpUrl),
  director: z.string().trim().min(1).max(160),
  castMembers: z.array(z.string().trim().min(1).max(120)).max(30),
  trailerUrl: z.union([
    z.literal(""),
    z.string().url().max(2048).refine(isHttpUrl),
  ]),
});

const theatreSchema = z.object({
  name: z.string().trim().min(2).max(180),
  address: z.string().trim().min(5).max(1000),
  city: z.string().trim().min(2).max(120),
  phone: z.union([z.literal(""), z.string().trim().max(40)]),
});

const screenSchema = z.object({
  theatreId: z.string().uuid(),
  name: z.string().trim().min(1).max(100),
  seatsPerRow: z.coerce.number().int().min(1).max(30),
  regularRows: z.coerce.number().int().min(0).max(26),
  premiumRows: z.coerce.number().int().min(0).max(26),
  reclinerRows: z.coerce.number().int().min(0).max(26),
}).refine(
  (value) =>
    value.regularRows + value.premiumRows + value.reclinerRows >= 1 &&
    value.regularRows + value.premiumRows + value.reclinerRows <= 26 &&
    (value.regularRows + value.premiumRows + value.reclinerRows) *
      value.seatsPerRow <= 500,
  "Choose a layout with 1–26 rows and no more than 500 seats.",
);

const showSchema = z.object({
  movieId: z.string().uuid(),
  screenId: z.string().uuid(),
  startsAt: z.string().datetime(),
  regularPrice: z.coerce.number().min(0).max(100000),
  premiumPrice: z.coerce.number().min(0).max(100000),
  reclinerPrice: z.coerce.number().min(0).max(100000),
});

export async function getDashboardOverview(_request, response, next) {
  try {
    response.json({ stats: await getDashboardStats() });
  } catch (error) {
    next(error);
  }
}

export async function getMovieList(_request, response, next) {
  try {
    const movies = await findAdminMovies();
    response.json({ movies: movies.map(serializeAdminMovie) });
  } catch (error) {
    next(error);
  }
}

export async function createMovie(request, response, next) {
  const parsed = parseMovieBody(request.body, request.file, true, response);
  if (!parsed) return;

  let posterUrl;
  try {
    posterUrl = await savePoster(request.file);
    const movie = await createAdminMovie({ ...parsed, posterUrl });
    response.status(201).json({ movie: serializeAdminMovie(movie) });
  } catch (error) {
    await removeStagedPoster(posterUrl, error, next);
    if (response.headersSent) return;
    if (respondConstraintError(error, response, "A movie with this title already exists.")) {
      return;
    }
    next(error);
  }
}

export async function updateMovie(request, response, next) {
  if (!isUuid(request.params.movieId)) {
    response.status(400).json({ error: "Movie ID is invalid." });
    return;
  }
  const parsed = parseMovieBody(request.body, request.file, false, response);
  if (!parsed) return;

  let posterUrl;
  try {
    if (request.file) posterUrl = await savePoster(request.file);
    const result = await updateAdminMovie(request.params.movieId, {
      ...parsed,
      posterUrl: posterUrl ?? null,
    });
    if (!result) {
      await removeStagedPoster(posterUrl, null, next);
      if (response.headersSent) return;
      response.status(404).json({ error: "Movie not found." });
      return;
    }
    if (posterUrl && result.previousPosterUrl !== posterUrl) {
      await removeOldPoster(result.previousPosterUrl, response);
      if (response.headersSent) return;
    }
    response.json({ movie: serializeAdminMovie(result.movie) });
  } catch (error) {
    await removeStagedPoster(posterUrl, error, next);
    if (response.headersSent) return;
    if (respondConstraintError(error, response, "A movie with this title already exists.")) {
      return;
    }
    next(error);
  }
}

export async function deleteMovie(request, response, next) {
  if (!isUuid(request.params.movieId)) {
    response.status(400).json({ error: "Movie ID is invalid." });
    return;
  }

  try {
    const deleted = await deleteAdminMovie(request.params.movieId);
    if (!deleted) {
      response.status(404).json({ error: "Movie not found." });
      return;
    }
    await removeOldPoster(deleted.poster_url, response);
    if (!response.headersSent) response.status(204).end();
  } catch (error) {
    if (respondConstraintError(
      error,
      response,
      "This movie is used by a show and cannot be deleted.",
    )) {
      return;
    }
    next(error);
  }
}

export async function getTheatreList(_request, response, next) {
  try {
    response.json({ theatres: await findAdminTheatres() });
  } catch (error) {
    next(error);
  }
}

export async function createTheatre(request, response, next) {
  const parsed = theatreSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Enter a valid theatre name, address, city, and phone." });
    return;
  }

  try {
    const theatre = await createAdminTheatre(parsed.data);
    response.status(201).json({ theatre });
  } catch (error) {
    if (respondConstraintError(error, response, "A theatre with that name already exists in this city.")) {
      return;
    }
    next(error);
  }
}

export async function updateTheatre(request, response, next) {
  if (!isUuid(request.params.theatreId)) {
    response.status(400).json({ error: "Theatre ID is invalid." });
    return;
  }
  const parsed = theatreSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Enter a valid theatre name, address, city, and phone." });
    return;
  }

  try {
    const theatre = await updateAdminTheatre(request.params.theatreId, parsed.data);
    if (!theatre) {
      response.status(404).json({ error: "Theatre not found." });
      return;
    }
    response.json({ theatre });
  } catch (error) {
    if (respondConstraintError(error, response, "A theatre with that name already exists in this city.")) {
      return;
    }
    next(error);
  }
}

export async function deleteTheatre(request, response, next) {
  if (!isUuid(request.params.theatreId)) {
    response.status(400).json({ error: "Theatre ID is invalid." });
    return;
  }
  try {
    const theatre = await deleteAdminTheatre(request.params.theatreId);
    if (!theatre) {
      response.status(404).json({ error: "Theatre not found." });
      return;
    }
    response.status(204).end();
  } catch (error) {
    if (respondConstraintError(error, response, "This theatre has scheduled shows and cannot be deleted.")) {
      return;
    }
    next(error);
  }
}

export async function createScreen(request, response, next) {
  const parsed = screenSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: parsed.error.issues[0]?.message || "Enter a valid screen layout." });
    return;
  }
  try {
    const screen = await createAdminScreen(parsed.data);
    response.status(201).json({ screen });
  } catch (error) {
    if (respondConstraintError(error, response, "The theatre or screen name is invalid or already exists.")) {
      return;
    }
    next(error);
  }
}

export async function updateScreen(request, response, next) {
  if (!isUuid(request.params.screenId)) {
    response.status(400).json({ error: "Screen ID is invalid." });
    return;
  }
  const parsed = z.object({ name: z.string().trim().min(1).max(100) }).safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Enter a valid screen name." });
    return;
  }
  try {
    const screen = await updateAdminScreen(request.params.screenId, parsed.data.name);
    if (!screen) {
      response.status(404).json({ error: "Screen not found." });
      return;
    }
    response.json({ screen });
  } catch (error) {
    if (respondConstraintError(error, response, "A screen with that name already exists in this theatre.")) {
      return;
    }
    next(error);
  }
}

export async function deleteScreen(request, response, next) {
  if (!isUuid(request.params.screenId)) {
    response.status(400).json({ error: "Screen ID is invalid." });
    return;
  }
  try {
    const screen = await deleteAdminScreen(request.params.screenId);
    if (!screen) {
      response.status(404).json({ error: "Screen not found." });
      return;
    }
    response.status(204).end();
  } catch (error) {
    if (respondConstraintError(error, response, "This screen is used by a show and cannot be deleted.")) {
      return;
    }
    next(error);
  }
}

export async function getShowList(_request, response, next) {
  try {
    const shows = await findAdminShows();
    response.json({ shows });
  } catch (error) {
    next(error);
  }
}

export async function createShow(request, response, next) {
  const parsed = showSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Enter a valid movie, screen, future start time, and ticket prices." });
    return;
  }

  try {
    const show = await createAdminShow(parsed.data);
    if (!show) {
      response.status(400).json({ error: "The screen was not found or the showtime is not in the future." });
      return;
    }
    response.status(201).json({ show });
  } catch (error) {
    if (respondConstraintError(error, response, "The movie or screen was not found, or a show already uses that screen and time.")) {
      return;
    }
    next(error);
  }
}

export async function getShowSeats(request, response, next) {
  if (!isUuid(request.params.showId)) {
    response.status(400).json({ error: "Show ID is invalid." });
    return;
  }

  try {
    const seats = await findAdminShowSeats(request.params.showId);
    if (!seats.length) {
      response.status(404).json({ error: "Show or seat inventory not found." });
      return;
    }
    const first = seats[0];
    response.json({
      show: {
        id: first.show_id,
        movieTitle: first.movie_title,
        theatreName: first.theatre_name,
        city: first.city,
        screenName: first.screen_name,
        startsAt: first.starts_at,
      },
      seats: seats.map((seat) => ({
        label: `${seat.row_label}${seat.seat_number}`,
        category: seat.category,
        status: seat.status,
        bookingCode: seat.booking_code,
        reservedUntil: seat.reserved_until,
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function getBookings(_request, response, next) {
  try {
    const bookings = await findAdminBookings();
    response.json({
      bookings: bookings.map((booking) => ({
        ...booking,
        total_amount: Number(booking.total_amount),
        currency: booking.currency.trim(),
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function getUserList(_request, response, next) {
  try {
    const users = await findAdminUsers();
    response.json({
      users: users.map((user) => ({
        ...user,
        booking_count: Number(user.booking_count),
      })),
    });
  } catch (error) {
    next(error);
  }
}

function parseMovieBody(body, file, requirePoster, response) {
  const parsed = movieSchema.safeParse({
    title: body.title,
    synopsis: body.synopsis,
    genres: splitList(body.genres),
    runtimeMinutes: Number(body.runtimeMinutes),
    language: body.language,
    releaseDate: body.releaseDate,
    ageRating: body.ageRating,
    rating: body.rating === "" || body.rating === undefined ? null : Number(body.rating),
    status: body.status,
    backdropUrl: body.backdropUrl,
    director: body.director,
    castMembers: splitList(body.castMembers),
    trailerUrl: body.trailerUrl || "",
  });
  if (!parsed.success) {
    response.status(400).json({
      error: parsed.error.issues[0]?.message || "Enter valid movie details.",
    });
    return null;
  }
  if (requirePoster && !file) {
    response.status(400).json({ error: "Upload a movie poster image." });
    return null;
  }

  return {
    ...parsed.data,
    trailerUrl: parsed.data.trailerUrl || null,
  };
}

function splitList(value) {
  return typeof value === "string"
    ? value.split(/[,\n]/).map((item) => item.trim()).filter(Boolean)
    : [];
}

function serializeAdminMovie(row) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    synopsis: row.synopsis,
    genres: row.genres,
    runtimeMinutes: row.runtime_minutes,
    language: row.language,
    releaseDate: formatDateOnly(row.release_date),
    ageRating: row.age_rating,
    rating: row.rating === null ? "" : Number(row.rating),
    status: row.status,
    poster: toPublicAssetUrl(row.poster_url),
    posterUrl: row.poster_url,
    backdropUrl: toPublicAssetUrl(row.backdrop_url),
    director: row.director,
    castMembers: row.cast_members,
    trailerUrl: row.trailer_url || "",
    updatedAt: row.updated_at,
  };
}

async function removeStagedPoster(posterUrl, originalError, next) {
  if (!posterUrl) return;
  try {
    await removePoster(posterUrl);
  } catch (cleanupError) {
    console.error("Could not remove an unsaved poster upload:", cleanupError);
    if (originalError) console.error("The original movie operation also failed:", originalError);
    next(cleanupError);
  }
}

async function removeOldPoster(posterUrl, response) {
  try {
    await removePoster(posterUrl);
  } catch (error) {
    console.error("Database change succeeded but poster cleanup failed:", error);
    response.status(500).json({
      error: "The movie change was saved, but its old poster file could not be removed.",
    });
  }
}

function respondConstraintError(error, response, message) {
  if (!["23001", "23503", "23505"].includes(error.code)) return false;
  response.status(409).json({ error: message });
  return true;
}

function isUuid(value) {
  return uuidPattern.test(value);
}

function isDateOnly(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isHttpUrl(value) {
  return value.startsWith("http://") || value.startsWith("https://");
}

function formatDateOnly(value) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);
}
