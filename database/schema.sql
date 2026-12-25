CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(120) NOT NULL,
  email varchar(254) NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'customer'
    CHECK (role IN ('customer', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_unique
  ON users (lower(email));

CREATE TABLE IF NOT EXISTS user_sessions (
  sid varchar NOT NULL PRIMARY KEY,
  sess json NOT NULL,
  expire timestamp(6) NOT NULL
);

CREATE INDEX IF NOT EXISTS user_sessions_expire_idx
  ON user_sessions (expire);

CREATE TABLE IF NOT EXISTS movies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug varchar(120) NOT NULL UNIQUE,
  title varchar(180) NOT NULL,
  synopsis text NOT NULL,
  genres text[] NOT NULL CHECK (cardinality(genres) > 0),
  runtime_minutes smallint NOT NULL CHECK (runtime_minutes > 0),
  language varchar(80) NOT NULL,
  release_date date NOT NULL,
  age_rating varchar(20) NOT NULL,
  rating numeric(3, 1) CHECK (rating IS NULL OR rating BETWEEN 0 AND 10),
  status text NOT NULL CHECK (status IN ('now-showing', 'upcoming')),
  poster_url text NOT NULL,
  backdrop_url text NOT NULL,
  director varchar(160) NOT NULL,
  cast_members text[] NOT NULL DEFAULT '{}',
  trailer_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS movies_status_release_date_idx
  ON movies (status, release_date);
CREATE INDEX IF NOT EXISTS movies_genres_gin_idx
  ON movies USING gin (genres);

CREATE TABLE IF NOT EXISTS theatres (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(180) NOT NULL,
  address text NOT NULL,
  city varchar(120) NOT NULL,
  phone varchar(40),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (name, city)
);

CREATE TABLE IF NOT EXISTS screens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  theatre_id uuid NOT NULL REFERENCES theatres(id) ON DELETE CASCADE,
  name varchar(100) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (theatre_id, name),
  UNIQUE (id, theatre_id)
);

CREATE TABLE IF NOT EXISTS seats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  screen_id uuid NOT NULL REFERENCES screens(id) ON DELETE CASCADE,
  row_label varchar(8) NOT NULL,
  seat_number smallint NOT NULL CHECK (seat_number > 0),
  category text NOT NULL CHECK (category IN ('regular', 'premium', 'recliner')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (screen_id, row_label, seat_number),
  UNIQUE (id, screen_id)
);

CREATE TABLE IF NOT EXISTS shows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  movie_id uuid NOT NULL REFERENCES movies(id) ON DELETE RESTRICT,
  screen_id uuid NOT NULL REFERENCES screens(id) ON DELETE RESTRICT,
  starts_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('scheduled', 'cancelled')),
  regular_price numeric(10, 2) NOT NULL CHECK (regular_price >= 0),
  premium_price numeric(10, 2) NOT NULL CHECK (premium_price >= 0),
  recliner_price numeric(10, 2) NOT NULL CHECK (recliner_price >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (screen_id, starts_at),
  UNIQUE (id, screen_id)
);

CREATE INDEX IF NOT EXISTS shows_movie_starts_at_idx
  ON shows (movie_id, starts_at);

CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code varchar(32) NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  show_id uuid NOT NULL REFERENCES shows(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'confirmed', 'cancelled', 'expired')),
  subtotal numeric(10, 2) NOT NULL CHECK (subtotal >= 0),
  convenience_fee numeric(10, 2) NOT NULL DEFAULT 0
    CHECK (convenience_fee >= 0),
  total_amount numeric(10, 2) NOT NULL CHECK (total_amount >= 0),
  currency char(3) NOT NULL DEFAULT 'USD',
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (total_amount = subtotal + convenience_fee),
  UNIQUE (id, show_id)
);

CREATE INDEX IF NOT EXISTS bookings_user_created_at_idx
  ON bookings (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS show_seats (
  show_id uuid NOT NULL,
  seat_id uuid NOT NULL,
  screen_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'available'
    CHECK (status IN ('available', 'reserved', 'booked')),
  booking_id uuid,
  reserved_until timestamptz,
  PRIMARY KEY (show_id, seat_id),
  FOREIGN KEY (show_id, screen_id)
    REFERENCES shows(id, screen_id) ON DELETE CASCADE,
  FOREIGN KEY (seat_id, screen_id)
    REFERENCES seats(id, screen_id) ON DELETE RESTRICT,
  FOREIGN KEY (booking_id, show_id)
    REFERENCES bookings(id, show_id) ON DELETE RESTRICT,
  CHECK (
    (status = 'available' AND booking_id IS NULL AND reserved_until IS NULL)
    OR (status = 'reserved' AND booking_id IS NOT NULL AND reserved_until IS NOT NULL)
    OR (status = 'booked' AND booking_id IS NOT NULL AND reserved_until IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS show_seats_booking_id_idx
  ON show_seats (booking_id);

CREATE TABLE IF NOT EXISTS booking_seats (
  booking_id uuid NOT NULL,
  show_id uuid NOT NULL,
  seat_id uuid NOT NULL,
  seat_price numeric(10, 2) NOT NULL CHECK (seat_price >= 0),
  PRIMARY KEY (booking_id, seat_id),
  FOREIGN KEY (booking_id, show_id)
    REFERENCES bookings(id, show_id) ON DELETE RESTRICT,
  FOREIGN KEY (show_id, seat_id)
    REFERENCES show_seats(show_id, seat_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
  amount numeric(10, 2) NOT NULL CHECK (amount >= 0),
  currency char(3) NOT NULL DEFAULT 'USD',
  status text NOT NULL CHECK (status IN ('pending', 'succeeded', 'failed', 'refunded')),
  provider varchar(80) NOT NULL DEFAULT 'simulated',
  provider_reference varchar(160) UNIQUE,
  test_mode boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS payments_booking_created_at_idx
  ON payments (booking_id, created_at DESC);

