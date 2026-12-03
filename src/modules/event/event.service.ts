import { pool } from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import withTransaction from "../../utils/withTransaction.js";
import type { TAuthUser } from "../../types/index.js";
import type {
  TCreateEventPayload,
  TUpdateEventPayload,
} from "./event.validation.js";

// Columns an organizer is allowed to change (whitelist for the dynamic UPDATE)
const UPDATABLE_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
] as const;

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

const getSingleEventFromDB = async (id: number) => {
  // JOIN users to attach the organizer as a nested object
  const result = await pool.query(
    `
    SELECT
      e.id, e.title, e.description, e.category, e.date, e.location,
      e.total_seats, e.available_seats, e.price, e.organizer_id,
      json_build_object('id', u.id, 'name', u.name, 'email', u.email) AS organizer,
      e.created_at, e.updated_at
    FROM events e
    JOIN users u ON u.id = e.organizer_id
    WHERE e.id = $1
    `,
    [id],
  );

  if (result.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }

  return result.rows[0];
};

const updateEventIntoDB = async (
  id: number,
  payload: TUpdateEventPayload,
  user: TAuthUser,
) => {
  return withTransaction(async (client) => {
    // 1 -> Does the event exist? (FOR UPDATE locks the row until COMMIT,
    //      so no booking can change the seats while we recalculate them)
    const eventResult = await client.query(
      `
      SELECT * FROM events WHERE id = $1 FOR UPDATE
      `,
      [id],
    );
    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }

    // 2 -> Is the caller the organizer who created it?
    if (event.organizer_id !== user.id) {
      throw new AppError(403, "Forbidden: you can only update your own events");
    }

    // 3 -> Build "SET column = $n" only for the fields that were sent.
    //      Column names come from OUR whitelist; user values go in $1, $2, ...
    const setClauses: string[] = [];
    const values: unknown[] = [];

    for (const field of UPDATABLE_FIELDS) {
      const value = payload[field];
      if (value !== undefined) {
        values.push(value);
        setClauses.push(`${field} = $${values.length}`);
      }
    }

    // 4 -> Seat adjustment: available_seats = new total_seats - tickets already sold
    if (payload.total_seats !== undefined) {
      const soldResult = await client.query(
        `
        SELECT COALESCE(SUM(tickets_booked), 0) AS sold
        FROM bookings
        WHERE event_id = $1 AND status = 'confirmed'
        `,
        [id],
      );
      const sold = Number(soldResult.rows[0].sold);
      const newAvailableSeats = payload.total_seats - sold;

      if (newAvailableSeats < 0) {
        throw new AppError(
          400,
          `Total seats cannot be less than the ${sold} tickets already sold`,
        );
      }

      values.push(newAvailableSeats);
      setClauses.push(`available_seats = $${values.length}`);
    }

    values.push(id);
    const result = await client.query(
      `
      UPDATE events
      SET ${setClauses.join(", ")}, updated_at = NOW()
      WHERE id = $${values.length}
      RETURNING *
      `,
      values,
    );

    return result.rows[0];
  });
};

const deleteEventFromDB = async (id: number, user: TAuthUser) => {
  await withTransaction(async (client) => {
    // 1 -> Does the event exist? (lock it so no booking can be added meanwhile)
    const eventResult = await client.query(
      `
      SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE
      `,
      [id],
    );
    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }

    // 2 -> Is the caller the organizer who created it?
    if (event.organizer_id !== user.id) {
      throw new AppError(403, "Forbidden: you can only delete your own events");
    }

    // 3 -> Keep booking history: block deletion while confirmed bookings exist
    const confirmed = await client.query(
      `
      SELECT EXISTS (
        SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed'
      ) AS has_confirmed
      `,
      [id],
    );
    if (confirmed.rows[0].has_confirmed) {
      throw new AppError(
        400,
        "Cannot delete an event that has confirmed bookings",
      );
    }

    // 4 -> Delete (cancelled bookings are removed by ON DELETE CASCADE)
    await client.query(
      `
      DELETE FROM events WHERE id = $1
      `,
      [id],
    );
  });
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getSingleEventFromDB,
  updateEventIntoDB,
  deleteEventFromDB,
};
