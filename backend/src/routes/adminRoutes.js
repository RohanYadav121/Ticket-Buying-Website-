import { Router } from "express";
import multer from "multer";
import {
  createMovie,
  createScreen,
  createShow,
  createTheatre,
  deleteScreen,
  deleteTheatre,
  deleteMovie,
  getBookings,
  getDashboardOverview,
  getMovieList,
  getShowSeats,
  getShowList,
  getTheatreList,
  getUserList,
  updateScreen,
  updateTheatre,
  updateMovie,
} from "../controllers/adminController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireSameOrigin } from "../middleware/requireSameOrigin.js";

const router = Router();
const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 20,
    fieldSize: 10 * 1024,
  },
  fileFilter: (_request, file, callback) => {
    if (allowedImageTypes.has(file.mimetype)) {
      callback(null, true);
      return;
    }

    const error = new Error("Poster must be a JPEG, PNG, or WebP image.");
    error.code = "UPLOAD_UNSUPPORTED";
    callback(error);
  },
});

router.use(requireAuth, requireAdmin);

router.get("/overview", getDashboardOverview);
router.get("/movies", getMovieList);
router.post("/movies", requireSameOrigin, upload.single("poster"), createMovie);
router.put(
  "/movies/:movieId",
  requireSameOrigin,
  upload.single("poster"),
  updateMovie,
);
router.delete("/movies/:movieId", requireSameOrigin, deleteMovie);
router.get("/theatres", getTheatreList);
router.post("/theatres", requireSameOrigin, createTheatre);
router.put("/theatres/:theatreId", requireSameOrigin, updateTheatre);
router.delete("/theatres/:theatreId", requireSameOrigin, deleteTheatre);
router.post("/screens", requireSameOrigin, createScreen);
router.put("/screens/:screenId", requireSameOrigin, updateScreen);
router.delete("/screens/:screenId", requireSameOrigin, deleteScreen);
router.get("/shows", getShowList);
router.post("/shows", requireSameOrigin, createShow);
router.get("/shows/:showId/seats", getShowSeats);
router.get("/bookings", getBookings);
router.get("/users", getUserList);

export default router;
