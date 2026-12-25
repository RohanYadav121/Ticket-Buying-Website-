# ReelTime — Movie Ticket Booking

ReelTime is a college project for discovering movies and booking cinema tickets.
It is being built in small phases so each part can be understood and tested
before the next one is added. Payments in this project will be simulated test
payments; the project will not charge real money.

## Technologies

- **React** builds the interactive pages from reusable components.
- **Vite** runs the frontend development server and creates production builds.
- **Tailwind CSS** provides utility classes for responsive styling.
- **Node.js and Express** provide the backend HTTP API.
- **PostgreSQL** stores application data.
- **Authentication** uses hashed passwords and PostgreSQL-backed sessions.
- **Payments** are simulated test payments only; no real money is charged.
- **qrcode** creates a scannable ticket QR: local previews contain readable
  details; deployed tickets link to the public ticket page.
- **jsPDF** creates a downloadable ticket PDF in the browser.
- **Multer** accepts small administrator poster uploads; the backend validates
  their file signatures before storing them locally in development or in
  Cloudinary in production.

## Project structure

```text
frontend/
  src/
    App.jsx              Client-side routes and shared page layout
    components/          Reusable navigation, movie cards, filters, and headings
      admin/             Movie, cinema, showtime, seat, and records panels
    pages/
      HomePage.jsx       Promotional homepage
      MoviesPage.jsx     Searchable and filterable movie catalogue
      MovieDetailsPage.jsx Details, cast, and crew for one movie
      BookingPage.jsx    City, theatre, showtime, and seat selection
      CheckoutPage.jsx  Reservation summary and simulated payment
    utils/
      ticket.js          Generates the QR image for a confirmed booking
      ticketPdf.js       Builds the downloadable PDF ticket
    services/api.js       Frontend HTTP requests and response validation
    auth/AuthContext.jsx  Shared sign-in state and API actions
    pages/AuthPage.jsx    Registration and sign-in forms
    pages/AccountPage.jsx Profile and private booking history
    pages/AdminPage.jsx  Role-protected administrator dashboard
    main.jsx             Browser entry point
    index.css            Global styles and Tailwind directives
  index.html             HTML page Vite loads
  vite.config.js         Registers the React plugin with Vite
  tailwind.config.js     Tailwind file scanning and theme settings
  postcss.config.js      CSS processing configuration
  test/ticket.test.js    QR and PDF ticket tests
backend/
  src/
    app.js                Express routes, CORS, and error responses
    server.js             Starts the API server
    controllers/           Request validation and response formatting
    db/pool.js             PostgreSQL connection pool
    db/session.js          PostgreSQL-backed HTTP session configuration
    middleware/            Authentication and same-origin checks
    middleware/requireAdmin.js Administrator role authorization
    models/authModel.js    User and booking-history queries
    models/movieModel.js   Parameterized movie database queries
    models/showModel.js    City, showtime, and seat availability queries
    models/bookingModel.js Seat holds, transactional checkout, and payment state
    models/adminModel.js  Admin queries and transactional screen/show creation
    services/bookingExpiryWorker.js Releases expired seat holds
    services/posterStorage.js Validated local and Cloudinary poster storage
    controllers/adminController.js Validates administrator operations
    routes/                Authentication, movie, show, and booking API routes
    routes/adminRoutes.js  Role-protected administration API
  uploads/                 Local poster uploads; ignored by Git
  .env.example           Names of server settings (copy to .env)
render.yaml
database/
  schema.sql              PostgreSQL tables, relationships, and constraints
  seed.sql                Fictional sample movie records
README.md
```

## Requirements

- Node.js 20 or newer with npm
- PostgreSQL 14 or newer

## Installation

Install each application's dependencies in its own folder:

```powershell
cd frontend
npm.cmd install
cd ..\backend
npm.cmd install
```

## Run the project

Open two terminals from the project root.

Terminal 1 — backend:

```powershell
cd backend
Copy-Item .env.example .env
# Edit .env and set DATABASE_URL before loading movie data.
npm.cmd run dev
```

The liveness check is at `http://localhost:3000/api/health`; the database
connection check is at `http://localhost:3000/api/health/database`.

Terminal 2 — frontend:

```powershell
cd frontend
Copy-Item .env.example .env
npm.cmd run dev
```

Open the Vite URL (normally `http://localhost:5173`). Movie search and filters
are sent to the API, which reads the results from PostgreSQL.

Run the focused QR/PDF checks from `frontend` with:

```powershell
npm.cmd test
```

## Database setup

Create the empty database and add its tables and sample movies from the project
root:

```powershell
psql -U postgres -d reeltime -f .\database\schema.sql
psql -U postgres -d reeltime -f .\database\seed.sql
```

For a clean local setup, create a restricted application login instead of
running the backend as PostgreSQL's `postgres` superuser:

```powershell
psql -U postgres -d reeltime
```

In the `psql` prompt, create the application role and grant access to the
project tables:

```sql
CREATE ROLE reeltime_app LOGIN;
\password reeltime_app
GRANT CONNECT ON DATABASE reeltime TO reeltime_app;
GRANT USAGE ON SCHEMA public TO reeltime_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO reeltime_app;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO reeltime_app;
\q
```

Copy `backend/.env.example` to `backend/.env`, then put the application role's
password in `DATABASE_URL` (not the PostgreSQL administrator password). For
example:
`postgresql://reeltime_app:<your-app-password>@localhost:5432/reeltime`.
Generate a fresh session secret (do not use the example placeholder) with
`node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`
and put the result in `SESSION_SECRET`.
Do not share or commit your `.env` file. The default frontend API address is
`http://localhost:3000/api`; set `VITE_API_BASE_URL` in `frontend/.env` only if
your API runs at a different address. Set `PUBLIC_BACKEND_URL` in
`backend/.env` if the frontend must load poster images from a different public
backend URL; its local default is `http://localhost:3000`.

## How the main files fit together

- `frontend/src/main.jsx` mounts the React application into the `root` element
  in `frontend/index.html`.
- `frontend/src/App.jsx` maps browser paths to the home, movie listing, and
  movie-details pages. `MovieBrowser` reuses search and filtering on the home
  and listing pages; selecting a card opens `/movies/<movie-id>`.
- `frontend/src/services/api.js` sends the browser’s search, genre, status, and
  movie-detail requests to Express and displays request errors explicitly.
- `frontend/src/index.css` loads Tailwind and sets a few global browser styles.
- `backend/src/routes/movieRoutes.js` connects movie URLs to controller
  functions. The controller validates filters and formats results; the model
  uses parameterized SQL so text typed into search is treated as data.
- `backend/src/db/pool.js` reuses PostgreSQL connections rather than opening a
  new one for every query.
- `database/schema.sql` defines users, movies, theatres, screens, seats, shows,
  bookings, show-seat inventory, booking seats, and payments. The unique
  `(show_id, seat_id)` inventory key plus transactional row locks prevent two
  customers from reserving the same seat.
- `database/seed.sql` inserts fictional example movies. It does not create user
  accounts or passwords.
- `backend/src/db/session.js` uses a PostgreSQL-backed, HTTP-only session cookie.
  Login creates a new session ID; logout invalidates that session in the store.
- `backend/src/controllers/authController.js` validates account data, hashes
  passwords with bcrypt, and only returns safe public user fields.
- `backend/src/middleware/requireAuth.js` checks the session and attaches the
  authenticated database user to protected profile/history requests.
- `backend/src/models/bookingModel.js` creates pending bookings, calculates
  prices from database show/seat data, locks inventory rows, and commits seat
  state and payment changes together.
- `backend/src/services/bookingExpiryWorker.js` checks every 15 seconds for
  pending bookings whose ten-minute hold ended, then frees their seats.
- `frontend/src/pages/CheckoutPage.jsx` shows the reservation, countdown, and
  clearly labeled test-payment success/failure buttons.
- `frontend/src/utils/ticket.js` makes a phone-scannable QR. In a local
  `localhost` preview it encodes readable ticket details (movie, ticket holder,
  seats, venue, time, and total); on a deployed site it encodes a web link to
  the public ticket page.
- `frontend/src/utils/ticketPdf.js` lays out the confirmed booking details and
  QR image as an A5 PDF that the user can download.
- `/tickets/:bookingId` reopens a booking securely; the account history links to
  it so a customer can download a ticket again later.
- `/ticket/:bookingCode` is the public page opened by a deployed QR scan. The API
  looks up only a confirmed booking with a successful payment and returns its
  movie, ticket holder name, seats, cinema, showtime, and total. Anyone who has
  the QR can see these ticket details, so the QR should be treated like the
  ticket itself.
- `backend/src/middleware/requireAdmin.js` adds a second authorization check
  after sign-in. Hiding the dashboard link in React is only a convenience; the
  API independently rejects non-admin users.
- `backend/src/services/posterStorage.js` accepts only supported image formats,
  checks the file signature, assigns a random filename, and limits uploads to
  five megabytes. `backend/uploads/` is deliberately not committed to Git.

## Movie API

- `GET /api/movies` lists films. Optional query parameters: `q`, `genre`, and
  `status` (`now-showing` or `upcoming`).
- `GET /api/movies/:slug` returns one movie and its details.
- `GET /api/cities` lists cities with future scheduled shows.
- `GET /api/movies/:slug/shows?city=Kathmandu&date=YYYY-MM-DD` lists matching
  future shows and their cinema and ticket prices.
- `GET /api/shows/:showId/seats` returns the screen's seat categories, prices,
  and current availability.
- `POST /api/auth/register` creates an account and signs it in.
- `POST /api/auth/login` starts a session; `POST /api/auth/logout` ends it.
- `GET /api/auth/me` returns the signed-in user's safe profile.
- `PATCH /api/auth/me` updates the signed-in user's profile name.
- `GET /api/auth/me/bookings` returns only that signed-in user's booking history.
- `POST /api/bookings` holds 1–8 currently available seats for ten minutes.
- `GET /api/bookings/:bookingId` returns a booking only to its owner.
- `POST /api/bookings/:bookingId/test-payment` accepts a test outcome of
  `success` or `failure`. It never contacts a payment provider or charges money.
- `GET /api/tickets/:bookingCode` returns minimal details for a confirmed,
  successfully paid ticket. The random booking code is a shareable ticket link;
  anyone with it can see the ticket holder's name and seat details.
- `GET /api/health` checks that Express is running.
- `GET /api/health/database` checks that Express can query PostgreSQL.
- Admin routes under `/api/admin` require a signed-in user with the `admin`
  role. They include dashboard statistics; movie CRUD and poster uploads;
  theatre/screen management; show creation and seat inspection; and booking
  and user lists.

If PostgreSQL is not configured, movie requests return a clear service error;
the application does not silently substitute hardcoded data.

## Authentication

Phase 5 adds registration, sign-in/out, a protected `/account` page, profile
name updates, and user-scoped booking history. Registration requires a valid
email and a password of at least 12 characters. Password hashes are stored in
the database; plaintext passwords are never saved. Login is rate limited, and
the session identifier is kept in an HTTP-only cookie rather than browser
storage.

The local `backend/.env` must contain a random `SESSION_SECRET` of at least 32
characters. Keep `.env` private and never paste its database URL or secrets into
chat or commit it. The example file only shows placeholders.

## Administrator dashboard

The admin dashboard is at `/admin`, and administrators use the same sign-in
page as customers. New public registrations always receive the `customer` role;
there is no public “make me an admin” endpoint. To promote your own account,
first register normally, then connect to PostgreSQL as the database owner and
run this command with the email you used:

```powershell
psql -U postgres -d reeltime -c "UPDATE users SET role = 'admin' WHERE lower(email) = lower('your-email@example.com');"
```

Sign out and sign back in to refresh the role shown in the browser. The
dashboard and every `/api/admin` endpoint check the role on the server. Admins
can add/edit/delete movies, upload poster images, manage theatres and screens,
schedule shows with category prices, inspect seat inventory, and view booking
and registered-user records and statistics. Images must be JPEG, PNG, or WebP
and no larger than 5 MB. In local development, uploads are saved under
`backend/uploads/`; in production they use Cloudinary so they survive API
restarts and redeploys.

## Deploying the website

The project is prepared for this deployment layout:

- **Netlify** hosts the React/Vite website.
- **Render** runs the Express API using the root `render.yaml` blueprint.
- **Neon** hosts PostgreSQL.
- **Cloudinary** stores uploaded posters durably.

Netlify is the website host, not a database or a persistent server for this
Express API. The Netlify configuration sends `/api/*` requests through to the
Render service, so browser login cookies stay on the Netlify site origin rather
than relying on third-party cookies. Update the Render target in `netlify.toml`
if Render assigns your API a different hostname.

### 1. Put the project in a GitHub repository

Create a private or public GitHub repository and push this project. Do not
include `backend/.env`, database passwords, session secrets, or Cloudinary
credentials. `.gitignore` excludes environment files and local poster uploads.

### 2. Create and seed the hosted PostgreSQL database

Create a Neon PostgreSQL project. In its SQL editor, run the contents of
`database/schema.sql`, then `database/seed.sql`. Create a separate application
role in Neon, then grant it access to the project tables in the SQL editor
(replace the role name if you choose another):

```sql
-- Replace neondb if your Neon database has a different name.
GRANT CONNECT ON DATABASE neondb TO reeltime_app;
GRANT USAGE ON SCHEMA public TO reeltime_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO reeltime_app;
```

Use the Neon connection string for that restricted role as the Render
`DATABASE_URL`; keep SSL enabled as provided by Neon.

### 3. Create Cloudinary credentials

Create a Cloudinary account and copy its cloud name, API key, and API secret
from its dashboard. Keep the API secret private; do not put these values in
frontend variables or commit them.

### 4. Deploy the API on Render

In Render, create a Blueprint from the GitHub repository and select `render.yaml`.
Set the prompted environment variables in Render's private environment form:

- `DATABASE_URL`: the Neon connection URL for the restricted application user.
- `SESSION_SECRET`: a new random value of at least 32 characters. Generate one
  locally with `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`.
- `FRONTEND_URL`: the exact Netlify site origin, such as
  `https://your-site-name.netlify.app` (no trailing slash).
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and
  `CLOUDINARY_API_SECRET`: values from Cloudinary.

The Render service's health check is `/api/health/database`. Wait until Render
reports the service healthy before testing the website.

### 5. Deploy the frontend on Netlify

Import the same GitHub repository into Netlify. Netlify reads `netlify.toml`:
the build directory is `frontend`, the command is `npm run build`, and the
published directory is `frontend/dist`. It also rewrites browser `/api/*`
requests to `https://reeltime-api.onrender.com/api/*` and sends client-side
routes back to `index.html`.

If Render gave the API a different hostname, update the proxy target in
`netlify.toml` and push the change. Set `FRONTEND_URL` on Render to the final
Netlify site origin, wait for the API to redeploy, then redeploy the Netlify
site. The frontend build uses `/api` on the same origin; do not put a private
database, session, or Cloudinary secret in a `VITE_*` setting.

### 6. Verify and create your first administrator

Open `https://your-render-service.onrender.com/api/health/database` and confirm
the database reports `connected`. Then open the Netlify website, register a
normal account, and use Neon's SQL editor to promote just that account:

```sql
UPDATE users
SET role = 'admin'
WHERE lower(email) = lower('your-email@example.com');
```

Sign out and back in, then open `/admin`. Test movie search, registration/login,
a test booking, the downloadable ticket, and admin poster upload. Payments
remain simulated; this deployment does not charge money. Render's free service
may sleep when idle, so its first request after a pause can take longer.
If you migrate a movie whose poster URL points to a local `/uploads/` file from
your computer, upload that poster again in the deployed admin dashboard; only
public poster URLs and the database rows are portable from the local setup.

Show seat status is intentionally read-only in the dashboard: PostgreSQL
transactions, payment outcomes, and the expiry worker manage `available`,
`reserved`, and `booked` states. This prevents a manual admin click from
overriding a confirmed customer booking. A screen layout can be configured
before shows are scheduled; the show-creation transaction then creates an
inventory record for each seat.

## Showtimes, seat selection, and checkout

The sample seed creates cinemas in Kathmandu, Lalitpur, and Pokhara, screens
with regular, premium, and recliner seats, and future showtimes. The booking
page loads cities, cinemas, schedules, and seat status from the API. A signed-in
customer can select up to eight seats and continue to checkout.

When checkout starts, the API checks that the show is still upcoming, locks the
requested seat-inventory rows, verifies they are all available, and calculates
the prices from PostgreSQL. In one transaction it saves a pending booking,
stores its seat-price rows, and marks the seats reserved for ten minutes. If a
second customer requests the same seat, PostgreSQL makes that request wait for
the first transaction; it then sees the seat is no longer available and the API
returns a conflict instead of creating a duplicate reservation.

The convenience fee is NPR 30 per booking. The checkout page shows this fee and
the server-calculated total. Its success/failure controls are for testing only:
a successful test payment confirms the booking and marks the seats booked; a
failed test payment cancels the booking and makes the seats available again.
If the customer does not complete payment, a backend worker expires the hold
and releases those seats. No card or real payment service is involved.

In beginner terms, `BookingPage.jsx` sends the chosen show and seat IDs to the
API. `bookingRoutes.js` requires a signed-in session and routes the request to
`bookingController.js`, which validates the input. `bookingModel.js` owns the
database transaction, so the browser cannot choose its own price or override
seat availability. The checkout page then retrieves the booking using its ID;
the model also checks the signed-in user's ID, so another account cannot read
or pay for that booking.

## Development phases

Phases 1–10 (project setup, homepage and movie pages, PostgreSQL API,
authentication, showtime/seat selection, transactional reservations, simulated
checkout, downloadable QR tickets, the protected admin dashboard, and final
testing/improvements) are implemented and verified.
