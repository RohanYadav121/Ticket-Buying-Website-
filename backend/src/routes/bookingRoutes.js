import { Router } from "express";
import {
  createBooking,
  getBooking,
  payForBooking,
} from "../controllers/bookingController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireSameOrigin } from "../middleware/requireSameOrigin.js";

const router = Router();

router.use(requireAuth);
router.post("/", requireSameOrigin, createBooking);
router.get("/:bookingId", getBooking);
router.post("/:bookingId/test-payment", requireSameOrigin, payForBooking);

export default router;
