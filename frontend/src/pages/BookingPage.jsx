import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  createBooking,
  getCities,
  getMovieBySlug,
  getMovieShows,
  getShowSeats,
} from "../services/api.js";

function BookingPage() {
  const { movieId } = useParams();
  const [movie, setMovie] = useState(null);
  const [movieLoading, setMovieLoading] = useState(true);
  const [movieError, setMovieError] = useState("");
  const [cities, setCities] = useState([]);
  const [citiesLoading, setCitiesLoading] = useState(true);
  const [citiesError, setCitiesError] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedDate, setSelectedDate] = useState(getLocalDateKey(new Date()));
  const [showtimes, setShowtimes] = useState([]);
  const [showsLoading, setShowsLoading] = useState(false);
  const [showsError, setShowsError] = useState("");
  const [selectedTheatreId, setSelectedTheatreId] = useState("");
  const [selectedShow, setSelectedShow] = useState(null);
  const [seatLayout, setSeatLayout] = useState(null);
  const [seatsLoading, setSeatsLoading] = useState(false);
  const [seatsError, setSeatsError] = useState("");
  const [selectedSeatIds, setSelectedSeatIds] = useState([]);
  const [retryCount, setRetryCount] = useState(0);
  const [reservationError, setReservationError] = useState("");
  const [reserving, setReserving] = useState(false);
  const dateOptions = useMemo(() => createDateOptions(), []);
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    setMovieLoading(true);
    setMovieError("");
    setMovie(null);

    getMovieBySlug(movieId, controller.signal)
      .then((result) => setMovie(result.movie))
      .catch((error) => {
        if (error.name !== "AbortError") setMovieError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setMovieLoading(false);
      });

    return () => controller.abort();
  }, [movieId, retryCount]);

  useEffect(() => {
    const controller = new AbortController();
    setCitiesLoading(true);
    setCitiesError("");

    getCities(controller.signal)
      .then((result) => {
        setCities(result.cities);
        setSelectedCity((current) =>
          result.cities.includes(current) ? current : (result.cities[0] ?? ""),
        );
      })
      .catch((error) => {
        if (error.name !== "AbortError") setCitiesError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setCitiesLoading(false);
      });

    return () => controller.abort();
  }, [retryCount]);

  useEffect(() => {
    if (!movie || !selectedCity) return undefined;
    const controller = new AbortController();
    setShowsLoading(true);
    setShowsError("");
    setShowtimes([]);
    setSelectedTheatreId("");
    setSelectedShow(null);
    setSelectedSeatIds([]);
    setSeatLayout(null);

    getMovieShows(movie.slug, {
      city: selectedCity,
      date: selectedDate,
      signal: controller.signal,
    })
      .then((result) => {
        setShowtimes(result.shows);
        const firstTheatreId = result.shows[0]?.theatre.id ?? "";
        setSelectedTheatreId(firstTheatreId);
      })
      .catch((error) => {
        if (error.name !== "AbortError") setShowsError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setShowsLoading(false);
      });

    return () => controller.abort();
  }, [movie, retryCount, selectedCity, selectedDate]);

  useEffect(() => {
    if (!selectedShow) return undefined;
    const controller = new AbortController();
    setSeatsLoading(true);
    setSeatsError("");
    setSelectedSeatIds([]);
    setSeatLayout(null);

    getShowSeats(selectedShow.id, controller.signal)
      .then((result) => setSeatLayout(result))
      .catch((error) => {
        if (error.name !== "AbortError") setSeatsError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setSeatsLoading(false);
      });

    return () => controller.abort();
  }, [selectedShow, retryCount]);

  const theatres = useMemo(() => {
    const byId = new Map();
    for (const show of showtimes) {
      byId.set(show.theatre.id, show.theatre);
    }
    return Array.from(byId.values());
  }, [showtimes]);
  const theatreShows = showtimes.filter(
    (show) => show.theatre.id === selectedTheatreId,
  );
  const selectedSeats =
    seatLayout?.seats.filter((seat) => selectedSeatIds.includes(seat.id)) ?? [];
  const total = selectedSeats.reduce((sum, seat) => sum + seat.price, 0);
  const fee = selectedSeats.length > 0 ? 30 : 0;

  async function reserveSelectedSeats() {
    if (!selectedShow || selectedSeatIds.length === 0) return;
    setReservationError("");
    setReserving(true);

    try {
      const result = await createBooking({
        showId: selectedShow.id,
        seatIds: selectedSeatIds,
      });
      navigate(`/checkout/${result.booking.id}`);
    } catch (error) {
      setReservationError(error.message);
      setSelectedSeatIds([]);
      if (error.status === 409) {
        setRetryCount((count) => count + 1);
      }
    } finally {
      setReserving(false);
    }
  }

  function chooseCity(city) {
    setReservationError("");
    setSelectedCity(city);
    setSelectedTheatreId("");
    setSelectedShow(null);
    setSelectedSeatIds([]);
  }

  function chooseDate(date) {
    setReservationError("");
    setSelectedDate(date);
    setSelectedShow(null);
    setSelectedSeatIds([]);
  }

  function chooseTheatre(theatreId) {
    setReservationError("");
    setSelectedTheatreId(theatreId);
    setSelectedShow(null);
    setSelectedSeatIds([]);
  }

  function toggleSeat(seat) {
    if (seat.status !== "available") return;
    setReservationError("");
    setSelectedSeatIds((current) =>
      current.includes(seat.id)
        ? current.filter((id) => id !== seat.id)
        : [...current, seat.id],
    );
  }

  if (movieLoading || citiesLoading) {
    return <LoadingPage message="Finding your cinema options…" />;
  }

  if (movieError || citiesError) {
    return (
      <ErrorPage
        message={movieError || citiesError}
        onRetry={() => setRetryCount((count) => count + 1)}
      />
    );
  }

  if (!movie || movie.status !== "now-showing") {
    return (
      <main className="mx-auto max-w-7xl px-5 pb-24 pt-40 text-center sm:px-8">
        <p className="text-sm text-zinc-400">
          This movie does not have bookable showtimes yet.
        </p>
        <Link
          className="mt-6 inline-flex rounded-lg bg-rose-500 px-5 py-3 text-sm font-semibold text-white"
          to={`/movies/${movieId}`}
        >
          Return to movie details
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-5 pb-24 pt-32 sm:px-8 lg:px-12">
      <Link
        className="inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white"
        to={`/movies/${movie.slug}`}
      >
        <ArrowLeftIcon />
        Back to movie
      </Link>
      <div className="mt-6 flex flex-col gap-5 border-b border-white/[0.08] pb-7 sm:flex-row sm:items-center">
        <img
          alt=""
          className="h-24 w-16 rounded-lg object-cover"
          src={movie.poster}
        />
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-300">
            Choose a show
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.04em]">
            {movie.title}
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            {movie.duration} · {movie.language}
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-8">
          <section aria-labelledby="city-title">
            <StepHeading
              number="01"
              title="Choose your city"
              id="city-title"
            />
            <label className="mt-4 block max-w-sm">
              <span className="sr-only">Cinema city</span>
              <select
                className="w-full rounded-xl border border-white/10 bg-[#151518] px-4 py-3 text-sm text-white outline-none focus:border-rose-400/50"
                onChange={(event) => chooseCity(event.target.value)}
                value={selectedCity}
              >
                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </label>
            {cities.length === 0 && (
              <p className="mt-3 text-sm text-zinc-500">
                No cities have upcoming cinema schedules yet.
              </p>
            )}
          </section>

          <section aria-labelledby="date-title">
            <StepHeading number="02" title="Pick a date" id="date-title" />
            <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
              {dateOptions.map((date) => (
                <button
                  aria-pressed={selectedDate === date.value}
                  className={`min-w-[82px] rounded-xl border px-3 py-3 text-center transition ${
                    selectedDate === date.value
                      ? "border-rose-400/50 bg-rose-400/10 text-white"
                      : "border-white/10 bg-white/[0.025] text-zinc-400 hover:border-white/25"
                  }`}
                  key={date.value}
                  onClick={() => chooseDate(date.value)}
                  type="button"
                >
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.15em]">
                    {date.weekday}
                  </span>
                  <span className="mt-1 block text-sm font-semibold">
                    {date.day}
                  </span>
                  <span className="block text-[10px] text-zinc-500">
                    {date.month}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="theatre-title">
            <StepHeading
              number="03"
              title="Choose a cinema"
              id="theatre-title"
            />
            {showsLoading ? (
              <LoadingInline message="Checking cinemas and showtimes…" />
            ) : showsError ? (
              <ErrorInline
                message={showsError}
                onRetry={() => setRetryCount((count) => count + 1)}
              />
            ) : theatres.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-white/10 px-5 py-8 text-sm text-zinc-500">
                No showtimes for this city and date. Choose another date or city.
              </p>
            ) : (
              <>
                <label className="mt-4 block max-w-lg">
                  <span className="sr-only">Cinema theatre</span>
                  <select
                    className="w-full rounded-xl border border-white/10 bg-[#151518] px-4 py-3 text-sm text-white outline-none focus:border-rose-400/50"
                    onChange={(event) => chooseTheatre(event.target.value)}
                    value={selectedTheatreId}
                  >
                    {theatres.map((theatre) => (
                      <option key={theatre.id} value={theatre.id}>
                        {theatre.name} · {theatre.address}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="mt-4 flex flex-wrap gap-3">
                  {theatreShows.map((show) => (
                    <button
                      aria-pressed={selectedShow?.id === show.id}
                      className={`min-w-24 rounded-xl border px-4 py-3 text-left transition ${
                        selectedShow?.id === show.id
                          ? "border-rose-400/50 bg-rose-400/10 text-white"
                          : "border-white/10 bg-white/[0.025] text-zinc-300 hover:border-white/25"
                      }`}
                      key={show.id}
                      onClick={() => {
                        setSelectedShow(show);
                        setSelectedSeatIds([]);
                      }}
                      type="button"
                    >
                      <span className="block text-sm font-semibold">
                        {formatShowTime(show.startsAt)}
                      </span>
                      <span className="mt-1 block text-[11px] text-zinc-500">
                        {show.theatre.screen}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>

          {selectedShow && (
            <section aria-labelledby="seats-title">
              <StepHeading number="04" title="Choose your seats" id="seats-title" />
              {seatsLoading ? (
                <LoadingInline message="Loading the live seat layout…" />
              ) : seatsError ? (
                <ErrorInline
                  message={seatsError}
                  onRetry={() => setRetryCount((count) => count + 1)}
                />
              ) : seatLayout ? (
                <SeatSelection
                  layout={seatLayout}
                  onToggleSeat={toggleSeat}
                  selectedSeatIds={selectedSeatIds}
                  onSeatLimit={() =>
                    setReservationError("You can select up to 8 seats per booking.")
                  }
                />
              ) : null}
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-8 lg:self-start">
          <div className="rounded-2xl border border-white/[0.08] bg-[#121215] p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-300">
              Your selection
            </p>
            <h2 className="mt-2 text-xl font-semibold">{movie.title}</h2>
            {selectedShow ? (
              <div className="mt-4 space-y-1 text-sm text-zinc-400">
                <p>{selectedShow.theatre.name}</p>
                <p>{selectedShow.theatre.address}</p>
                <p>
                  {formatDateLong(selectedDate)} ·{" "}
                  {formatShowTime(selectedShow.startsAt)}
                </p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-zinc-500">
                Pick a city, date, cinema, and showtime.
              </p>
            )}
            <div className="my-5 border-t border-white/[0.08]" />
            <div className="flex items-center justify-between text-sm text-zinc-400">
              <span>Seats selected</span>
              <span>{selectedSeats.length}</span>
            </div>
            {selectedSeats.length > 0 && (
              <p className="mt-2 text-right text-xs text-zinc-500">
                {selectedSeats
                  .map((seat) => `${seat.row}${seat.number}`)
                  .join(", ")}
              </p>
            )}
            <div className="mt-4 space-y-2 border-t border-white/[0.08] pt-4 text-sm">
              <PriceRow label="Tickets" amount={total} />
              <PriceRow label="Convenience fee" amount={fee} />
              <PriceRow
                label="Total"
                amount={total + fee}
                emphasized
              />
            </div>
            {reservationError && (
              <p className="mt-4 text-sm text-rose-200" role="alert">
                {reservationError}
              </p>
            )}
            <button
              className="mt-5 w-full rounded-xl bg-rose-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-rose-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400"
              disabled={!selectedShow || selectedSeatIds.length === 0 || reserving}
              onClick={reserveSelectedSeats}
              type="button"
            >
              {reserving ? "Holding selected seats…" : "Reserve seats and continue"}
            </button>
            <p className="mt-3 text-xs leading-5 text-zinc-500">
              Continuing holds these seats for 10 minutes. Payment is simulated
              for this project; no real money is charged.
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}

function SeatSelection({ layout, onToggleSeat, onSeatLimit, selectedSeatIds }) {
  const rows = layout.seats.reduce((groups, seat) => {
    groups[seat.row] ??= [];
    groups[seat.row].push(seat);
    return groups;
  }, {});

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 sm:p-6">
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-zinc-400">
        <SeatLegend label="Available" tone="available" />
        <SeatLegend label="Selected" tone="selected" />
        <SeatLegend label="Unavailable" tone="unavailable" />
      </div>
      <div className="mt-8 text-center">
        <div className="mx-auto h-1 max-w-md rounded-full bg-gradient-to-r from-transparent via-rose-300/70 to-transparent shadow-[0_8px_24px_rgba(251,113,133,0.25)]" />
        <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-zinc-500">
          Screen
        </p>
      </div>
      <div className="mt-8 overflow-x-auto pb-2">
        <div className="mx-auto w-fit min-w-[330px] space-y-2">
          {Object.entries(rows).map(([row, seats]) => (
            <div className="flex items-center gap-2" key={row}>
              <span className="w-5 text-xs font-medium text-zinc-500">{row}</span>
              {seats.map((seat) => {
                const selected = selectedSeatIds.includes(seat.id);
                const unavailable = seat.status !== "available";
                return (
                  <button
                    aria-label={`Seat ${seat.row}${seat.number}, ${seat.category}, NPR ${seat.price}, ${selected ? "selected" : seat.status}`}
                    aria-pressed={selected}
                    className={`flex h-8 w-8 items-center justify-center rounded-t-lg rounded-b-md border text-[9px] font-medium transition sm:h-9 sm:w-9 ${
                      selected
                        ? "border-rose-300 bg-rose-400 text-zinc-950 shadow-[0_0_16px_rgba(251,113,133,0.25)]"
                        : unavailable
                          ? "cursor-not-allowed border-zinc-800 bg-zinc-800/80 text-zinc-600"
                          : "border-zinc-700 bg-zinc-800/60 text-zinc-400 hover:border-rose-300/60 hover:text-white"
                    }`}
                    disabled={unavailable}
                    key={seat.id}
                    onClick={() => {
                      if (
                        !selectedSeatIds.includes(seat.id) &&
                        selectedSeatIds.length >= 8
                      ) {
                        onSeatLimit();
                        return;
                      }
                      onToggleSeat(seat);
                    }}
                    title={`${seat.row}${seat.number} · ${seat.category} · NPR ${seat.price}`}
                    type="button"
                  >
                    {seat.number}
                  </button>
                );
              })}
              <span className="w-5 text-xs font-medium text-zinc-500">{row}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {["regular", "premium", "recliner"].map((category) => {
          const seat = layout.seats.find((item) => item.category === category);
          return (
            <span
              className="rounded-lg border border-white/[0.08] px-3 py-2 text-[11px] text-zinc-400"
              key={category}
            >
              <span className="capitalize">{category}</span>
              {seat && <span className="ml-2 text-zinc-200">NPR {seat.price}</span>}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function PriceRow({ label, amount, emphasized = false }) {
  return (
    <div
      className={`flex justify-between ${
        emphasized
          ? "border-t border-white/[0.08] pt-3 font-semibold text-white"
          : "text-zinc-400"
      }`}
    >
      <span>{label}</span>
      <span>NPR {amount.toLocaleString("en-IN")}</span>
    </div>
  );
}

function SeatLegend({ label, tone }) {
  const color =
    tone === "selected"
      ? "border-rose-300 bg-rose-400"
      : tone === "unavailable"
        ? "border-zinc-700 bg-zinc-800"
        : "border-zinc-600 bg-zinc-800/50";

  return (
    <span className="inline-flex items-center gap-2">
      <span className={`h-3.5 w-3.5 rounded-t-sm rounded-b-[3px] border ${color}`} />
      {label}
    </span>
  );
}

function StepHeading({ number, title, id }) {
  return (
    <h2 className="flex items-center gap-3 text-lg font-semibold" id={id}>
      <span className="text-xs font-semibold tracking-widest text-rose-300">
        {number}
      </span>
      {title}
    </h2>
  );
}

function LoadingPage({ message }) {
  return (
    <main
      aria-live="polite"
      className="mx-auto flex min-h-[70vh] max-w-7xl items-center justify-center px-5 pt-24 text-sm text-zinc-400"
      role="status"
    >
      {message}
    </main>
  );
}

function LoadingInline({ message }) {
  return (
    <p aria-live="polite" className="mt-4 text-sm text-zinc-500" role="status">
      {message}
    </p>
  );
}

function ErrorPage({ message, onRetry }) {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-7xl flex-col items-center justify-center px-5 pt-24 text-center">
      <p className="text-sm text-rose-100" role="alert">{message}</p>
      <button
        className="mt-5 rounded-lg border border-white/15 px-4 py-2 text-sm"
        onClick={onRetry}
        type="button"
      >
        Try again
      </button>
    </main>
  );
}

function ErrorInline({ message, onRetry }) {
  return (
    <div className="mt-4 rounded-xl border border-rose-300/15 bg-rose-400/[0.05] p-4">
      <p className="text-sm text-rose-100" role="alert">{message}</p>
      <button
        className="mt-3 text-sm font-semibold text-rose-200"
        onClick={onRetry}
        type="button"
      >
        Try again
      </button>
    </div>
  );
}

function createDateOptions() {
  return Array.from({ length: 7 }, (_, offset) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    const value = getLocalDateKey(date);
    const labelDate = new Date(`${value}T12:00:00.000Z`);
    return {
      value,
      weekday: offset === 0 ? "Today" : labelDate.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
      day: labelDate.toLocaleDateString("en-US", { day: "numeric", timeZone: "UTC" }),
      month: labelDate.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
    };
  });
}

function getLocalDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatShowTime(value) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kathmandu",
  }).format(new Date(value));
}

function formatDateLong(value) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00.000Z`));
}

function ArrowLeftIcon() {
  return (
    <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24">
      <path
        d="M19 12H5m6 6-6-6 6-6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.7"
      />
    </svg>
  );
}

export default BookingPage;
