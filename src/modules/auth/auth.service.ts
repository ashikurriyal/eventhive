import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { pool } from "../../config/db.js";
import config from "../../config/env.js";
import AppError from "../../utils/AppError.js";
import type { TLoginPayload, TSignupPayload } from "./auth.validation.js";

const SALT_ROUNDS = 10;

// Used when the email does not exist, so a failed login always takes the same time
// (prevents attackers from discovering registered emails by measuring response time)
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", SALT_ROUNDS);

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

const loginUserIntoDB = async (payload: TLoginPayload) => {
  // Check if the user exists
  // Check if the password matches
  // If both pass, generate the JWT token

  const { email, password } = payload;

  const user = await pool.query(
    `
    SELECT id, name, email, password, role FROM users WHERE email=$1
    `,
    [email],
  );
  const foundUser = user.rows[0];

  const matchPassword = await bcrypt.compare(
    password,
    foundUser ? foundUser.password : DUMMY_HASH,
  );

  // Same message for "no such email" and "wrong password"
  if (!foundUser || !matchPassword) {
    throw new AppError(401, "Invalid email or password");
  }

  const jwtPayload = {
    id: foundUser.id,
    role: foundUser.role,
  };

  const token = jwt.sign(jwtPayload, config.jwt_secret, {
    expiresIn: config.jwt_expires_in as SignOptions["expiresIn"],
  } as SignOptions);

  return {
    token,
    user: {
      id: foundUser.id,
      name: foundUser.name,
      email: foundUser.email,
      role: foundUser.role,
    },
  };
};

export const authService = {
  signupUserIntoDB,
  loginUserIntoDB,
};
