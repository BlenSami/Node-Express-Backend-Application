import type { NextFunction, Request, Response } from "express";
import type { Role } from "./index.js";
import type { JwtPayload } from "jsonwebtoken";
import jwt from "jsonwebtoken";
import config from "../config/index.js";

const auth = (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token = req.headers.authorization;
      if (!token) {
        return res.status(401).json({
          success: false,
          message: "missing/invalid token!!",
        });
      }
      let decode: string | JwtPayload;
      try {
        decode = jwt.verify(token, config.jwt_secret);
      } catch {
        return res.status(401).json({
          success: false,
          message: "missing/invalid token!!",
        });
      }
      if (
        typeof decode === "string" ||
        typeof decode.id !== "number" ||
        !Number(decode.id) ||
        decode.id <= 0 ||
        (decode.role !== "attendee" && decode.role !== "organizer")
      ) {
        return res.status(401).json({
          success: false,
          message: "Missing/invalid token",
        });
      }
      if (roles.length > 0 && !roles.includes(decode.role)) {
        return res.status(403).json({
          success: false,
          message: "Caller is not an organizer",
        });
      }
      req.user = { id: decode.id, role: decode.role };
      next();
    } catch (error) {
      next(error);
    }
  };
};
export default auth;
