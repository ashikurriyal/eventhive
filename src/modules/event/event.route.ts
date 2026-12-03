import { Router } from "express";
import { eventController } from "./event.controller.js";
import auth from "../../middleware/auth.middleware.js";
import validateRequest from "../../middleware/validateRequest.js";
import { USER_ROLE } from "../../types/index.js";
import {
  createEventSchema,
  getAllEventsQuerySchema,
} from "./event.validation.js";

const router = Router();

// /api/v1/events
router.post(
  "/",
  auth(USER_ROLE.organizer),
  validateRequest({ body: createEventSchema }),
  eventController.createEvent,
);

router.get(
  "/",
  validateRequest({ query: getAllEventsQuerySchema }),
  eventController.getAllEvents,
);

export const eventRoute = router;
