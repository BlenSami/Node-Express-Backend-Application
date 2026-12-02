import type { Request, Response } from "express";
import { bookingService } from "./booking.service.js";
import { eventService } from "../event/event.service.js";

const createBooking = async (req: Request, res: Response) => {
  try {
    const { event_id, tickets_booked } = req.body ?? {};
    if (
      !Number.isInteger(event_id) ||
      event_id <= 0 ||
      !Number.isInteger(tickets_booked) ||
      tickets_booked <= 0
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Validation failure" });
    }
    const event = (await eventService.getSingleIdFromDB(event_id)).rows[0];
    if (!event) {
      return res
        .status(404)
        .json({ success: false, message: "Event not found" });
    }
    if (event.organizer_id === req.user!.id) {
      return res.status(403).json({
        success: false,
        message: "Organizers cannot book their own events",
      });
    }
    if (new Date(event.date) <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Event has already passed",
      });
    }
    const booking = await bookingService.createBookingIntoDB(
      event_id,
      req.user!.id,
      tickets_booked,
    );

    if (booking === undefined) {
      return res.status(400).json({
        success: false,
        message: "Sold out / insufficient seats",
      });
    }
    return res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: booking,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: error?.message,
    });
  }
};

const getUserBooking = async (req: Request, res: Response) => {
  try {
    const result = await bookingService.getUserBookingFromDB(req.user!.id);

    const data = result.rows.map((row) => ({
      id: row.id,
      event: {
        id: row.event_id,
        title: row.title,
        date: row.date,
        location: row.location,
      },
      tickets_booked: row.tickets_booked,
      total_price: row.total_price,
      status: row.status,
      created_at: row.created_at,
    }));

    return res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: data,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error?.message });
  }
};

const cancelBooking = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid id",
      });
    }

    const booking = (await bookingService.getSingleBookingFromDB(id)).rows[0];
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }
    if (booking.attendee_id !== req.user!.id) {
      return res.status(403).json({
        success: false,
        message: "Booking belongs to another user",
      });
    }

    if (booking.status === "cancelled") {
      return res.status(409).json({
        success: false,
        message: "Booking is already cancelled",
      });
    }

    if (new Date(booking.event_date) <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Booking cannot be cancelled after the event has started",
      });
    }

    const cancelled = await bookingService.cancelBookingIntoDB(id);
    if (cancelled === undefined) {
      return res.status(409).json({
        success: false,
        message: "Booking is already cancelled",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: cancelled,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
export const bookingController = {
  createBooking,
  getUserBooking,
  cancelBooking,
};
