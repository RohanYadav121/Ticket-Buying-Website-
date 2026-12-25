import { useEffect, useState } from "react";
import {
  createAdminMovie,
  createAdminScreen,
  createAdminShow,
  createAdminTheatre,
  deleteAdminMovie,
  deleteAdminScreen,
  deleteAdminTheatre,
  getAdminBookings,
  getAdminMovies,
  getAdminOverview,
  getAdminShows,
  getAdminTheatres,
  getAdminUsers,
  updateAdminMovie,
  updateAdminScreen,
  updateAdminTheatre,
} from "../services/api.js";
import AdminMoviesPanel from "../components/admin/AdminMoviesPanel.jsx";
import AdminRecordsPanel from "../components/admin/AdminRecordsPanel.jsx";
import AdminShowsPanel from "../components/admin/AdminShowsPanel.jsx";
import AdminVenuesPanel from "../components/admin/AdminVenuesPanel.jsx";

const sections = [
  { id: "overview", label: "Overview" },
  { id: "movies", label: "Movies" },
  { id: "venues", label: "Cinemas & screens" },
  { id: "shows", label: "Showtimes & seats" },
  { id: "bookings", label: "Bookings" },
  { id: "users", label: "Users" },
];

function AdminPage() {
  const [activeSection, setActiveSection] = useState("overview");
  const [dashboard, setDashboard] = useState(null);
  const [movies, setMovies] = useState([]);
  const [theatres, setTheatres] = useState([]);
  const [shows, setShows] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");

    Promise.all([
      getAdminOverview(controller.signal),
      getAdminMovies(controller.signal),
      getAdminTheatres(controller.signal),
      getAdminShows(controller.signal),
      getAdminBookings(controller.signal),
      getAdminUsers(controller.signal),
    ])
      .then(([overview, movieList, theatreList, showList, bookingList, userList]) => {
        if (controller.signal.aborted) return;
        setDashboard(overview.stats);
        setMovies(movieList.movies);
        setTheatres(theatreList.theatres);
        setShows(showList.shows);
        setBookings(bookingList.bookings);
        setUsers(userList.users);
      })
      .catch((error) => {
        if (error.name !== "AbortError") setLoadError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  async function performAction(action, successMessage) {
    setActionError("");
    setActionMessage("");
    try {
      await action();
      setActionMessage(successMessage);
      setReloadKey((key) => key + 1);
      return true;
    } catch (error) {
      setActionError(error.message);
      return false;
    }
  }

  const panelActions = {
    createMovie: (formData) =>
      performAction(() => createAdminMovie(formData), "Movie added to the catalogue."),
    updateMovie: (movieId, formData) =>
      performAction(() => updateAdminMovie(movieId, formData), "Movie details saved."),
    deleteMovie: (movieId) =>
      performAction(() => deleteAdminMovie(movieId), "Movie deleted."),
    createTheatre: (theatre) =>
      performAction(() => createAdminTheatre(theatre), "Theatre added."),
    updateTheatre: (theatreId, theatre) =>
      performAction(() => updateAdminTheatre(theatreId, theatre), "Theatre details saved."),
    deleteTheatre: (theatreId) =>
      performAction(() => deleteAdminTheatre(theatreId), "Theatre deleted."),
    createScreen: (screen) =>
      performAction(() => createAdminScreen(screen), "Screen and its seats created."),
    updateScreen: (screenId, screen) =>
      performAction(() => updateAdminScreen(screenId, screen), "Screen name saved."),
    deleteScreen: (screenId) =>
      performAction(() => deleteAdminScreen(screenId), "Screen deleted."),
    createShow: (show) =>
      performAction(() => createAdminShow(show), "Showtime and seat inventory created."),
  };

  return (
    <main className="mx-auto min-h-[75vh] max-w-7xl px-5 pb-24 pt-36 sm:px-8 lg:px-12">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-300">
            ReelTime operations
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-[-0.045em]">
            Admin dashboard
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Manage the catalogue, cinemas, schedules, and customer activity.
          </p>
        </div>
        <span className="rounded-full border border-emerald-300/20 bg-emerald-300/[0.06] px-3 py-1.5 text-xs font-semibold text-emerald-200">
          Admin access
        </span>
      </div>

      <nav
        aria-label="Admin sections"
        className="mt-8 flex gap-2 overflow-x-auto border-b border-white/[0.08] pb-3"
      >
        {sections.map((section) => (
          <button
            aria-current={activeSection === section.id ? "page" : undefined}
            className={`shrink-0 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
              activeSection === section.id
                ? "bg-rose-500 text-white"
                : "text-zinc-400 hover:bg-white/[0.05] hover:text-white"
            }`}
            key={section.id}
            onClick={() => {
              setActiveSection(section.id);
              setActionError("");
              setActionMessage("");
            }}
            type="button"
          >
            {section.label}
          </button>
        ))}
      </nav>

      {actionMessage && (
        <p
          className="mt-5 rounded-xl border border-emerald-300/15 bg-emerald-300/[0.05] px-4 py-3 text-sm text-emerald-100"
          role="status"
        >
          {actionMessage}
        </p>
      )}
      {actionError && (
        <p
          className="mt-5 rounded-xl border border-rose-300/15 bg-rose-300/[0.05] px-4 py-3 text-sm text-rose-100"
          role="alert"
        >
          {actionError}
        </p>
      )}

      {loading ? (
        <p className="mt-10 text-sm text-zinc-400" role="status">
          Loading administrator data…
        </p>
      ) : loadError ? (
        <div className="mt-10 rounded-2xl border border-rose-300/15 bg-rose-300/[0.04] p-6">
          <p className="text-sm text-rose-100" role="alert">{loadError}</p>
          <button
            className="mt-4 rounded-lg border border-white/15 px-4 py-2 text-sm text-white"
            onClick={() => setReloadKey((key) => key + 1)}
            type="button"
          >
            Try loading again
          </button>
        </div>
      ) : (
        <div className="mt-8">
          {activeSection === "overview" && <OverviewPanel stats={dashboard} />}
          {activeSection === "movies" && (
            <AdminMoviesPanel
              movies={movies}
              onCreate={panelActions.createMovie}
              onDelete={panelActions.deleteMovie}
              onUpdate={panelActions.updateMovie}
            />
          )}
          {activeSection === "venues" && (
            <AdminVenuesPanel
              onCreateScreen={panelActions.createScreen}
              onCreateTheatre={panelActions.createTheatre}
              onDeleteScreen={panelActions.deleteScreen}
              onDeleteTheatre={panelActions.deleteTheatre}
              onUpdateScreen={panelActions.updateScreen}
              onUpdateTheatre={panelActions.updateTheatre}
              theatres={theatres}
            />
          )}
          {activeSection === "shows" && (
            <AdminShowsPanel
              movies={movies}
              onCreateShow={panelActions.createShow}
              shows={shows}
              theatres={theatres}
            />
          )}
          {activeSection === "bookings" && (
            <AdminRecordsPanel bookings={bookings} mode="bookings" />
          )}
          {activeSection === "users" && (
            <AdminRecordsPanel mode="users" users={users} />
          )}
        </div>
      )}
    </main>
  );
}

function OverviewPanel({ stats }) {
  const cards = [
    { label: "Movies", value: stats.movies, detail: "In the catalogue" },
    { label: "Cinemas", value: stats.theatres, detail: "Across all cities" },
    { label: "Upcoming shows", value: stats.upcoming_shows, detail: "Scheduled screenings" },
    { label: "Confirmed bookings", value: stats.confirmed_bookings, detail: "Completed test payments" },
    { label: "Pending holds", value: stats.pending_bookings, detail: "Awaiting payment or expiry" },
    { label: "Registered users", value: stats.users, detail: "Customer and admin accounts" },
    { label: "Booked seats", value: stats.booked_seats, detail: "Seat inventory marked booked" },
  ];

  return (
    <section>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">At a glance</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Counts are calculated from the live PostgreSQL database.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <article
            className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5"
            key={card.label}
          >
            <p className="text-sm text-zinc-400">{card.label}</p>
            <p className="mt-3 text-3xl font-semibold tracking-tight text-white">
              {card.value.toLocaleString("en-IN")}
            </p>
            <p className="mt-2 text-xs text-zinc-500">{card.detail}</p>
          </article>
        ))}
      </div>
      <div className="mt-6 rounded-2xl border border-amber-300/15 bg-amber-300/[0.035] p-5 text-sm leading-6 text-amber-100/80">
        Seat status is controlled by the booking transactions and automatic
        expiry worker. This page lets admins inspect each show’s inventory
        without manually overriding a customer’s confirmed booking.
      </div>
    </section>
  );
}

export default AdminPage;
