import { queryDatabase } from "../db/pool.js";

const movieColumns = `
  id, slug, title, synopsis, genres, runtime_minutes, language, release_date,
  age_rating, rating, status, poster_url, backdrop_url, director, cast_members,
  trailer_url
`;

export async function findMovies({ search, genre, status }) {
  const conditions = [];
  const values = [];

  if (search) {
    values.push(`%${search}%`);
    const parameter = `$${values.length}`;
    conditions.push(
      `(title ILIKE ${parameter} OR synopsis ILIKE ${parameter} OR language ILIKE ${parameter})`,
    );
  }

  if (genre) {
    values.push(genre);
    conditions.push(`$${values.length} = ANY(genres)`);
  }

  if (status) {
    values.push(status);
    conditions.push(`status = $${values.length}`);
  }

  const whereClause = conditions.length
    ? `WHERE ${conditions.join(" AND ")}`
    : "";
  const result = await queryDatabase(
    `SELECT ${movieColumns}
     FROM movies
     ${whereClause}
     ORDER BY CASE WHEN status = 'now-showing' THEN 0 ELSE 1 END,
              release_date ASC, title ASC`,
    values,
  );

  return result.rows;
}

export async function findMovieBySlug(slug) {
  const result = await queryDatabase(
    `SELECT ${movieColumns}
     FROM movies
     WHERE slug = $1`,
    [slug],
  );

  return result.rows[0] ?? null;
}
