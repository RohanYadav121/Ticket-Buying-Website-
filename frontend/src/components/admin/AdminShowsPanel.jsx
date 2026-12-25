import { useEffect, useMemo, useState } from "react";
import { getAdminShowSeats } from "../../services/api.js";

function AdminShowsPanel({ movies, theatres, shows, onCreateShow }) {
  const screens = useMemo(
    () =>
      theatres.flatMap((theatre) =>
        theatre.screens.map((screen) => ({
          id: screen.id,
          label: `${theatre.name} · ${screen.name} · ${theatre.city}`,
        })),
      ),
    [theatres],
  );
  const [selectedShowId, setSelectedShowId] = useState(shows[0]?.id || "");
  const [seatLayout, setSeatLayout] = useState(null);
  const [seatsLoading, setSeatsLoading] = useState(false);
  const [seatsError, setSeatsError] = useState("");

  useEffect(() => {
    if (!selectedShowId) {
      setSeatLayout(null);
      return undefined;
    }

    const controller = new AbortController();
    setSeatsLoading(true);
    setSeatsError("");
    getAdminShowSeats(selectedShowId, controller.signal)
      .then((result) => setSeatLayout(result))
      .catch((error) => {
        if (error.name !== "AbortError") setSeatsError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setSeatsLoading(false);
      });

    return () => controller.abort();
  }, [selectedShowId]);

  return (
    <section className="space-y-6">
      <CreateShowForm
        movies={movies}
        onSave={onCreateShow}
        screens={screens}
      />

      <div className="grid items-start gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Showtime schedule</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Prices are set per seat category and copied into the show inventory.
              </p>
            </div>
            <span className="rounded-full border border-white/10 px-2.5 py-1 text-xs text-zinc-400">
              {shows.length} shows
            </span>
          </div>
          {shows.length === 0 ? (
            <p className="mt-6 text-sm text-zinc-500">No shows have been scheduled.</p>
          ) : (
            <ul className="mt-5 divide-y divide-white/[0.07]">
              {shows.map((show) => (
                <li className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0" key={show.id}>
                  <div>
                    <h3 className="font-semibold text-white">{show.movie_title}</h3>
                    <p className="mt-1 text-sm text-zinc-400">
                      {show.theatre_name} · {show.screen_name} · {show.city}
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      {formatDate(show.starts_at)} · {show.available_seats} available ·{" "}
                      {show.reserved_seats} held · {show.booked_seats} booked
                    </p>
                  </div>
                  <button
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                      selectedShowId === show.id
                        ? "border-rose-300/30 bg-rose-300/[0.08] text-rose-100"
                        : "border-white/10 text-zinc-300 hover:border-white/25"
                    }`}
                    onClick={() => setSelectedShowId(show.id)}
                    type="button"
                  >
                    Inspect seats
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <SeatInventory
          error={seatsError}
          layout={seatLayout}
          loading={seatsLoading}
          onShowChange={setSelectedShowId}
          selectedShowId={selectedShowId}
          shows={shows}
        />
      </div>
    </section>
  );
}

function CreateShowForm({ movies, screens, onSave }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    movieId: movies[0]?.id || "",
    screenId: screens[0]?.id || "",
    startsAt: "",
    regularPrice: "400",
    premiumPrice: "600",
    reclinerPrice: "900",
  });

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      const saved = await onSave({
        movieId: form.movieId,
        screenId: form.screenId,
        startsAt: new Date(form.startsAt).toISOString(),
        regularPrice: Number(form.regularPrice),
        premiumPrice: Number(form.premiumPrice),
        reclinerPrice: Number(form.reclinerPrice),
      });
      if (saved) setForm((current) => ({ ...current, startsAt: "" }));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6" onSubmit={submit}>
      <div>
        <h2 className="text-xl font-semibold">Schedule a showtime</h2>
        <p className="mt-1 text-sm text-zinc-500">
          A show creates one inventory row for every seat in the chosen screen.
        </p>
      </div>
      {movies.length === 0 || screens.length === 0 ? (
        <p className="mt-5 text-sm text-amber-100">
          Add at least one movie and a screen with seats before scheduling a show.
        </p>
      ) : (
        <>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label>
              <span className="text-xs font-medium text-zinc-300">Movie</span>
              <select className={inputClass} name="movieId" onChange={update} required value={form.movieId}>
                {movies.map((movie) => <option key={movie.id} value={movie.id}>{movie.title}</option>)}
              </select>
            </label>
            <label>
              <span className="text-xs font-medium text-zinc-300">Cinema screen</span>
              <select className={inputClass} name="screenId" onChange={update} required value={form.screenId}>
                {screens.map((screen) => <option key={screen.id} value={screen.id}>{screen.label}</option>)}
              </select>
            </label>
            <Field label="Show date and time (your local timezone)" name="startsAt" onChange={update} required type="datetime-local" value={form.startsAt} />
            <div className="grid grid-cols-3 gap-3">
              <Field label="Regular NPR" min="0" name="regularPrice" onChange={update} required type="number" value={form.regularPrice} />
              <Field label="Premium NPR" min="0" name="premiumPrice" onChange={update} required type="number" value={form.premiumPrice} />
              <Field label="Recliner NPR" min="0" name="reclinerPrice" onChange={update} required type="number" value={form.reclinerPrice} />
            </div>
          </div>
          <button className="mt-5 rounded-xl bg-rose-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-400 disabled:opacity-50" disabled={saving} type="submit">
            {saving ? "Scheduling…" : "Create showtime"}
          </button>
        </>
      )}
    </form>
  );
}

function SeatInventory({ error, layout, loading, onShowChange, selectedShowId, shows }) {
  const counts = (layout?.seats || []).reduce(
    (total, seat) => ({ ...total, [seat.status]: total[seat.status] + 1 }),
    { available: 0, reserved: 0, booked: 0 },
  );

  return (
    <section className="rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 sm:p-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.17em] text-rose-300">
          Inventory inspector
        </p>
        <h2 className="mt-2 text-xl font-semibold">Show seats</h2>
      </div>
      <label className="mt-4 block">
        <span className="text-xs font-medium text-zinc-300">Choose a show</span>
        <select
          className={inputClass}
          onChange={(event) => onShowChange(event.target.value)}
          value={selectedShowId}
        >
          {shows.map((show) => (
            <option key={show.id} value={show.id}>
              {show.movie_title} · {formatDate(show.starts_at)}
            </option>
          ))}
        </select>
      </label>
      {loading ? (
        <p className="mt-5 text-sm text-zinc-400" role="status">Loading seat inventory…</p>
      ) : error ? (
        <p className="mt-5 text-sm text-rose-200" role="alert">{error}</p>
      ) : layout ? (
        <>
          <p className="mt-4 text-sm text-zinc-300">
            {layout.show.movieTitle} · {layout.show.theatreName}, {layout.show.city}
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <StatusCount label="Available" value={counts.available} />
            <StatusCount label="Held" value={counts.reserved} />
            <StatusCount label="Booked" value={counts.booked} />
          </div>
          <div className="mt-5 max-h-[28rem] overflow-auto rounded-xl border border-white/[0.07] p-3">
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {layout.seats.map((seat) => (
                <li
                  className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                    seat.status === "booked"
                      ? "border-rose-300/15 bg-rose-300/[0.05]"
                      : seat.status === "reserved"
                        ? "border-amber-300/15 bg-amber-300/[0.05]"
                        : "border-emerald-300/10 bg-emerald-300/[0.025]"
                  }`}
                  key={seat.label}
                >
                  <span className="font-semibold text-zinc-200">
                    {seat.label} <span className="font-normal capitalize text-zinc-500">{seat.category}</span>
                  </span>
                  <span className="capitalize text-zinc-400">{seat.status}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-3 text-xs leading-5 text-zinc-500">
            Availability changes through customer reservations, test payments,
            and the expiry worker. Booked seats are not manually overwritten.
          </p>
        </>
      ) : (
        <p className="mt-5 text-sm text-zinc-500">Create a show to inspect its seat inventory.</p>
      )}
    </section>
  );
}

function StatusCount({ label, value }) {
  return (
    <span className="rounded-full border border-white/10 px-2.5 py-1 text-zinc-300">
      {label}: {value}
    </span>
  );
}

function Field({ label, ...props }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-zinc-300">{label}</span>
      <input className={inputClass} {...props} />
    </label>
  );
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kathmandu",
  }).format(new Date(value));
}

const inputClass =
  "mt-1.5 w-full rounded-xl border border-white/10 bg-[#0b0b0e] px-3 py-2.5 text-sm text-white outline-none transition focus:border-rose-400/50";

export default AdminShowsPanel;
