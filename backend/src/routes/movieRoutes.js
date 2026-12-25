import { Router } from "express";
import { getMovie, listMovies } from "../controllers/movieController.js";
import { listMovieShows } from "../controllers/showController.js";

const router = Router();

router.get("/", listMovies);
router.get("/:slug/shows", listMovieShows);
router.get("/:slug", getMovie);

export default router;
