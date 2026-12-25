import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getPublicTicket } from "../services/api.js";

function PublicTicketPage() {
  const { bookingCode } = useParams();
  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    getPublicTicket(bookingCode, controller.signal)
      .then((result) => setTicket(result.ticket))
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setTicket(null);
          setError(requestError.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [bookingCode]);

  if (loading) {
    return <TicketState message="Loading ticket details…" />;
  }
  if (error || !ticket) {
    return (
      <TicketState
        message={error || "Ticket details are unavailable."}
        title="Ticket not found"
      />
    );
  }

  return (
    <main className="mx-auto min-h-[75vh] max-w-3xl px-5 pb-24 pt-36 sm:px-8">
      <div className="rounded-3xl border border-white/[0.09] bg-[#121215] p-6 shadow-2xl shadow-black/20 sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
              ReelTime · Confirmed ticket
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-white">
              {ticket.movieTitle}
            </h1>
          </div>
          <span className="rounded-full border border-emerald-300/20 bg-emerald-300/[0.07] px-3 py-1.5 text-xs font-semibold text-emerald-100">
            Confirmed
          </span>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <TicketField label="Ticket holder" value={ticket.customerName} />
          <TicketField label="Booking reference" value={ticket.bookingCode} />
          <TicketField label="Cinema" value={ticket.theatre.name} />
          <TicketField
            label="Address"
            value={`${ticket.theatre.address}, ${ticket.theatre.city}`}
          />
          <TicketField label="Screen" value={ticket.theatre.screen} />
          <TicketField label="Showtime" value={formatShowTime(ticket.startsAt)} />
        </div>

        <section className="mt-7 border-t border-white/[0.08] pt-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-zinc-400">
            Your seats
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {ticket.seats.map((seat) => (
              <li
                className="rounded-xl border border-rose-300/20 bg-rose-300/[0.06] px-4 py-2.5 text-sm font-semibold text-rose-100"
                key={seat.label}
              >
                {seat.label}
                <span className="ml-2 text-xs font-normal capitalize text-rose-100/60">
                  {seat.category}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-7 flex flex-wrap items-end justify-between gap-4 border-t border-white/[0.08] pt-6">
          <TicketField
            label="Total"
            value={`${ticket.currency} ${ticket.totalAmount.toLocaleString("en-IN")}`}
          />
          {ticket.testPayment && (
            <span className="rounded-lg border border-amber-300/15 bg-amber-300/[0.04] px-3 py-2 text-xs text-amber-100">
              Test payment · no real money was charged
            </span>
          )}
        </div>
      </div>

      <p className="mt-5 text-center text-xs leading-5 text-zinc-500">
        This QR link displays the ticket holder’s name and seat details. Anyone
        with a copy of the QR can view this page, so treat it like your ticket.
      </p>
      <div className="mt-6 text-center">
        <Link
          className="text-sm font-semibold text-rose-300 transition hover:text-rose-200"
          to="/movies"
        >
          Browse ReelTime movies
        </Link>
      </div>
    </main>
  );
}

function TicketField({ label, value }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-[0.12em] text-zinc-500">{label}</p>
      <p className="mt-1.5 break-words text-sm font-medium text-zinc-100">{value}</p>
    </div>
  );
}

function TicketState({ message, title = "Ticket" }) {
  return (
    <main className="mx-auto flex min-h-[75vh] max-w-3xl flex-col items-center justify-center px-5 pt-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-300">
        ReelTime ticket
      </p>
      <h1 className="mt-3 text-3xl font-semibold text-white">{title}</h1>
      <p
        className={`mt-3 text-sm ${title === "Ticket not found" ? "text-rose-200" : "text-zinc-400"}`}
        role={title === "Ticket not found" ? "alert" : "status"}
      >
        {message}
      </p>
      <Link
        className="mt-6 rounded-lg border border-white/15 px-4 py-2.5 text-sm font-semibold text-zinc-100 transition hover:border-rose-300/40"
        to="/"
      >
        Return to ReelTime
      </Link>
    </main>
  );
}

function formatShowTime(value) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kathmandu",
  }).format(new Date(value));
}

export default PublicTicketPage;
