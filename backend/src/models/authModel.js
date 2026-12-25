import { queryDatabase } from "../db/pool.js";

export async function createUser({ name, email, passwordHash }) {
  const result = await queryDatabase(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, role, created_at`,
    [name, email, passwordHash],
  );

  return result.rows[0];
}

export async function findUserByEmail(email) {
  const result = await queryDatabase(
    `SELECT id, name, email, role, password_hash, created_at
     FROM users
     WHERE lower(email) = $1`,
    [email],
  );

  return result.rows[0] ?? null;
}

export async function findUserById(id) {
  const result = await queryDatabase(
    `SELECT id, name, email, role, created_at
     FROM users
     WHERE id = $1`,
    [id],
  );

  return result.rows[0] ?? null;
}

export async function updateUserName(id, name) {
  const result = await queryDatabase(
    `UPDATE users
     SET name = $2, updated_at = now()
     WHERE id = $1
     RETURNING id, name, email, role, created_at`,
    [id, name],
  );

  return result.rows[0] ?? null;
}

export async function findUserBookings(userId) {
  const result = await queryDatabase(
    `SELECT
      b.id,
       b.booking_code,
       b.status,
       b.total_amount,
       b.currency,
       b.created_at,
       m.title AS movie_title,
       sh.starts_at,
       t.name AS theatre_name,
       COALESCE(
         array_agg(seat.row_label || seat.seat_number::text ORDER BY seat.row_label, seat.seat_number)
           FILTER (WHERE seat.id IS NOT NULL),
         '{}'
       ) AS seats
     FROM bookings AS b
     JOIN shows AS sh ON sh.id = b.show_id
     JOIN movies AS m ON m.id = sh.movie_id
     JOIN screens AS screen ON screen.id = sh.screen_id
     JOIN theatres AS t ON t.id = screen.theatre_id
     LEFT JOIN booking_seats AS bs ON bs.booking_id = b.id
     LEFT JOIN seats AS seat ON seat.id = bs.seat_id
     WHERE b.user_id = $1
     GROUP BY b.id, m.title, sh.starts_at, t.name
     ORDER BY b.created_at DESC`,
    [userId],
  );

  return result.rows;
}
