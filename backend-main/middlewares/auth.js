import { verifyJwtToken } from "../utils/jwt.js";
import { createError } from "../utils/createError.js";

export const verifyToken = (req, res, next) => {
  const token = req.cookies?.token;
  if (!token) return next(createError("Authentication token required", 401));

  try {
    req.user = verifyJwtToken(token);
    next();
  } catch {
    next(createError("Invalid or expired token", 401));
  }
};

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) {
    return next(createError("Authentication token required", 401));
  }

  if (!roles.includes(req.user.role)) {
    return next(createError("Forbidden", 403));
  }

  next();
};
