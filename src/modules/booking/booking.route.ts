import { Router } from "express";
import { bookingController } from "./booking.controller.js";
import auth from "../../middleware/auth.middleware.js";
import validateRequest from "../../middleware/validateRequest.js";
import { USER_ROLE } from "../../types/index.js";
import { idParamSchema } from "../../utils/commonSchemas.js";
import { createBookingSchema } from "./booking.validation.js";

const router = Router();

// /api/v1/bookings
router.post(
  "/",
  auth(USER_ROLE.attendee, USER_ROLE.organizer),
  validateRequest({ body: createBookingSchema }),
  bookingController.createBooking,
);

router.get("/", auth(), bookingController.getMyBookings);

// /api/v1/bookings/:id/cancel
router.patch(
  "/:id/cancel",
  auth(),
  validateRequest({ params: idParamSchema }),
  bookingController.cancelBooking,
);

export const bookingRoute = router;
