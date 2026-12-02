import { Router } from "express";
import { eventController } from "./event.controller.js";
import auth from "../../middleware/auth.js";

const router = Router();

router.get("/", eventController.getAllEvents);
router.post("/", auth("organizer"), eventController.createEvent);
router.get("/:id", auth("organizer"), eventController.getSingleEvent);
router.patch("/:id", auth("organizer"), eventController.updateEvent);
router.delete("/:id", auth("organizer"), eventController.deleteEvent);

export const eventRouter = router;
