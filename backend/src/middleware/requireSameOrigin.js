export function requireSameOrigin(request, response, next) {
  const allowedOrigin = process.env.FRONTEND_URL || "http://localhost:5173";

  if (request.get("origin") !== allowedOrigin) {
    response.status(403).json({ error: "Request origin is not allowed." });
    return;
  }

  next();
}
