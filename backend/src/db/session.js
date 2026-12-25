import connectPgSimple from "connect-pg-simple";
import session from "express-session";
import pool from "./pool.js";

const PgSessionStore = connectPgSimple(session);
const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret || sessionSecret.length < 32) {
  throw new Error("SESSION_SECRET must contain at least 32 characters.");
}

export const sessionMiddleware = session({
  name: "reeltime.sid",
  secret: sessionSecret,
  store: new PgSessionStore({
    pool,
    tableName: "user_sessions",
    createTableIfMissing: false,
  }),
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  },
});
