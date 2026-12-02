import { z } from "zod";

// PostgreSQL INT max value: larger ids would crash the query instead of returning 400/404
const PG_INT_MAX = 2147483647;

// Validates the ":id" route param -> "400 invalid id" for values like "abc", "0", "-1", "1.5"
export const idParamSchema = z.object({
  id: z.coerce
    .number({ error: "id must be a positive integer" })
    .int("id must be a positive integer")
    .positive("id must be a positive integer")
    .max(PG_INT_MAX, "id is out of range"),
});
