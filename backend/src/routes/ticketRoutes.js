import { Router } from "express";
import { getPublicTicket } from "../controllers/bookingController.js";

const router = Router();

router.get("/:bookingCode", getPublicTicket);

export default router;
