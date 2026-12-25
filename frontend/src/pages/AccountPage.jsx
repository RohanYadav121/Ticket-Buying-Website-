import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { getMyBookings, updateAccountProfile } from "../services/api.js";

function AccountPage() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsError, setBookingsError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    getMyBookings(controller.signal)
      .then((result) => setBookings(result.bookings))
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setBookingsError(requestError.message);
        }
      })
      .finally(() => setBookingsLoading(false));

    return () => controller.abort();
  }, []);

  async function handleProfileSave(event) {
    event.preventDefault();
    setMessage("");
    setError("");
    setSaving(true);

    try {
      const result = await updateAccountProfile({ name });
      setUser(result.user);
      setName(result.user.name);
      setMessage("Your profile has been updated.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto min-h-[75vh] max-w-7xl px-5 pb-24 pt-36 sm:px-8 lg:px-12">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-300">
        Your ReelTime
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-[-0.045em]">
        Hello, {user.name}.
      </h1>
      <p className="mt-2 text-sm text-zinc-400">
        Manage your profile and find your booking history.
      </p>

      <div className="mt-10 grid gap-8 lg:grid-cols-[0.75fr_1.25fr]">
        <section className="h-fit rounded-2xl border border-white/[0.08] bg-white/[0.025] p-6">
          <h2 className="text-lg font-semibold">Profile</h2>
          <p className="mt-1 text-sm text-zinc-500">{user.email}</p>
          <form className="mt-6" onSubmit={handleProfileSave}>
            <label className="block" htmlFor="profile-name">
              <span className="text-sm font-medium text-zinc-200">Full name</span>
              <input
                autoComplete="name"
                className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-white outline-none transition focus:border-rose-400/50"
                id="profile-name"
                maxLength={120}
                minLength={2}
                onChange={(event) => setName(event.target.value)}
                required
                value={name}
              />
            </label>
            {message && (
              <p className="mt-3 text-sm text-emerald-300" role="status">
                {message}
              </p>
            )}
            {error && (
              <p className="mt-3 text-sm text-rose-200" role="alert">
                {error}
              </p>
            )}
            <button
              className="mt-5 rounded-lg border border-white/15 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-rose-300/50 disabled:opacity-50"
              disabled={saving}
              type="submit"
            >
              {saving ? "Saving…" : "Save profile"}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-6 sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-300">
                Your tickets
              </p>
              <h2 className="mt-2 text-2xl font-semibold">My bookings</h2>
            </div>
            <Link
              className="text-sm font-semibold text-rose-300 transition hover:text-rose-200"
              to="/movies"
            >
              Browse movies
            </Link>
          </div>
          {bookingsLoading ? (
            <p className="mt-8 text-sm text-zinc-400" role="status">
              Loading booking history…
            </p>
          ) : bookingsError ? (
            <p className="mt-8 text-sm text-rose-200" role="alert">
              {bookingsError}
            </p>
          ) : bookings.length === 0 ? (
            <p className="mt-8 rounded-xl border border-dashed border-white/10 px-5 py-10 text-center text-sm text-zinc-500">
              No bookings yet. Find a movie and book your first seats.
            </p>
          ) : (
            <ul className="mt-6 divide-y divide-white/[0.07]">
              {bookings.map((booking) => (
                <li className="py-5 first:pt-0 last:pb-0" key={booking.booking_code}>
                  <div className="flex flex-wrap justify-between gap-4">
                    <div>
                      <h3 className="font-semibold text-white">
                        {booking.movie_title}
                      </h3>
                      <p className="mt-1 text-sm text-zinc-400">
                        {booking.theatre_name}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        {booking.seats.join(", ")} ·{" "}
                        {new Date(booking.starts_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="font-semibold text-white">
                          {booking.currency} {booking.total_amount}
                        </p>
                        <p className="mt-1 text-xs capitalize text-zinc-500">
                          {booking.status}
                        </p>
                      </div>
                      <Link
                        className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-zinc-100 transition hover:border-rose-300/50 hover:text-rose-200"
                        to={`/tickets/${booking.id}`}
                      >
                        {booking.status === "confirmed" ? "View ticket" : "View booking"}
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}

export default AccountPage;
