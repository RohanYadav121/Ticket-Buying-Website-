import bcrypt from "bcryptjs";
import { z } from "zod";
import {
  createUser,
  findUserByEmail,
  findUserBookings,
  updateUserName,
} from "../models/authModel.js";

const registrationSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  password: z
    .string()
    .min(12)
    .max(72)
    .refine((value) => Buffer.byteLength(value, "utf8") <= 72),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(72),
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(120),
});

const saltRounds = 12;
const dummyPasswordHash = bcrypt.hash("unmatched-account-password", saltRounds);

export async function register(request, response, next) {
  const parsed = registrationSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: "Enter a name, valid email, and password with at least 12 characters.",
    });
    return;
  }

  try {
    const passwordHash = await bcrypt.hash(parsed.data.password, saltRounds);
    const user = await createUser({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
    });

    await startUserSession(request, user.id);
    response.status(201).json({ user: publicUser(user) });
  } catch (error) {
    if (error.code === "23505") {
      response.status(409).json({ error: "An account with that email already exists." });
      return;
    }

    next(error);
  }
}

export async function login(request, response, next) {
  const parsed = loginSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Enter a valid email and password." });
    return;
  }

  try {
    const user = await findUserByEmail(parsed.data.email);
    const passwordHash = user ? user.password_hash : await dummyPasswordHash;
    const passwordMatches = await bcrypt.compare(
      parsed.data.password,
      passwordHash,
    );

    if (!user || !passwordMatches) {
      response.status(401).json({ error: "Email or password is incorrect." });
      return;
    }

    await startUserSession(request, user.id);
    response.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function logout(request, response, next) {
  request.session.destroy((error) => {
    if (error) {
      next(error);
      return;
    }

    response.clearCookie("reeltime.sid", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    });
    response.status(204).end();
  });
}

export function getCurrentUser(request, response) {
  response.json({ user: publicUser(request.user) });
}

export async function updateProfile(request, response, next) {
  const parsed = profileSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: "Name must be between 2 and 120 characters." });
    return;
  }

  try {
    const user = await updateUserName(request.user.id, parsed.data.name);
    if (!user) {
      response.status(404).json({ error: "Account not found." });
      return;
    }

    response.json({ user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function getBookingHistory(request, response, next) {
  try {
    const bookings = await findUserBookings(request.user.id);
    response.json({ bookings });
  } catch (error) {
    next(error);
  }
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.created_at,
  };
}

function startUserSession(request, userId) {
  return new Promise((resolve, reject) => {
    request.session.regenerate((regenerateError) => {
      if (regenerateError) {
        reject(regenerateError);
        return;
      }

      request.session.userId = userId;
      request.session.save((saveError) => {
        if (saveError) {
          reject(saveError);
          return;
        }

        resolve();
      });
    });
  });
}
