import { pool } from "../../config/db.js";
import type { TCreateEventPayload } from "./event.validation.js";

const createEventIntoDB = async (
  payload: TCreateEventPayload,
  organizerId: number,
) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  // organizer_id comes from the JWT (req.user.id), never from the request body
  // available_seats starts equal to total_seats ($6 is used twice)
  const result = await pool.query(
    `
    INSERT INTO events
      (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
    VALUES
      ($1, $2, $3, $4, $5, $6, $6, $7, $8)
    RETURNING *
    `,
    [title, description, category, date, location, total_seats, price, organizerId],
  );

  return result.rows[0];
};

const getAllEventsFromDB = async (search?: string) => {
  const searchTerm = search?.trim();

  if (!searchTerm) {
    const result = await pool.query(`
      SELECT * FROM events ORDER BY created_at DESC, id DESC
    `);
    return result.rows;
  }

  // Escape LIKE wildcards so "%" and "_" typed by the user are matched literally.
  // The "%" for "partial match" is added to the VALUE, never to the SQL text.
  const escaped = searchTerm.replace(/[\\%_]/g, "\\$&");

  const result = await pool.query(
    `
    SELECT * FROM events
    WHERE title ILIKE $1 OR description ILIKE $1
    ORDER BY created_at DESC, id DESC
    `,
    [`%${escaped}%`],
  );
  return result.rows;
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
};
