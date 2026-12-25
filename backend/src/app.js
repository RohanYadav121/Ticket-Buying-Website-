import "dotenv/config";
import express from "express";
import cors from "cors";
import adminRoutes from "./routes/adminRoutes.js";
import { queryDatabase } from "./db/pool.js";
import { sessionMiddleware } from "./db/session.js";
import authRoutes from "./routes/authRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import movieRoutes from "./routes/movieRoutes.js";
import showRoutes from "./routes/showRoutes.js";
import ticketRoutes from "./routes/ticketRoutes.js";
import { listCities } from "./controllers/showController.js";
import { uploadsDirectory } from "./services/posterStorage.js";

const app = express();
const frontendOrigin = process.env.FRONTEND_URL || "http://localhost:5173";

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(
  cors({
    origin: frontendOrigin,
    credentials: true,
  }),
);
app.use(
  "/uploads",
  express.static(uploadsDirectory, {
    dotfiles: "deny",
    index: false,
    maxAge: "1d",
    setHeaders: (response) => {
      response.setHeader("X-Content-Type-Options", "nosniff");
    },
  }),
);
app.use(express.json({ limit: "16kb" }));
app.use(sessionMiddleware);

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok", message: "Movie booking API is running." });
});

app.get("/api/health/database", async (_request, response, next) => {
  try {
    await queryDatabase("SELECT 1");
    response.json({ status: "ok", database: "connected" });
  } catch (error) {
    next(error);
  }
});

app.use("/api/auth", (_request, response, next) => {
  response.setHeader("Cache-Control", "no-store");
  next();
});
app.use("/api/auth", authRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/admin", (_request, response, next) => {
  response.setHeader("Cache-Control", "no-store");
  next();
});
app.use("/api/admin", adminRoutes);
app.get("/api/cities", listCities);
app.use("/api/movies", movieRoutes);
app.use("/api/shows", showRoutes);
app.use("/api", (_request, response) => {
  response.status(404).json({ error: "API route not found." });
});

app.use((error, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error.code === "LIMIT_FILE_SIZE") {
    response.status(413).json({ error: "Poster images must be 5 MB or smaller." });
    return;
  }
  if (error.name === "MulterError") {
    response.status(400).json({
      error: "Upload one poster image and keep each form field within the allowed size.",
    });
    return;
  }
  if (error.code === "UPLOAD_UNSUPPORTED") {
    response.status(400).json({
      error: "Poster must be a JPEG, PNG, or WebP image.",
    });
    return;
  }
  if (error.code === "CLOUDINARY_CONFIG_MISSING") {
    response.status(503).json({
      error: "Poster storage is not configured. Contact the administrator.",
    });
    return;
  }

  console.error("API request failed:", error);
  const databaseUnavailable =
    error.code === "DATABASE_CONFIG_MISSING" ||
    error.code === "ECONNREFUSED" ||
    error.code === "ETIMEDOUT" ||
    ["28P01", "3D000", "57P03"].includes(error.code) ||
    (typeof error.code === "string" && error.code.startsWith("08"));

  response.status(databaseUnavailable ? 503 : 500).json({
    error: databaseUnavailable
      ? "Movie data is temporarily unavailable. Check the PostgreSQL connection."
      : "An unexpected server error occurred.",
  });
});

export default app;
