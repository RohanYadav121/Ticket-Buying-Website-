import {
  findCitiesWithUpcomingShows,
  findSeatsForShow,
  findShowsForMovie,
} from "../models/showModel.js";

export async function listCities(_request, response, next) {
  try {
    const cities = await findCitiesWithUpcomingShows();
    response.json({ cities });
  } catch (error) {
    next(error);
  }
}

export async function listMovieShows(request, response, next) {
  const { slug } = request.params;
  const city = readQueryValue(request, response, "city", 100);
  if (city === null) return;

  const date = readQueryValue(request, response, "date", 10);
  if (date === null) return;

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    response.status(400).json({ error: "Movie slug is invalid." });
    return;
  }
  if (!city) {
    response.status(400).json({ error: "city is required." });
    return;
  }
  if (!isDateOnly(date)) {
    response.status(400).json({ error: "date must be a valid YYYY-MM-DD date." });
    return;
  }

  try {
    const shows = await findShowsForMovie({ slug, city, date });
    response.json({ shows });
  } catch (error) {
    next(error);
  }
}

export async function getShowSeats(request, response, next) {
  const { showId } = request.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(showId)) {
    response.status(400).json({ error: "Show ID is invalid." });
    return;
  }

  try {
    const result = await findSeatsForShow(showId);
    if (!result) {
      response.status(404).json({ error: "Show or seat layout not found." });
      return;
    }

    response.json(result);
  } catch (error) {
    next(error);
  }
}

function readQueryValue(request, response, key, maxLength) {
  const value = request.query[key];
  if (value === undefined) return "";
  if (typeof value !== "string") {
    response.status(400).json({ error: `${key} must be a single text value.` });
    return null;
  }

  const normalized = value.trim();
  if (normalized.length > maxLength) {
    response.status(400).json({
      error: `${key} must be ${maxLength} characters or fewer.`,
    });
    return null;
  }
  return normalized;
}

function isDateOnly(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
