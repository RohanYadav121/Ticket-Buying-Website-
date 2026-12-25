import { findUserById } from "../models/authModel.js";

export async function requireAuth(request, response, next) {
  if (!request.session.userId) {
    response.status(401).json({ error: "Please sign in to continue." });
    return;
  }

  try {
    const user = await findUserById(request.session.userId);
    if (!user) {
      request.session.destroy(() => {});
      response.clearCookie("reeltime.sid");
      response.status(401).json({ error: "Please sign in to continue." });
      return;
    }

    request.user = user;
    next();
  } catch (error) {
    next(error);
  }
}
