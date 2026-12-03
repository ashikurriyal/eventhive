import { z } from "zod";

const PG_INT_MAX = 2147483647;
const PRICE_MAX = 99999999.99; // NUMERIC(10, 2)

const title = z
  .string({ error: "Title is required" })
  .trim()
  .min(1, "Title is required")
  .max(255, "Title must be at most 255 characters");

const description = z
  .string({ error: "Description is required" })
  .trim()
  .min(1, "Description is required");

const category = z
  .string({ error: "Category is required" })
  .trim()
  .min(1, "Category is required")
  .max(100, "Category must be at most 100 characters");

const date = z
  .string({ error: "Date is required" })
  .trim()
  .min(1, "Date is required")
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: "Date must be a valid date-time (e.g. 2026-12-10T10:00:00.000Z)",
  });

const location = z
  .string({ error: "Location is required" })
  .trim()
  .min(1, "Location is required")
  .max(255, "Location must be at most 255 characters");

const total_seats = z
  .number({ error: "Total seats must be a number" })
  .int("Total seats must be a whole number")
  .positive("Total seats must be greater than 0")
  .max(PG_INT_MAX, "Total seats is too large");

const price = z
  .number({ error: "Price must be a number" })
  .min(0, "Price must be 0 or greater")
  .max(PRICE_MAX, "Price is too large")
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, {
    message: "Price can have at most 2 decimal places",
  });

export const createEventSchema = z.object({
  title,
  description,
  category,
  date,
  location,
  total_seats,
  price,
});

// Same rules as create, but every field is optional (at least one is required)
export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message:
      "At least one field is required: title, description, category, date, location, total_seats, price",
  });

export const getAllEventsQuerySchema = z.object({
  search: z.string({ error: "Search must be a single text value" }).optional(),
});

export type TCreateEventPayload = z.infer<typeof createEventSchema>;
export type TUpdateEventPayload = z.infer<typeof updateEventSchema>;
