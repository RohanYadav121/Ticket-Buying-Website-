import { randomBytes, randomUUID } from "node:crypto";
import pool, { queryDatabase } from "../db/pool.js";

const holdMinutes = 10;
const convenienceFee = 30;

export async function releaseExpiredBookings() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const expired = await client.query(
      `UPDATE bookings
       SET status = 'expired', updated_at = now()
       WHERE status = 'pending'
         AND expires_at IS NOT NULL
         AND expires_at <= now()
       RETURNING id`,
    );

    if (expired.rowCount > 0) {
      await client.query(
        `UPDATE show_seats
         SET status = 'available', booking_id = NULL, reserved_until = NULL
         WHERE status = 'reserved'
           AND booking_id = ANY($1::uuid[])`,
        [expired.rows.map((row) => row.id)],
      );
    }

    await client.query("COMMIT");
    return expired.rowCount;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function createPendingBooking({ userId, showId, seatIds }) {
  await releaseExpiredBookings();

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const showResult = await client.query(
      `SELECT
         show.id,
         show.starts_at,
         show.status,
         show.regular_price,
         show.premium_price,
         show.recliner_price,
         show.starts_at > now() AS is_future,
         movie.title AS movie_title,
         theatre.name AS theatre_name,
         theatre.address AS theatre_address,
         theatre.city,
         screen.name AS screen_name
       FROM shows AS show
       JOIN movies AS movie ON movie.id = show.movie_id
       JOIN screens AS screen ON screen.id = show.screen_id
       JOIN theatres AS theatre ON theatre.id = screen.theatre_id
       WHERE show.id = $1
       FOR SHARE OF show`,
      [showId],
    );

    if (!showResult.rowCount || showResult.rows[0].status !== "scheduled") {
      await client.query("ROLLBACK");
      return { error: "That show is not available.", status: 404 };
    }

    const show = showResult.rows[0];
    if (!show.is_future) {
      await client.query("ROLLBACK");
      return { error: "That show has already started.", status: 409 };
    }

    const seatResult = await client.query(
      `SELECT
         inventory.seat_id,
         inventory.status,
         seat.row_label,
         seat.seat_number,
         seat.category,
         CASE seat.category
           WHEN 'regular' THEN show.regular_price
           WHEN 'premium' THEN show.premium_price
           WHEN 'recliner' THEN show.recliner_price
         END AS price
       FROM show_seats AS inventory
       JOIN seats AS seat
         ON seat.id = inventory.seat_id
        AND seat.screen_id = inventory.screen_id
       JOIN shows AS show ON show.id = inventory.show_id
       WHERE inventory.show_id = $1
         AND inventory.seat_id = ANY($2::uuid[])
       ORDER BY inventory.seat_id
       FOR UPDATE OF inventory`,
      [showId, seatIds],
    );

    if (
      seatResult.rowCount !== seatIds.length ||
      seatResult.rows.some((seat) => seat.status !== "available")
    ) {
      await client.query("ROLLBACK");
      return {
        error: "One or more selected seats are no longer available. Please choose again.",
        status: 409,
      };
    }

    const subtotal = seatResult.rows.reduce(
      (total, seat) => total + Number(seat.price),
      0,
    );
    const bookingCode = `RT-${randomBytes(12).toString("hex").toUpperCase()}`;
    const bookingResult = await client.query(
      `INSERT INTO bookings (
         booking_code, user_id, show_id, status, subtotal,
         convenience_fee, total_amount, currency, expires_at
       )
       VALUES (
         $1, $2, $3, 'pending', $4, $5, $6, 'NPR',
         now() + ($7 * interval '1 minute')
       )
       RETURNING id, booking_code, status, subtotal, convenience_fee,
                 total_amount, currency, expires_at, created_at`,
      [
        bookingCode,
        userId,
        showId,
        subtotal,
        convenienceFee,
        subtotal + convenienceFee,
        holdMinutes,
      ],
    );
    const booking = bookingResult.rows[0];

    for (const seat of seatResult.rows) {
      await client.query(
        `INSERT INTO booking_seats (booking_id, show_id, seat_id, seat_price)
         VALUES ($1, $2, $3, $4)`,
        [booking.id, showId, seat.seat_id, seat.price],
      );
    }

    const reservation = await client.query(
      `UPDATE show_seats
       SET status = 'reserved',
           booking_id = $3,
           reserved_until = $4
       WHERE show_id = $1
         AND seat_id = ANY($2::uuid[])
         AND status = 'available'`,
      [showId, seatIds, booking.id, booking.expires_at],
    );
    if (reservation.rowCount !== seatIds.length) {
      throw new Error("Seat reservation changed while the booking was created.");
    }

    await client.query("COMMIT");
    return {
      booking: serializeBooking(booking, show, seatResult.rows),
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function findBookingForUser(bookingId, userId) {
  const result = await queryDatabase(
    `SELECT
       booking.id,
       booking.booking_code,
       booking.status,
       booking.subtotal,
       booking.convenience_fee,
       booking.total_amount,
       booking.currency,
       booking.expires_at,
       booking.created_at,
       customer.name AS customer_name,
       movie.title AS movie_title,
       movie.slug AS movie_slug,
       show.starts_at,
       theatre.name AS theatre_name,
       theatre.address AS theatre_address,
       theatre.city,
       screen.name AS screen_name,
       COALESCE(
         jsonb_agg(
           jsonb_build_object(
             'label', seat.row_label || seat.seat_number::text,
             'category', seat.category,
             'price', booking_seat.seat_price
           )
           ORDER BY seat.row_label, seat.seat_number
         ) FILTER (WHERE seat.id IS NOT NULL),
         '[]'::jsonb
       ) AS seats,
       (
         SELECT payment.status
         FROM payments AS payment
         WHERE payment.booking_id = booking.id
         ORDER BY payment.created_at DESC
         LIMIT 1
       ) AS payment_status,
       (
         SELECT payment.test_mode
         FROM payments AS payment
         WHERE payment.booking_id = booking.id
         ORDER BY payment.created_at DESC
         LIMIT 1
       ) AS payment_test_mode
     FROM bookings AS booking
     JOIN users AS customer ON customer.id = booking.user_id
     JOIN shows AS show ON show.id = booking.show_id
     JOIN movies AS movie ON movie.id = show.movie_id
     JOIN screens AS screen ON screen.id = show.screen_id
     JOIN theatres AS theatre ON theatre.id = screen.theatre_id
     LEFT JOIN booking_seats AS booking_seat
       ON booking_seat.booking_id = booking.id
     LEFT JOIN seats AS seat ON seat.id = booking_seat.seat_id
     WHERE booking.id = $1
       AND booking.user_id = $2
     GROUP BY booking.id, customer.name, movie.title, movie.slug, show.starts_at,
              theatre.name, theatre.address, theatre.city, screen.name`,
    [bookingId, userId],
  );

  return result.rows[0] ? serializeBookingDetail(result.rows[0]) : null;
}

export async function findPublicTicketByCode(bookingCode) {
  const result = await queryDatabase(
    `SELECT
       booking.booking_code,
       booking.total_amount,
       booking.currency,
       customer.name AS customer_name,
       movie.title AS movie_title,
       show.starts_at,
       theatre.name AS theatre_name,
       theatre.address AS theatre_address,
       theatre.city,
       screen.name AS screen_name,
       COALESCE(
         jsonb_agg(
           jsonb_build_object(
             'label', seat.row_label || seat.seat_number::text,
             'category', seat.category
           )
           ORDER BY seat.row_label, seat.seat_number
         ) FILTER (WHERE seat.id IS NOT NULL),
         '[]'::jsonb
       ) AS seats,
       EXISTS (
         SELECT 1
         FROM payments AS payment
         WHERE payment.booking_id = booking.id
           AND payment.status = 'succeeded'
           AND payment.test_mode = true
       ) AS test_payment
     FROM bookings AS booking
     JOIN users AS customer ON customer.id = booking.user_id
     JOIN shows AS show ON show.id = booking.show_id
     JOIN movies AS movie ON movie.id = show.movie_id
     JOIN screens AS screen ON screen.id = show.screen_id
     JOIN theatres AS theatre ON theatre.id = screen.theatre_id
     LEFT JOIN booking_seats AS booking_seat
       ON booking_seat.booking_id = booking.id
     LEFT JOIN seats AS seat ON seat.id = booking_seat.seat_id
     WHERE booking.booking_code = $1
       AND booking.status = 'confirmed'
       AND EXISTS (
         SELECT 1
         FROM payments AS payment
         WHERE payment.booking_id = booking.id
           AND payment.status = 'succeeded'
       )
     GROUP BY booking.id, customer.name, movie.title, show.starts_at,
              theatre.name, theatre.address, theatre.city, screen.name`,
    [bookingCode],
  );
  const row = result.rows[0];
  if (!row) return null;

  return {
    bookingCode: row.booking_code,
    customerName: row.customer_name,
    movieTitle: row.movie_title,
    startsAt: row.starts_at,
    theatre: {
      name: row.theatre_name,
      address: row.theatre_address,
      city: row.city,
      screen: row.screen_name,
    },
    seats: row.seats,
    totalAmount: Number(row.total_amount),
    currency: row.currency.trim(),
    testPayment: row.test_payment,
  };
}

export async function simulatePayment({ bookingId, userId, outcome }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const bookingResult = await client.query(
      `SELECT id, booking_code, status, total_amount, currency, expires_at,
              expires_at IS NULL OR expires_at <= now() AS is_expired
       FROM bookings
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [bookingId, userId],
    );

    if (!bookingResult.rowCount) {
      await client.query("ROLLBACK");
      return { error: "Booking not found.", status: 404 };
    }

    const booking = bookingResult.rows[0];
    if (booking.status !== "pending") {
      await client.query("ROLLBACK");
      return { error: "This booking is no longer awaiting payment.", status: 409 };
    }

    if (booking.is_expired) {
      await client.query(
        `UPDATE bookings
         SET status = 'expired', updated_at = now()
         WHERE id = $1`,
        [bookingId],
      );
      await client.query(
        `UPDATE show_seats
         SET status = 'available', booking_id = NULL, reserved_until = NULL
         WHERE booking_id = $1 AND status = 'reserved'`,
        [bookingId],
      );
      await client.query("COMMIT");
      return { error: "The seat hold expired. Please choose seats again.", status: 410 };
    }

    const reservedSeats = await client.query(
      `SELECT seat_id
       FROM show_seats
       WHERE booking_id = $1 AND status = 'reserved'
       FOR UPDATE`,
      [bookingId],
    );
    const expectedSeats = await client.query(
      "SELECT count(*) FROM booking_seats WHERE booking_id = $1",
      [bookingId],
    );
    if (
      reservedSeats.rowCount === 0 ||
      reservedSeats.rowCount !== Number(expectedSeats.rows[0].count)
    ) {
      await client.query("ROLLBACK");
      return { error: "This booking no longer has held seats.", status: 409 };
    }

    const succeeded = outcome === "success";
    await client.query(
      `INSERT INTO payments (
         booking_id, amount, currency, status, provider,
         provider_reference, test_mode
       )
       VALUES ($1, $2, $3, $4, 'simulated-test', $5, true)`,
      [
        bookingId,
        booking.total_amount,
        booking.currency,
        succeeded ? "succeeded" : "failed",
        `TEST-${randomUUID()}`,
      ],
    );

    if (succeeded) {
      await client.query(
        `UPDATE bookings
         SET status = 'confirmed', expires_at = NULL, updated_at = now()
         WHERE id = $1`,
        [bookingId],
      );
      await client.query(
        `UPDATE show_seats
         SET status = 'booked', reserved_until = NULL
         WHERE booking_id = $1 AND status = 'reserved'`,
        [bookingId],
      );
    } else {
      await client.query(
        `UPDATE bookings
         SET status = 'cancelled', updated_at = now()
         WHERE id = $1`,
        [bookingId],
      );
      await client.query(
        `UPDATE show_seats
         SET status = 'available', booking_id = NULL, reserved_until = NULL
         WHERE booking_id = $1 AND status = 'reserved'`,
        [bookingId],
      );
    }

    await client.query("COMMIT");
    return {
      paymentStatus: succeeded ? "succeeded" : "failed",
      testMode: true,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

function serializeBooking(booking, show, seats) {
  return {
    id: booking.id,
    bookingCode: booking.booking_code,
    status: booking.status,
    movieTitle: show.movie_title,
    showId: show.id,
    startsAt: show.starts_at,
    theatre: {
      name: show.theatre_name,
      address: show.theatre_address,
      city: show.city,
      screen: show.screen_name,
    },
    seats: [...seats]
      .sort((left, right) =>
        left.row_label.localeCompare(right.row_label) ||
        left.seat_number - right.seat_number,
      )
      .map((seat) => ({
        label: `${seat.row_label}${seat.seat_number}`,
        category: seat.category,
        price: Number(seat.price),
      })),
    subtotal: Number(booking.subtotal),
    convenienceFee: Number(booking.convenience_fee),
    totalAmount: Number(booking.total_amount),
    currency: booking.currency.trim(),
    expiresAt: booking.expires_at,
    createdAt: booking.created_at,
  };
}

function serializeBookingDetail(row) {
  return {
    id: row.id,
    bookingCode: row.booking_code,
    status: row.status,
    customerName: row.customer_name,
    movieTitle: row.movie_title,
    movieSlug: row.movie_slug,
    startsAt: row.starts_at,
    theatre: {
      name: row.theatre_name,
      address: row.theatre_address,
      city: row.city,
      screen: row.screen_name,
    },
    seats: row.seats,
    subtotal: Number(row.subtotal),
    convenienceFee: Number(row.convenience_fee),
    totalAmount: Number(row.total_amount),
    currency: row.currency.trim(),
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    paymentStatus: row.payment_status,
    paymentTestMode: row.payment_test_mode,
  };
}
