INSERT INTO movies (
  slug, title, synopsis, genres, runtime_minutes, language, release_date,
  age_rating, rating, status, poster_url, backdrop_url, director, cast_members
)
VALUES
(
  'after-the-last-light', 'After the Last Light',
  'A quiet signal from the edge of space sends one pilot on a journey beyond everything she knows.',
  ARRAY['Sci-Fi', 'Drama'], 128, 'English', '2026-12-11', 'PG-13', 8.7,
  'now-showing',
  'https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?auto=format&fit=crop&w=700&h=1050&q=85',
  'https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?auto=format&fit=crop&w=1400&q=85',
  'Mara Keane', ARRAY['Iris Vale', 'Jonah Reed', 'Sana Voss']
),
(
  'crimson-meridian', 'Crimson Meridian',
  'One last mission. One city on the line. A former agent must outrun the past before sunrise.',
  ARRAY['Action', 'Thriller'], 114, 'English', '2026-12-04', '16+', 8.2,
  'now-showing',
  'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=700&h=1050&q=85',
  'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1400&q=85',
  'Theo Marlow', ARRAY['Rafe Mercer', 'Nadia Sol', 'Eli Cross']
),
(
  'the-quiet-between', 'The Quiet Between',
  'Two strangers return to the same seaside town and discover how much can change in a summer.',
  ARRAY['Drama'], 107, 'English', '2026-11-27', 'PG', 8.5,
  'now-showing',
  'https://images.unsplash.com/photo-1473116763249-2faaef81ccda?auto=format&fit=crop&w=700&h=1050&q=85',
  'https://images.unsplash.com/photo-1473116763249-2faaef81ccda?auto=format&fit=crop&w=1400&q=85',
  'June Arlen', ARRAY['Mila Hart', 'Owen Bell', 'Luca Wynn']
),
(
  'paper-moons', 'Paper Moons',
  'A curious young inventor folds a whole new world from paper, patience, and a little imagination.',
  ARRAY['Animation', 'Adventure'], 99, 'English', '2026-11-20', 'PG', 8.9,
  'now-showing',
  'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=700&h=1050&q=85',
  'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1400&q=85',
  'Parker Finch', ARRAY['Ari Wren', 'Nico Bloom', 'Remy Lake']
),
(
  'blackwater', 'Blackwater',
  'A small-town journalist follows a missing-person case to a place no one wants to remember.',
  ARRAY['Thriller', 'Drama'], 121, 'English', '2026-11-13', '16+', 7.9,
  'now-showing',
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=700&h=1050&q=85',
  'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=85',
  'Rhea Calder', ARRAY['Tess Rowan', 'Caleb North', 'Mina Grey']
),
(
  'orbit-zero-hour', 'Orbit: Zero Hour',
  'With a station drifting off course, its crew has one orbit to find a way home.',
  ARRAY['Sci-Fi', 'Action'], 132, 'English', '2026-11-06', 'PG-13', 8.4,
  'now-showing',
  'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=700&h=1050&q=85',
  'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1400&q=85',
  'Evan Sato', ARRAY['Kira Sol', 'Dev Anand', 'Leo March']
),
(
  'the-glass-kingdom', 'The Glass Kingdom',
  'A map hidden in an old music box leads a young cartographer toward a forgotten kingdom.',
  ARRAY['Adventure', 'Fantasy'], 125, 'English', '2027-01-15', 'PG-13', NULL,
  'upcoming',
  'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=700&h=1050&q=85',
  'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1400&q=85',
  'Amara Wells', ARRAY['Elowen Pike', 'Finn Alder', 'Suri Vale']
),
(
  'midnight-runway', 'Midnight Runway',
  'A night-shift air traffic controller hears a voice from a flight that vanished years ago.',
  ARRAY['Thriller', 'Mystery'], 118, 'English', '2027-01-22', '16+', NULL,
  'upcoming',
  'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=700&h=1050&q=85',
  'https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1400&q=85',
  'Rowan Chase', ARRAY['Maya Sterling', 'Noah Penn', 'Inez Cole']
),
(
  'wild-frequency', 'Wild Frequency',
  'A remote radio host picks up a mysterious broadcast that changes the lives of her listeners.',
  ARRAY['Drama', 'Adventure'], 111, 'English', '2027-01-29', 'PG', NULL,
  'upcoming',
  'https://images.unsplash.com/photo-1473116763249-2faaef81ccda?auto=format&fit=crop&w=700&h=1050&q=85',
  'https://images.unsplash.com/photo-1473116763249-2faaef81ccda?auto=format&fit=crop&w=1400&q=85',
  'Samir Bell', ARRAY['Nia Rivers', 'Jules Park', 'Arlo Quinn']
)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO theatres (name, address, city)
VALUES
  ('ReelTime Thamel', 'Tridevi Marg, Thamel', 'Kathmandu'),
  ('ReelTime City Center', 'Kamal Pokhari Road, Kathmandu', 'Kathmandu'),
  ('ReelTime Valley', 'Pulchowk Road, Lalitpur', 'Lalitpur'),
  ('ReelTime Labim', 'Pulchowk, Lalitpur', 'Lalitpur'),
  ('ReelTime Lakeside', 'Lakeside Road, Pokhara', 'Pokhara'),
  ('ReelTime Mountain View', 'Sedi Heights, Pokhara', 'Pokhara')
ON CONFLICT (name, city) DO UPDATE
SET address = EXCLUDED.address;

INSERT INTO screens (theatre_id, name)
SELECT id, 'Screen 1'
FROM theatres
WHERE name IN (
  'ReelTime Thamel',
  'ReelTime City Center',
  'ReelTime Valley',
  'ReelTime Labim',
  'ReelTime Lakeside',
  'ReelTime Mountain View'
)
ON CONFLICT (theatre_id, name) DO NOTHING;

INSERT INTO seats (screen_id, row_label, seat_number, category)
SELECT
  screen.id,
  seat_row.row_label,
  seat_number.number,
  seat_row.category
FROM screens AS screen
CROSS JOIN (
  VALUES
    ('A', 'regular'),
    ('B', 'regular'),
    ('C', 'premium'),
    ('D', 'recliner')
) AS seat_row(row_label, category)
CROSS JOIN generate_series(1, 8) AS seat_number(number)
WHERE screen.name = 'Screen 1'
ON CONFLICT (screen_id, row_label, seat_number) DO NOTHING;

WITH movies_with_slots AS (
  SELECT
    id,
    row_number() OVER (ORDER BY slug)::integer AS slot_number
  FROM movies
  WHERE status = 'now-showing'
),
show_times AS (
  SELECT *
  FROM (
    VALUES
      (1, time '10:00'),
      (2, time '12:30'),
      (3, time '15:00'),
      (4, time '17:30'),
      (5, time '20:00'),
      (6, time '22:30')
  ) AS schedule(slot_number, starts_at)
)
INSERT INTO shows (
  movie_id,
  screen_id,
  starts_at,
  regular_price,
  premium_price,
  recliner_price
)
SELECT
  movie.id,
  screen.id,
  ((CURRENT_DATE + show_day.day_offset)::timestamp + show_time.starts_at)
    AT TIME ZONE 'Asia/Kathmandu',
  450,
  650,
  900
FROM movies AS movie
JOIN movies_with_slots AS movie_slot ON movie_slot.id = movie.id
CROSS JOIN show_times AS show_time
CROSS JOIN screens AS screen
CROSS JOIN generate_series(1, 3) AS show_day(day_offset)
WHERE movie.status = 'now-showing'
  AND movie_slot.slot_number = show_time.slot_number
  AND screen.name = 'Screen 1'
  AND screen.theatre_id IN (
    SELECT id FROM theatres
    WHERE name IN (
      'ReelTime Thamel',
      'ReelTime City Center',
      'ReelTime Valley',
      'ReelTime Labim',
      'ReelTime Lakeside',
      'ReelTime Mountain View'
    )
  )
ON CONFLICT (screen_id, starts_at) DO NOTHING;

INSERT INTO show_seats (show_id, seat_id, screen_id)
SELECT show.id, seat.id, show.screen_id
FROM shows AS show
JOIN seats AS seat ON seat.screen_id = show.screen_id
WHERE show.starts_at > now()
ON CONFLICT (show_id, seat_id) DO NOTHING;
