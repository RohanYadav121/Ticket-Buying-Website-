import { jsPDF } from "jspdf";

export function buildTicketPdf(booking, qrDataUrl) {
  const document = new jsPDF({ format: "a5", unit: "mm" });
  const pageWidth = document.internal.pageSize.getWidth();

  document.setFillColor(9, 9, 11);
  document.rect(0, 0, pageWidth, document.internal.pageSize.getHeight(), "F");
  document.setFillColor(250, 250, 250);
  document.roundedRect(9, 12, pageWidth - 18, 186, 4, 4, "F");

  document.setTextColor(244, 63, 94);
  document.setFont("helvetica", "bold");
  document.setFontSize(15);
  document.text("REELTIME", 17, 26);

  document.setTextColor(82, 82, 91);
  document.setFont("helvetica", "normal");
  document.setFontSize(8);
  document.text("CONFIRMED MOVIE TICKET", 17, 33);
  document.addImage(qrDataUrl, "PNG", pageWidth - 57, 20, 38, 38);

  document.setTextColor(24, 24, 27);
  document.setFont("helvetica", "bold");
  document.setFontSize(16);
  document.text(document.splitTextToSize(booking.movieTitle, 78), 17, 49);

  let y = 67;
  y = addTicketField(document, "CINEMA", booking.theatre.name, 17, y);
  y = addTicketField(
    document,
    "ADDRESS",
    `${booking.theatre.address}, ${booking.theatre.city}`,
    17,
    y,
  );
  y = addTicketField(document, "SCREEN", booking.theatre.screen, 17, y);
  y = addTicketField(document, "SHOW TIME", formatShowTime(booking.startsAt), 17, y);
  y = addTicketField(
    document,
    "SEATS",
    booking.seats.map((seat) => `${seat.label} (${seat.category})`).join(", "),
    17,
    y,
  );

  document.setDrawColor(212, 212, 216);
  document.line(17, y + 2, pageWidth - 17, y + 2);
  y += 11;
  y = addTicketField(document, "BOOKING REFERENCE", booking.bookingCode, 17, y);
  if (booking.customerName) {
    y = addTicketField(document, "TICKET HOLDER", booking.customerName, 17, y);
  }
  y = addTicketField(
    document,
    "TICKET SUBTOTAL",
    formatMoney(booking.currency, booking.subtotal),
    17,
    y,
  );
  y = addTicketField(
    document,
    "CONVENIENCE FEE",
    formatMoney(booking.currency, booking.convenienceFee),
    17,
    y,
  );

  document.setTextColor(24, 24, 27);
  document.setFont("helvetica", "bold");
  document.setFontSize(12);
  document.text(`TOTAL  ${formatMoney(booking.currency, booking.totalAmount)}`, 17, y + 5);

  document.setTextColor(113, 113, 122);
  document.setFont("helvetica", "normal");
  document.setFontSize(7);
  document.text("The QR code contains this unique booking reference.", 17, 188);
  document.text("Simulated test payment - no real money was charged", 17, 193);

  return document;
}

export function downloadTicketPdf(booking, qrDataUrl) {
  buildTicketPdf(booking, qrDataUrl).save(
    `reeltime-ticket-${booking.bookingCode}.pdf`,
  );
}

function addTicketField(document, label, value, x, y) {
  document.setTextColor(113, 113, 122);
  document.setFont("helvetica", "bold");
  document.setFontSize(7);
  document.text(label, x, y);

  document.setTextColor(39, 39, 42);
  document.setFont("helvetica", "normal");
  document.setFontSize(9);
  const lines = document.splitTextToSize(String(value), 108);
  document.text(lines, x, y + 5);
  return y + 5 + lines.length * 4 + 3;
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

function formatMoney(currency, amount) {
  return `${currency} ${Number(amount).toLocaleString("en-IN")}`;
}
