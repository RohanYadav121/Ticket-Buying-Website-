import assert from "node:assert/strict";
import test from "node:test";
import jsQR from "jsqr";
import { PNG } from "pngjs";
import {
  createTicketPayload,
  createTicketQr,
} from "../src/utils/ticket.js";
import { buildTicketPdf } from "../src/utils/ticketPdf.js";

const booking = {
  bookingCode: "RT-0123456789ABCDEF01234567",
  customerName: "Rohan Test",
  movieTitle: "Sample Film",
  theatre: {
    name: "ReelTime Cinema",
    address: "Example Road 10",
    city: "Kathmandu",
    screen: "Screen 1",
  },
  startsAt: "2027-01-15T12:15:00.000Z",
  seats: [
    { label: "A1", category: "regular" },
    { label: "A2", category: "premium" },
  ],
  currency: "NPR",
  subtotal: 500,
  convenienceFee: 30,
  totalAmount: 530,
};

function decodeQr(dataUrl) {
  const image = PNG.sync.read(Buffer.from(dataUrl.split(",")[1], "base64"));
  const decoded = jsQR(new Uint8ClampedArray(image.data), image.width, image.height);

  assert.ok(decoded, "QR image should contain data readable by a scanner");
  return decoded.data;
}

test("local QR payload contains readable movie, holder, and seat details", async () => {
  const payload = createTicketPayload(booking, "http://localhost:5173");
  const qr = await createTicketQr(booking, "http://localhost:5173");

  assert.match(qr, /^data:image\/png;base64,/);
  assert.equal(decodeQr(qr), payload);
  assert.match(payload, /^REELTIME MOVIE TICKET/);
  assert.ok(payload.includes("Movie: Sample Film"));
  assert.ok(payload.includes("Ticket holder: Rohan Test"));
  assert.ok(payload.includes("Seats: A1 (regular), A2 (premium)"));
  assert.ok(payload.includes("Booking reference: RT-0123456789ABCDEF01234567"));
});

test("deployed QR image decodes to a usable ticket-page URL", async () => {
  const payload = createTicketPayload(booking, "https://reeltime.example");
  const qr = await createTicketQr(booking, "https://reeltime.example");

  assert.equal(
    payload,
    "https://reeltime.example/ticket/RT-0123456789ABCDEF01234567",
  );
  assert.equal(decodeQr(qr), payload);
  assert.throws(
    () => createTicketPayload({ ...booking, bookingCode: "not-a-code" }, "https://reeltime.example"),
    /Booking reference is invalid/,
  );
});

test("builds a downloadable PDF with booking details and its QR image", async () => {
  const qrDataUrl = await createTicketQr(booking, "https://reeltime.example");
  const pdf = buildTicketPdf(booking, qrDataUrl);
  const pdfBytes = Buffer.from(pdf.output("arraybuffer"));
  const pdfText = pdf.output();

  assert.equal(pdfBytes.toString("ascii", 0, 5), "%PDF-");
  assert.ok(pdfBytes.length > 2000);
  assert.ok(pdfText.includes(booking.bookingCode));
  assert.ok(pdfText.includes(booking.customerName));
  assert.ok(pdfText.includes(booking.movieTitle));
  assert.ok(pdfText.includes("NPR 530"));
});
