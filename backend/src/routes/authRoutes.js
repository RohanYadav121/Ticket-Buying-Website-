import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import {
  getBookingHistory,
  getCurrentUser,
  login,
  logout,
  register,
  updateProfile,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireSameOrigin } from "../middleware/requireSameOrigin.js";

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many sign-in attempts. Try again later." },
});
const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many registration attempts. Try again later." },
});

router.post("/register", requireSameOrigin, registrationLimiter, register);
router.post("/login", requireSameOrigin, loginLimiter, login);
router.post("/logout", requireSameOrigin, requireAuth, logout);
router.get("/me", requireAuth, getCurrentUser);
router.patch("/me", requireSameOrigin, requireAuth, updateProfile);
router.get("/me/bookings", requireAuth, getBookingHistory);

export default router;
