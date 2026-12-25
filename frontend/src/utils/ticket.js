import QRCode from "qrcode";

export function createTicketPayload(
  booking,
  baseUrl = import.meta.env.VITE_PUBLIC_APP_URL ||
    (typeof window !== "undefined" ? window.location.origin : ""),
) {
  if (!/^RT-(?:[A-F0-9]{12}|[A-F0-9]{24})$/i.test(booking.bookingCode)) {
    throw new Error("Booking reference is invalid.");
  }

  if (baseUrl) {
    const url = new URL(baseUrl);
    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("Ticket QR codes must use an HTTP or HTTPS website URL.");
    }

    if (!["localhost", "127.0.0.1", "::1"].includes(url.hostname)) {
      return new URL(
        `/ticket/${encodeURIComponent(booking.bookingCode)}`,
        url,
      ).toString();
    }
  }

  return [
    "REELTIME MOVIE TICKET",
    `Movie: ${booking.movieTitle}`,
    `Ticket holder: ${booking.customerName || "ReelTime customer"}`,
    `Cinema: ${booking.theatre.name}`,
    `Address: ${booking.theatre.address}, ${booking.theatre.city}`,
    `Screen: ${booking.theatre.screen}`,
    `Showtime: ${formatShowTime(booking.startsAt)}`,
    `Seats: ${booking.seats.map((seat) => `${seat.label} (${seat.category})`).join(", ")}`,
    `Booking reference: ${booking.bookingCode}`,
    `Total: ${booking.currency} ${Number(booking.totalAmount).toLocaleString("en-IN")}`,
  ].join("\n");
}

export function createTicketQr(booking, baseUrl) {
  return QRCode.toDataURL(createTicketPayload(booking, baseUrl), {
    errorCorrectionLevel: "M",
    margin: 4,
    width: 480,
    color: {
      dark: "#09090b",
      light: "#ffffff",
    },
  });
}

function formatShowTime(value) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kathmandu",
  }).format(new Date(value));
}
