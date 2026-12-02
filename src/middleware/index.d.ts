import Request from "express";

export type Role = "attendee" | "organizer";

declare global {
  namespace Express {
    interface Request {
      user?: { id: number; role: Role };
    }
  }
}
