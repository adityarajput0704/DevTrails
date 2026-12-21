import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function requireAuth(req, res, next) {
  const authorization = req.headers.authorization;
  const match =
    typeof authorization === "string" && /^Bearer\s+(\S+)$/i.exec(authorization);

  if (!match) {
    return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Please log in." } });
  }

  let payload;
  try {
    payload = jwt.verify(match[1], process.env.JWT_SECRET);
  } catch {
    res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Please log in." } });
    return;
  }

  if (typeof payload !== "object" || typeof payload.sub !== "string") {
    return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Please log in." } });
  }

  const userExists = await User.exists({ _id: payload.sub });
  if (!userExists) {
    return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Please log in." } });
  }

  req.userId = payload.sub;
  next();
}