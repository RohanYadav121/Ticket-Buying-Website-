import { releaseExpiredBookings } from "../models/bookingModel.js";

const cleanupIntervalMs = 15_000;

export function startBookingExpiryWorker() {
  const cleanup = () => {
    releaseExpiredBookings().catch((error) => {
      console.error("Could not release expired booking seats:", error);
    });
  };

  cleanup();
  return setInterval(cleanup, cleanupIntervalMs);
}
