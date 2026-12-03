import { Router } from "express";
import { eventController } from "./event.controller.js";
import auth from "../../middleware/auth.middleware.js";
import validateRequest from "../../middleware/validateRequest.js";
import { USER_ROLE } from "../../types/index.js";
import { idParamSchema } from "../../utils/commonSchemas.js";
import {
  createEventSchema,
  getAllEventsQuerySchema,
  updateEventSchema,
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

// /api/v1/events/:id
router.get(
  "/:id",
  validateRequest({ params: idParamSchema }),
  eventController.getSingleEvent,
);

// auth() = any logged-in user: the service checks 404 (exists) first, then 403 (owner)
router.patch(
  "/:id",
  auth(),
  validateRequest({ params: idParamSchema, body: updateEventSchema }),
  eventController.updateEvent,
);

router.delete(
  "/:id",
  auth(),
  validateRequest({ params: idParamSchema }),
  eventController.deleteEvent,
);

export const eventRoute = router;
