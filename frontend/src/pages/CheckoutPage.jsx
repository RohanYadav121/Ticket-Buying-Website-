import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getBooking, simulateBookingPayment } from "../services/api.js";
import { createTicketPayload, createTicketQr } from "../utils/ticket.js";

function CheckoutPage() {
  const { bookingId } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [paymentTone, setPaymentTone] = useState("");
  const [paying, setPaying] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const [ticketQr, setTicketQr] = useState("");
  const [ticketError, setTicketError] = useState("");
  const [ticketRetry, setTicketRetry] = useState(0);
  const [downloadingTicket, setDownloadingTicket] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getBooking(bookingId, controller.signal)
      .then((result) => {
        setBooking(result.booking);
        setError("");
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [bookingId, refreshKey]);

  useEffect(() => {
    if (!booking?.expiresAt || booking.status !== "pending") {
      setSecondsRemaining(0);
      return undefined;
    }

    const updateRemaining = () => {
      setSecondsRemaining(
        Math.max(0, Math.ceil((new Date(booking.expiresAt).getTime() - Date.now()) / 1000)),
      );
    };
    updateRemaining();
    const timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [booking?.expiresAt, booking?.status]);

  useEffect(() => {
    if (booking?.status !== "pending") return undefined;
    const refresh = setInterval(() => {
      setRefreshKey((key) => key + 1);
    }, 15_000);
    return () => clearInterval(refresh);
  }, [booking?.status]);

  useEffect(() => {
    if (booking?.status !== "confirmed") {
      setTicketQr("");
      setTicketError("");
      return undefined;
    }

    let active = true;
    setTicketQr("");
    setTicketError("");
    createTicketQr(booking)
      .then((dataUrl) => {
        if (active) setTicketQr(dataUrl);
      })
      .catch(() => {
        if (active) setTicketError("The QR ticket could not be generated. Try again.");
      });

    return () => {
      active = false;
    };
  }, [booking?.bookingCode, booking?.status, ticketRetry]);

  async function handleTestPayment(outcome) {
    setError("");
    setPaymentMessage("");
    setPaying(true);
    try {
      const result = await simulateBookingPayment(bookingId, outcome);
      setBooking(result.booking);
      setPaymentMessage(result.payment.message);
      setPaymentTone(result.payment.status);
    } catch (requestError) {
      setError(requestError.message);
      if (requestError.status === 410) {
        setRefreshKey((key) => key + 1);
      }
    } finally {
      setPaying(false);
    }
  }

  async function handleTicketDownload() {
    setTicketError("");
    setDownloadingTicket(true);
    try {
      const { downloadTicketPdf } = await import("../utils/ticketPdf.js");
      downloadTicketPdf(booking, ticketQr);
    } catch {
      setTicketError("The PDF ticket could not be downloaded. Try again.");
    } finally {
      setDownloadingTicket(false);
    }
  }

  if (loading) {
    return <LoadingPage message="Loading your reservation…" />;
  }

  if (error && !booking) {
    return <ErrorPage message={error} />;
  }

  if (!booking) {
    return <ErrorPage message="Booking details are unavailable." />;
  }

  const pending = booking.status === "pending" && secondsRemaining > 0;
  const confirmed = booking.status === "confirmed";
  const cancelled = booking.status === "cancelled";
  const expired = booking.status === "expired" || (booking.status === "pending" && !pending);
  const ticketOpensPage =
    confirmed && createTicketPayload(booking).startsWith("http");

  return (
    <main className="mx-auto min-h-[75vh] max-w-7xl px-5 pb-24 pt-36 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-300">
          {confirmed ? "Reservation complete" : "Secure your seats"}
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">
          {confirmed
            ? "You’re going to the movies."
            : cancelled
              ? "Test payment declined."
              : expired
                ? "Your seat hold expired."
                : "Review and pay"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-zinc-400">
          {confirmed
            ? "Your booking is confirmed. Your QR ticket is ready to download."
            : cancelled
              ? "The test payment failed and the held seats have been released."
              : expired
                ? "These seats are no longer held. Return to the movie and choose seats again."
                : "This is a simulated test payment. No real payment provider is contacted and no money is charged."}
        </p>

        <section className="mt-8 rounded-2xl border border-white/[0.08] bg-[#121215] p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-5">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-zinc-500">
                Booking reference
              </p>
              <p className="mt-1 font-mono text-lg font-semibold text-white">
                {booking.bookingCode}
              </p>
            </div>
            <span
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${
                confirmed
                  ? "border-emerald-300/20 bg-emerald-300/10 text-emerald-200"
                  : "border-amber-300/20 bg-amber-300/10 text-amber-100"
              }`}
            >
              {booking.status}
            </span>
          </div>

          <div className="grid gap-6 py-6 sm:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-zinc-500">
                Movie
              </p>
              <p className="mt-1 font-semibold text-white">{booking.movieTitle}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-zinc-500">
                Cinema
              </p>
              <p className="mt-1 font-semibold text-white">{booking.theatre.name}</p>
              <p className="mt-1 text-sm text-zinc-500">
                {booking.theatre.address}, {booking.theatre.city} ·{" "}
                {booking.theatre.screen}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-zinc-500">
                Show time
              </p>
              <p className="mt-1 font-semibold text-white">
                {formatDate(booking.startsAt)}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-zinc-500">
                Seats
              </p>
              <p className="mt-1 font-semibold text-white">
                {booking.seats.map((seat) => seat.label).join(", ")}
              </p>
            </div>
          </div>

          <div className="space-y-3 border-t border-white/[0.08] pt-5">
            {booking.seats.map((seat) => (
              <div
                className="flex justify-between gap-3 text-sm text-zinc-400"
                key={seat.label}
              >
                <span>
                  Seat {seat.label} ·{" "}
                  <span className="capitalize">{seat.category}</span>
                </span>
                <span>
                  {booking.currency} {Number(seat.price).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
            <div className="flex justify-between gap-3 border-t border-white/[0.06] pt-3 text-sm text-zinc-400">
              <span>Ticket subtotal</span>
              <span>
                {booking.currency}{" "}
                {booking.subtotal.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex justify-between gap-3 text-sm text-zinc-400">
              <span>Convenience fee</span>
              <span>
                {booking.currency}{" "}
                {booking.convenienceFee.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex justify-between gap-3 border-t border-white/[0.08] pt-4 text-base font-semibold text-white">
              <span>Total payable</span>
              <span>
                {booking.currency}{" "}
                {booking.totalAmount.toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </section>

        {confirmed && (
          <section className="mt-6 rounded-2xl border border-emerald-300/15 bg-emerald-300/[0.035] p-6 sm:p-8">
            <div className="flex flex-col items-center gap-6 sm:flex-row">
              <div className="flex h-44 w-44 shrink-0 items-center justify-center rounded-xl bg-white p-3">
                {ticketQr ? (
                  <img
                    alt={`QR code for booking ${booking.bookingCode}`}
                    className="h-full w-full"
                    src={ticketQr}
                  />
                ) : (
                  <span className="text-center text-xs text-zinc-600" role="status">
                    {ticketError || "Generating your QR ticket…"}
                  </span>
                )}
              </div>
              <div className="text-center sm:text-left">
                <p className="text-xs font-semibold uppercase tracking-[0.17em] text-emerald-200">
                  Digital ticket
                </p>
                <h2 className="mt-2 text-xl font-semibold text-white">
                  Keep this for your visit
                </h2>
                <p className="mt-2 max-w-md text-sm leading-6 text-zinc-400">
                {ticketOpensPage
                  ? "Scan with a phone camera to open your ticket page with the movie, ticket holder, cinema, showtime, and seats. Anyone with the QR can view those details."
                  : "This local-preview QR contains the movie, ticket holder, cinema, showtime, and seats as readable text. After deploying, it will open the online ticket page."}
                </p>
                <button
                  className="mt-5 rounded-xl bg-emerald-300 px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={!ticketQr || downloadingTicket}
                  onClick={handleTicketDownload}
                  type="button"
                >
                  {downloadingTicket ? "Preparing ticket…" : "Download ticket PDF"}
                </button>
                {ticketError && (
                  <div className="mt-3">
                    <p className="text-sm text-rose-200" role="alert">
                      {ticketError}
                    </p>
                    {!ticketQr && (
                      <button
                        className="mt-2 text-sm font-semibold text-rose-200 underline underline-offset-4"
                        onClick={() => setTicketRetry((retry) => retry + 1)}
                        type="button"
                      >
                        Try generating the QR again
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {pending && (
          <div className="mt-5 rounded-xl border border-amber-300/20 bg-amber-300/[0.06] px-4 py-3 text-sm text-amber-100">
            Seats held for{" "}
            <strong>
              {Math.floor(secondsRemaining / 60)}:
              {String(secondsRemaining % 60).padStart(2, "0")}
            </strong>
            . The hold expires automatically if payment is not completed.
          </div>
        )}

        {paymentMessage && (
          <p
            aria-live="polite"
            className={`mt-5 rounded-xl border px-4 py-3 text-sm ${
              paymentTone === "succeeded"
                ? "border-emerald-300/20 bg-emerald-300/[0.06] text-emerald-100"
                : "border-rose-300/20 bg-rose-300/[0.06] text-rose-100"
            }`}
            role="status"
          >
            {paymentMessage}
          </p>
        )}
        {error && (
          <p className="mt-4 text-sm text-rose-200" role="alert">
            {error}
          </p>
        )}

        {pending && (
          <div className="mt-6 rounded-2xl border border-rose-300/15 bg-rose-400/[0.045] p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.17em] text-rose-200">
              Test payment only
            </p>
            <p className="mt-2 text-sm leading-6 text-zinc-400">
              Choose an outcome to demonstrate the payment flow. This does not
              contact a bank or charge a card.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                className="rounded-xl bg-rose-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-400 disabled:opacity-50"
                disabled={paying}
                onClick={() => handleTestPayment("success")}
                type="button"
              >
                {paying ? "Processing test…" : "Simulate successful payment"}
              </button>
              <button
                className="rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-zinc-200 transition hover:border-rose-300/40 disabled:opacity-50"
                disabled={paying}
                onClick={() => handleTestPayment("failure")}
                type="button"
              >
                Simulate failed payment
              </button>
            </div>
          </div>
        )}

        <div className="mt-7 flex flex-wrap gap-4">
          {confirmed ? (
            <Link
              className="rounded-lg bg-rose-500 px-5 py-3 text-sm font-semibold text-white"
              to="/account"
            >
              View booking history
            </Link>
          ) : (
            <Link
              className="text-sm font-semibold text-rose-300 hover:text-rose-200"
              to={`/movies/${booking.movieSlug}`}
            >
              {cancelled || expired ? "Choose seats again" : "Back to movie"}
            </Link>
          )}
        </div>
      </div>
    </main>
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

function ErrorPage({ message }) {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-7xl items-center justify-center px-5 pt-24 text-sm text-rose-100">
      <p role="alert">{message}</p>
    </main>
  );
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kathmandu",
  }).format(new Date(value));
}

export default CheckoutPage;
