import jwt from "jsonwebtoken";

export function requireAuth(req, res, next) {
  const authorization = req.headers.authorization;
  const match =
    typeof authorization === "string" && /^Bearer\s+(\S+)$/i.exec(authorization);

  if (!match) {
    return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Please log in." } });
  }

  try {
    req.userId = jwt.verify(match[1], process.env.JWT_SECRET).sub;
    next();
  } catch {
    res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Please log in." } });
  }
}