import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/env.js";
import { pool } from "../config/db.js";
import AppError from "../utils/AppError.js";
import type { Role } from "../types/index.js";

// Accepts both "Authorization: Bearer <token>" and "Authorization: <token>"
const extractToken = (header: string): string | null => {
  const parts = header.trim().split(/\s+/);

  if (parts.length === 1) return parts[0] || null;
  if (parts.length === 2 && parts[0]?.toLowerCase() === "bearer") {
    return parts[1] || null;
  }
  return null;
};

// Usage: auth()                    -> any logged-in user
//        auth(USER_ROLE.organizer) -> organizers only
const auth = (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    // 1 -> Check if the token exists
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      throw new AppError(401, "Unauthorized access: token is missing");
    }

    const token = extractToken(authHeader);
    if (!token) {
      throw new AppError(401, "Unauthorized access: malformed token");
    }

    // 2 -> Verify the token (signature + expiry)
    let decoded: JwtPayload;
    try {
      const verified = jwt.verify(token, config.jwt_secret, {
        algorithms: ["HS256"],
      });
      if (typeof verified === "string") {
        throw new Error("Invalid token payload");
      }
      decoded = verified;
    } catch (error: any) {
      if (error?.name === "TokenExpiredError") {
        throw new AppError(401, "Unauthorized access: token has expired");
      }
      throw new AppError(401, "Unauthorized access: invalid token");
    }

    // 3 -> Check if the user still exists (token could belong to a deleted user)
    const user = await pool.query(
      `
      SELECT id, role FROM users WHERE id=$1
      `,
      [decoded.id],
    );
    const foundUser = user.rows[0];
    if (!foundUser) {
      throw new AppError(401, "Unauthorized access: user no longer exists");
    }

    // 4 -> Check the role (valid token but wrong role -> 403)
    if (roles.length && !roles.includes(foundUser.role)) {
      throw new AppError(
        403,
        "Forbidden: you do not have permission to perform this action",
      );
    }

    // 5 -> Attach the user to the request for controllers/services
    req.user = { id: foundUser.id, role: foundUser.role };

    next();
  };
};

export default auth;
