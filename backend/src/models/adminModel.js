import { randomUUID } from "node:crypto";
import pool, { queryDatabase } from "../db/pool.js";

const adminMovieColumns = `id, slug, title, synopsis, genres, runtime_minutes,
  language, release_date, age_rating, rating, status, poster_url, backdrop_url,
  director, cast_members, trailer_url, created_at, updated_at`;

export async function getDashboardStats() {
  const result = await queryDatabase(
    `SELECT
       (SELECT count(*) FROM movies) AS movies,
       (SELECT count(*) FROM theatres) AS theatres,
       (SELECT count(*) FROM shows WHERE starts_at > now() AND status = 'scheduled') AS upcoming_shows,
       (SELECT count(*) FROM bookings WHERE status = 'confirmed') AS confirmed_bookings,
       (SELECT count(*) FROM bookings WHERE status = 'pending') AS pending_bookings,
       (SELECT count(*) FROM users) AS users,
       (SELECT count(*) FROM show_seats WHERE status = 'booked') AS booked_seats`,
  );
  return mapCounts(result.rows[0]);
}

export async function findAdminMovies() {
  const result = await queryDatabase(
    `SELECT ${adminMovieColumns}
     FROM movies
     ORDER BY updated_at DESC, title`,
  );
  return result.rows;
}

export async function createAdminMovie(movie) {
  const result = await queryDatabase(
    `INSERT INTO movies (
       slug, title, synopsis, genres, runtime_minutes, language, release_date,
       age_rating, rating, status, poster_url, backdrop_url, director,
       cast_members, trailer_url
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
     RETURNING ${adminMovieColumns}`,
    [
      slugify(movie.title),
      movie.title,
      movie.synopsis,
      movie.genres,
      movie.runtimeMinutes,
      movie.language,
      movie.releaseDate,
      movie.ageRating,
      movie.rating,
      movie.status,
      movie.posterUrl,
      movie.backdropUrl,
      movie.director,
      movie.castMembers,
      movie.trailerUrl,
    ],
  );
  return result.rows[0];
}

export async function updateAdminMovie(movieId, movie) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query(
      "SELECT poster_url FROM movies WHERE id = $1 FOR UPDATE",
      [movieId],
    );
    if (!current.rowCount) {
      await client.query("ROLLBACK");
      return null;
    }

    const result = await client.query(
      `UPDATE movies
       SET slug = $2, title = $3, synopsis = $4, genres = $5,
           runtime_minutes = $6, language = $7, release_date = $8,
           age_rating = $9, rating = $10, status = $11,
           poster_url = COALESCE($12, poster_url), backdrop_url = $13,
           director = $14, cast_members = $15, trailer_url = $16,
           updated_at = now()
       WHERE id = $1
       RETURNING ${adminMovieColumns}`,
      [
        movieId,
        slugify(movie.title),
        movie.title,
        movie.synopsis,
        movie.genres,
        movie.runtimeMinutes,
        movie.language,
        movie.releaseDate,
        movie.ageRating,
        movie.rating,
        movie.status,
        movie.posterUrl,
        movie.backdropUrl,
        movie.director,
        movie.castMembers,
        movie.trailerUrl,
      ],
    );
    await client.query("COMMIT");
    return {
      movie: result.rows[0],
      previousPosterUrl: current.rows[0].poster_url,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function deleteAdminMovie(movieId) {
  const result = await queryDatabase(
    "DELETE FROM movies WHERE id = $1 RETURNING poster_url",
    [movieId],
  );
  return result.rows[0] ?? null;
}

export async function findAdminTheatres() {
  const result = await queryDatabase(
    `SELECT
       theatre.id,
       theatre.name,
       theatre.address,
       theatre.city,
       theatre.phone,
       COALESCE(
         (
           SELECT jsonb_agg(
             jsonb_build_object(
               'id', screen.id,
               'name', screen.name,
               'seatCount', (
                 SELECT count(*) FROM seats WHERE screen_id = screen.id
               )
             )
             ORDER BY screen.name
           )
           FROM screens AS screen
           WHERE screen.theatre_id = theatre.id
         ),
         '[]'::jsonb
       ) AS screens
     FROM theatres AS theatre
     ORDER BY theatre.city, theatre.name`,
  );
  return result.rows;
}

export async function createAdminTheatre({ name, address, city, phone }) {
  const result = await queryDatabase(
    `INSERT INTO theatres (name, address, city, phone)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, address, city, phone`,
    [name, address, city, phone || null],
  );
  return result.rows[0];
}

export async function updateAdminTheatre(theatreId, { name, address, city, phone }) {
  const result = await queryDatabase(
    `UPDATE theatres
     SET name = $2, address = $3, city = $4, phone = $5
     WHERE id = $1
     RETURNING id, name, address, city, phone`,
    [theatreId, name, address, city, phone || null],
  );
  return result.rows[0] ?? null;
}

export async function deleteAdminTheatre(theatreId) {
  const result = await queryDatabase(
    "DELETE FROM theatres WHERE id = $1 RETURNING id",
    [theatreId],
  );
  return result.rows[0] ?? null;
}

export async function createAdminScreen({
  theatreId,
  name,
  seatsPerRow,
  regularRows,
  premiumRows,
  reclinerRows,
}) {
  const rowTypes = [
    ...Array(regularRows).fill("regular"),
    ...Array(premiumRows).fill("premium"),
    ...Array(reclinerRows).fill("recliner"),
  ];
  const rowLabels = rowTypes.map((_category, index) => seatRowLabel(index));
  const categories = rowTypes.flatMap((category) =>
    Array(seatsPerRow).fill(category),
  );
  const seatRows = rowTypes.flatMap((_category, rowIndex) =>
    Array.from({ length: seatsPerRow }, (_seat, seatIndex) => ({
      row: rowLabels[rowIndex],
      number: seatIndex + 1,
    })),
  );

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const screenResult = await client.query(
      `INSERT INTO screens (theatre_id, name)
       VALUES ($1, $2)
       RETURNING id, theatre_id, name`,
      [theatreId, name],
    );
    const screen = screenResult.rows[0];
    const rowValues = seatRows.map((seat) => seat.row);
    const seatNumbers = seatRows.map((seat) => seat.number);
    const seatResult = await client.query(
      `INSERT INTO seats (screen_id, row_label, seat_number, category)
       SELECT $1, row_label, seat_number, category
       FROM unnest($2::text[], $3::smallint[], $4::text[])
         AS seat(row_label, seat_number, category)`,
      [screen.id, rowValues, seatNumbers, categories],
    );
    if (seatResult.rowCount !== seatRows.length) {
      throw new Error("The screen's seat layout could not be created completely.");
    }

    await client.query("COMMIT");
    return { ...screen, seatCount: seatResult.rowCount };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function updateAdminScreen(screenId, name) {
  const result = await queryDatabase(
    `UPDATE screens
     SET name = $2
     WHERE id = $1
     RETURNING id, theatre_id, name,
       (SELECT count(*) FROM seats WHERE screen_id = screens.id) AS seat_count`,
    [screenId, name],
  );
  return result.rows[0] ?? null;
}

export async function deleteAdminScreen(screenId) {
  const result = await queryDatabase(
    "DELETE FROM screens WHERE id = $1 RETURNING id",
    [screenId],
  );
  return result.rows[0] ?? null;
}

export async function findAdminShows() {
  const result = await queryDatabase(
    `SELECT
       show.id,
       show.starts_at,
       show.status,
       show.regular_price,
       show.premium_price,
       show.recliner_price,
       movie.id AS movie_id,
       movie.title AS movie_title,
       theatre.id AS theatre_id,
       theatre.name AS theatre_name,
       theatre.city,
       screen.id AS screen_id,
       screen.name AS screen_name,
       (SELECT count(*) FROM show_seats WHERE show_id = show.id AND status = 'available') AS available_seats,
       (SELECT count(*) FROM show_seats WHERE show_id = show.id AND status = 'reserved') AS reserved_seats,
       (SELECT count(*) FROM show_seats WHERE show_id = show.id AND status = 'booked') AS booked_seats
     FROM shows AS show
     JOIN movies AS movie ON movie.id = show.movie_id
     JOIN screens AS screen ON screen.id = show.screen_id
     JOIN theatres AS theatre ON theatre.id = screen.theatre_id
     ORDER BY show.starts_at DESC
     LIMIT 250`,
  );
  return result.rows;
}

export async function createAdminShow({
  movieId,
  screenId,
  startsAt,
  regularPrice,
  premiumPrice,
  reclinerPrice,
}) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const showResult = await client.query(
      `INSERT INTO shows (
         movie_id, screen_id, starts_at, regular_price,
         premium_price, recliner_price
       )
       SELECT $1, screen.id, $3::timestamptz, $4, $5, $6
       FROM screens AS screen
       WHERE screen.id = $2
         AND $3::timestamptz > now()
       RETURNING id, screen_id, starts_at`,
      [movieId, screenId, startsAt, regularPrice, premiumPrice, reclinerPrice],
    );
    if (!showResult.rowCount) {
      await client.query("ROLLBACK");
      return null;
    }

    const show = showResult.rows[0];
    const inventory = await client.query(
      `INSERT INTO show_seats (show_id, seat_id, screen_id)
       SELECT $1, seat.id, seat.screen_id
       FROM seats AS seat
       WHERE seat.screen_id = $2`,
      [show.id, show.screen_id],
    );
    if (!inventory.rowCount) {
      throw new Error("The selected screen does not have any seats.");
    }

    await client.query("COMMIT");
    return { ...show, seatCount: inventory.rowCount };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function findAdminShowSeats(showId) {
  const result = await queryDatabase(
    `SELECT
       show.id AS show_id,
       show.starts_at,
       movie.title AS movie_title,
       theatre.name AS theatre_name,
       theatre.city,
       screen.name AS screen_name,
       inventory.status,
       inventory.reserved_until,
       seat.row_label,
       seat.seat_number,
       seat.category,
       booking.booking_code
     FROM shows AS show
     JOIN movies AS movie ON movie.id = show.movie_id
     JOIN screens AS screen ON screen.id = show.screen_id
     JOIN theatres AS theatre ON theatre.id = screen.theatre_id
     JOIN show_seats AS inventory ON inventory.show_id = show.id
     JOIN seats AS seat
       ON seat.id = inventory.seat_id
      AND seat.screen_id = inventory.screen_id
     LEFT JOIN bookings AS booking ON booking.id = inventory.booking_id
     WHERE show.id = $1
     ORDER BY seat.row_label, seat.seat_number`,
    [showId],
  );
  return result.rows;
}

export async function findAdminBookings() {
  const result = await queryDatabase(
    `SELECT
       booking.id,
       booking.booking_code,
       booking.status,
       booking.total_amount,
       booking.currency,
       booking.created_at,
       customer.name AS customer_name,
       customer.email AS customer_email,
       movie.title AS movie_title,
       show.starts_at,
       theatre.name AS theatre_name,
       COALESCE(
         array_agg(seat.row_label || seat.seat_number::text
           ORDER BY seat.row_label, seat.seat_number)
           FILTER (WHERE seat.id IS NOT NULL),
         '{}'
       ) AS seats
     FROM bookings AS booking
     JOIN users AS customer ON customer.id = booking.user_id
     JOIN shows AS show ON show.id = booking.show_id
     JOIN movies AS movie ON movie.id = show.movie_id
     JOIN screens AS screen ON screen.id = show.screen_id
     JOIN theatres AS theatre ON theatre.id = screen.theatre_id
     LEFT JOIN booking_seats AS booking_seat ON booking_seat.booking_id = booking.id
     LEFT JOIN seats AS seat ON seat.id = booking_seat.seat_id
     GROUP BY booking.id, customer.name, customer.email, movie.title,
              show.starts_at, theatre.name
     ORDER BY booking.created_at DESC
     LIMIT 250`,
  );
  return result.rows;
}

export async function findAdminUsers() {
  const result = await queryDatabase(
    `SELECT
       user_account.id,
       user_account.name,
       user_account.email,
       user_account.role,
       user_account.created_at,
       (SELECT count(*) FROM bookings WHERE user_id = user_account.id) AS booking_count
     FROM users AS user_account
     ORDER BY user_account.created_at DESC
     LIMIT 250`,
  );
  return result.rows;
}

function mapCounts(row) {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [key, Number(value)]),
  );
}

function seatRowLabel(index) {
  let remainder = index;
  let label = "";
  do {
    label = String.fromCharCode(65 + (remainder % 26)) + label;
    remainder = Math.floor(remainder / 26) - 1;
  } while (remainder >= 0);
  return label;
}

function slugify(value) {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120)
    .replace(/-$/g, "");

  return slug || `movie-${randomUUID()}`;
}
