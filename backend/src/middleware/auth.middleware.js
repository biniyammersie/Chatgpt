import { verifyToken } from "../utils/auth.js";

/**
 * Express middleware that requires a valid Bearer token.
 * Attaches `req.user` = { id, name, email, isGuest }.
 */
export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const [scheme, token] = authHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({
      success: false,
      message: "Authentication required. Please sign in.",
    });
  }

  const decoded = verifyToken(token);
  if (!decoded || !decoded.id) {
    return res.status(401).json({
      success: false,
      message: "Session expired or invalid. Please sign in again.",
    });
  }

  req.user = {
    id: decoded.id,
    name: decoded.name,
    email: decoded.email,
    isGuest: Boolean(decoded.isGuest),
  };

  next();
}
