import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import { appendFile } from "fs";
import { authRouter } from "./modules/auth/auth.route.js";
import { eventRouter } from "./modules/event/event.route.js";
import { bookingRouter } from "./modules/booking/booking.route.js";
import globalErrorHandler from "./middleware/globalErrorHandler.js";

const app: Application = express();

app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "this is root route",
  });
});
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);
app.use(globalErrorHandler);
export default app;
