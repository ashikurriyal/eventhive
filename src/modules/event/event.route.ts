import { Router } from "express";
import { eventController } from "./event.controller";
import auth from "../../middleware/auth.middleware";
import validateRequest from "../../middleware/validateRequest";
import { USER_ROLE } from "../../types";
import {
  createEventSchema,
  getAllEventsQuerySchema,
} from "./event.validation";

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
