import "dotenv/config";
import app from "./app.js";
import pool from "./db/pool.js";
import { startBookingExpiryWorker } from "./services/bookingExpiryWorker.js";

const port = Number(process.env.PORT) || 3000;
const expiryTimer = startBookingExpiryWorker();
const server = app.listen(port, () => {
  console.log(`Movie booking API listening on http://localhost:${port}`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    clearInterval(expiryTimer);
    server.close(() => {
      pool.end().then(() => process.exit(0)).catch((error) => {
        console.error("Could not close the database pool cleanly:", error);
        process.exit(1);
      });
    });
  });
}
