import { z } from "zod";
import {
  createPendingBooking,
  findBookingForUser,
  findPublicTicketByCode,
  simulatePayment,
} from "../models/bookingModel.js";

const createBookingSchema = z.object({
  showId: z.string().uuid(),
  seatIds: z.array(z.string().uuid()).min(1).max(8).refine(
    (seatIds) => new Set(seatIds).size === seatIds.length,
    "Seat IDs must be unique.",
  ),
});

const paymentSchema = z.object({
  outcome: z.enum(["success", "failure"]),
});

export async function createBooking(request, response, next) {
  const parsed = createBookingSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: "Select between 1 and 8 different valid seats for a show.",
    });
    return;
  }

  try {
    const result = await createPendingBooking({
      userId: request.user.id,
      showId: parsed.data.showId,
      seatIds: parsed.data.seatIds,
    });
    if (result.error) {
      response.status(result.status).json({ error: result.error });
      return;
    }

    response.status(201).json({ booking: result.booking });
  } catch (error) {
    next(error);
  }
}

export async function getBooking(request, response, next) {
  if (!isUuid(request.params.bookingId)) {
    response.status(400).json({ error: "Booking ID is invalid." });
    return;
  }

  try {
    const booking = await findBookingForUser(
      request.params.bookingId,
      request.user.id,
    );
    if (!booking) {
      response.status(404).json({ error: "Booking not found." });
      return;
    }

    response.json({ booking });
  } catch (error) {
    next(error);
  }
}

export async function getPublicTicket(request, response, next) {
  const bookingCode = request.params.bookingCode;
  if (!/^RT-(?:[A-F0-9]{12}|[A-F0-9]{24})$/i.test(bookingCode)) {
    response.status(400).json({ error: "Ticket link is invalid." });
    return;
  }

  response.setHeader("Cache-Control", "no-store");
  response.setHeader("X-Robots-Tag", "noindex, nofollow");
  try {
    const ticket = await findPublicTicketByCode(bookingCode);
    if (!ticket) {
      response.status(404).json({
        error: "Confirmed ticket not found. Only paid, confirmed tickets can be scanned.",
      });
      return;
    }

    response.json({ ticket });
  } catch (error) {
    next(error);
  }
}

export async function payForBooking(request, response, next) {
  if (!isUuid(request.params.bookingId)) {
    response.status(400).json({ error: "Booking ID is invalid." });
    return;
  }

  const parsed = paymentSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: "Choose a success or failure test payment outcome.",
    });
    return;
  }

  try {
    const result = await simulatePayment({
      bookingId: request.params.bookingId,
      userId: request.user.id,
      outcome: parsed.data.outcome,
    });
    if (result.error) {
      response.status(result.status).json({ error: result.error });
      return;
    }

    const booking = await findBookingForUser(
      request.params.bookingId,
      request.user.id,
    );
    response.json({
      booking,
      payment: {
        status: result.paymentStatus,
        testMode: result.testMode,
        message:
          result.paymentStatus === "succeeded"
            ? "Simulated test payment succeeded. No real money was charged."
            : "Simulated test payment failed. The held seats have been released.",
      },
    });
  } catch (error) {
    next(error);
  }
}

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}
