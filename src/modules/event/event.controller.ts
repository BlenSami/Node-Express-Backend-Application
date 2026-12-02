import type { Request, Response } from "express";
import { eventService } from "./event.service";

const createEvent = async (req: Request, res: Response) => {
  const { title, description, category, date, location, total_seats, price } =
    req.body;
  const createEvent = await eventService.createEventIntoDB({
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
    organizer_id: req.user!.id,
  });
  return res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: createEvent,
  });
};

const getAllEvents = async (req: Request, res: Response) => {
  const events = await eventService.getAllEventsIntoDB();

  return res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events.rows,
  });
};

const getSingleEvent = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid id",
      });
    }
    const event = await eventService.getSingleIdFromDB(id);
    if (!event.rows[0]) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }
    const {
      organizer_name,
      organizer_email,
      created_at,
      updated_at,
      ...eventDetails
    } = event.rows[0];
    return res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: {
        ...eventDetails,
        organizer: {
          id: eventDetails.organizer_id,
          name: organizer_name,
          email: organizer_email,
        },
        created_at,
        updated_at,
      },
    });
  } catch (error) {}
};

const updateEvent = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({
        success: false,
        message: "validation failure",
      });
    }
    const { title, description, category, date, location, total_seats, price } =
      req.body ?? {};

    if (
      title === undefined &&
      description === undefined &&
      category === undefined &&
      date === undefined &&
      location === undefined &&
      total_seats === undefined &&
      price === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Empty body",
      });
    }
    const event = await eventService.getSingleIdFromDB(id);
    if (!event.rows[0]) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }
    if (event.rows[0].organizer_id !== req.user!.id) {
      return res.status(403).json({
        success: false,
        message: "Caller is not the owner this event",
      });
    }

    const result = await eventService.updateEventIntoDB(id, req.body);
    if (!result) {
      return res.status(400).json({
        success: false,
        message: "total_seats cannot be lower than tickets already sold",
      });
    }
    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: error?.message,
    });
  }
};

const deleteEvent = async (req: Request, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid id",
      });
    }
    const event = await eventService.getSingleIdFromDB(id);
    if (!event.rows[0]) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }
    if (event.rows[0].organizer_id !== req.user!.id) {
      return res.status(403).json({
        success: false,
        message: "Caller is not the owner this event",
      });
    }
    const deleted = await eventService.deleteEventFromDB(id);
    if (!deleted) {
      return res.status(409).json({
        success: false,
        message: "Event has confirmed bookings and cannot be deleted",
      });
    }
    return res.status(200).json({
      success: true,
      message: "Event deleted successfully",
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
export const eventController = {
  getAllEvents,
  createEvent,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
