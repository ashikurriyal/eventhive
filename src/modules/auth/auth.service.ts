import bcrypt from "bcryptjs";
import { pool } from "../../config/db";
import AppError from "../../utils/AppError";
import type { TSignupPayload } from "./auth.validation";

const SALT_ROUNDS = 10;

const signupUserIntoDB = async (payload: TSignupPayload) => {
  const { name, email, password, role } = payload;

  // Check if the email is already registered
  const existingUser = await pool.query(
    `
    SELECT id FROM users WHERE email=$1
    `,
    [email],
  );
  if (existingUser.rowCount) {
    throw new AppError(409, "Email is already registered");
  }

  const hashPassword = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    // Never return the password column
    const result = await pool.query(
      `
      INSERT INTO users (name, email, password, role) VALUES
      ($1, $2, $3, COALESCE($4, 'attendee'))
      RETURNING id, name, email, role, created_at, updated_at
      `,
      [name, email, hashPassword, role ?? null],
    );
    return result.rows[0];
  } catch (error: any) {
    // Two signups with the same email at the same moment -> UNIQUE constraint wins
    if (error?.code === "23505") {
      throw new AppError(409, "Email is already registered");
    }
    throw error;
  }
};

export const authService = {
  signupUserIntoDB,
};
