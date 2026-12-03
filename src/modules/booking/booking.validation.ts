import { z } from "zod";

const PG_INT_MAX = 2147483647;

export const createBookingSchema = z.object({
  event_id: z
    .number({ error: "Event id must be a number" })
    .int("Event id must be a whole number")
    .positive("Event id must be a positive number")
    .max(PG_INT_MAX, "Event id is out of range"),
  tickets_booked: z
    .number({ error: "Tickets booked must be a number" })
    .int("Tickets booked must be a whole number")
    .min(1, "Must be at least 1")
    .max(PG_INT_MAX, "Tickets booked is too large"),
});

export type TCreateBookingPayload = z.infer<typeof createBookingSchema>;
