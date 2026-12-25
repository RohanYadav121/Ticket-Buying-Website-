import { queryDatabase } from "../db/pool.js";

export async function findCitiesWithUpcomingShows() {
  const result = await queryDatabase(
    `SELECT DISTINCT theatre.city
     FROM theatres AS theatre
     JOIN screens AS screen ON screen.theatre_id = theatre.id
     JOIN shows AS show ON show.screen_id = screen.id
     WHERE show.status = 'scheduled'
       AND show.starts_at > now()
     ORDER BY theatre.city`,
  );

  return result.rows.map((row) => row.city);
}

export async function findShowsForMovie({ slug, city, date }) {
  const result = await queryDatabase(
    `SELECT
       show.id,
       show.starts_at,
       show.regular_price,
       show.premium_price,
       show.recliner_price,
       theatre.id AS theatre_id,
       theatre.name AS theatre_name,
       theatre.address AS theatre_address,
       theatre.city,
       screen.name AS screen_name,
       movie.title AS movie_title
     FROM shows AS show
     JOIN movies AS movie ON movie.id = show.movie_id
     JOIN screens AS screen ON screen.id = show.screen_id
     JOIN theatres AS theatre ON theatre.id = screen.theatre_id
     WHERE movie.slug = $1
       AND lower(theatre.city) = lower($2)
       AND show.status = 'scheduled'
       AND show.starts_at > now()
       AND show.starts_at >= (($3::date)::timestamp AT TIME ZONE 'Asia/Kathmandu')
       AND show.starts_at < ((($3::date + 1)::timestamp) AT TIME ZONE 'Asia/Kathmandu')
     ORDER BY show.starts_at`,
    [slug, city, date],
  );

  return result.rows.map((row) => ({
    id: row.id,
    movieTitle: row.movie_title,
    startsAt: row.starts_at,
    theatre: {
      id: row.theatre_id,
      name: row.theatre_name,
      address: row.theatre_address,
      city: row.city,
      screen: row.screen_name,
    },
    currency: "NPR",
    prices: {
      regular: Number(row.regular_price),
      premium: Number(row.premium_price),
      recliner: Number(row.recliner_price),
    },
  }));
}

export async function findSeatsForShow(showId) {
  const result = await queryDatabase(
    `SELECT
       show.id AS show_id,
       show.regular_price,
       show.premium_price,
       show.recliner_price,
       show.starts_at,
       theatre.name AS theatre_name,
       theatre.id AS theatre_id,
       theatre.address AS theatre_address,
       theatre.city,
       screen.name AS screen_name,
       seat.id,
       seat.row_label,
       seat.seat_number,
       seat.category,
       inventory.status
     FROM shows AS show
     JOIN screens AS screen ON screen.id = show.screen_id
     JOIN theatres AS theatre ON theatre.id = screen.theatre_id
     JOIN show_seats AS inventory ON inventory.show_id = show.id
     JOIN seats AS seat ON seat.id = inventory.seat_id
       AND seat.screen_id = inventory.screen_id
     WHERE show.id = $1
       AND show.status = 'scheduled'
       AND show.starts_at > now()
     ORDER BY seat.row_label, seat.seat_number`,
    [showId],
  );

  if (result.rows.length === 0) {
    return null;
  }

  const firstSeat = result.rows[0];
  return {
    show: {
      id: firstSeat.show_id,
      startsAt: firstSeat.starts_at,
      theatre: {
        id: firstSeat.theatre_id,
        name: firstSeat.theatre_name,
        address: firstSeat.theatre_address,
        city: firstSeat.city,
        screen: firstSeat.screen_name,
      },
    },
    currency: "NPR",
    seats: result.rows.map((row) => ({
      id: row.id,
      row: row.row_label,
      number: row.seat_number,
      category: row.category,
      status: row.status,
      price: Number(
        row.category === "regular"
          ? row.regular_price
          : row.category === "premium"
            ? row.premium_price
            : row.recliner_price,
      ),
    })),
  };
}
