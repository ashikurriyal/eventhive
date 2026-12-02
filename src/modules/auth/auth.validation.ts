import { z } from "zod";
import { ROLES } from "../../types";

export const signupSchema = z.object({
  name: z
    .string({ error: "Name is required" })
    .trim()
    .min(1, "Name is required")
    .max(255, "Name must be at most 255 characters"),
  email: z
    .string({ error: "Email is required" })
    .trim()
    .email("Invalid email address")
    .max(255, "Email must be at most 255 characters"),
  password: z
    .string({ error: "Password is required" })
    .min(6, "Password must be at least 6 characters"),
  role: z
    .enum(ROLES, { error: "Role must be either 'attendee' or 'organizer'" })
    .optional(),
});

export type TSignupPayload = z.infer<typeof signupSchema>;
