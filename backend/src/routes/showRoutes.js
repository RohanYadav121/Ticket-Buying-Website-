import { Router } from "express";
import { getShowSeats } from "../controllers/showController.js";

const router = Router();

router.get("/:showId/seats", getShowSeats);

export default router;
