import { pool } from "../../config/db.js";
import AppError from "../../utils/AppError.js";
import withTransaction from "../../utils/withTransaction.js";
import type { TAuthUser } from "../../types/index.js";
import type { TCreateBookingPayload } from "./booking.validation.js";

const createBookingIntoDB = async (
  payload: TCreateBookingPayload,
  user: TAuthUser,
) => {
  const { event_id, tickets_booked } = payload;

  return withTransaction(async (client) => {
    // 1 -> Find the event and LOCK its row until COMMIT.
    //      Two people booking the last seat at the same time are processed one after the other.
    const eventResult = await client.query(
      `
      SELECT id, organizer_id, date, available_seats, price
      FROM events WHERE id = $1 FOR UPDATE
      `,
      [event_id],
    );
    const event = eventResult.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }

    // 2 -> Organizers cannot book their own events
    if (event.organizer_id === user.id) {
      throw new AppError(403, "Forbidden: you cannot book tickets for your own event");
    }

    // 3 -> The event must not have already passed
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Cannot book tickets for an event that has already passed");
    }

    // 4 -> Enough seats left?
    if (event.available_seats < tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    // 5 & 6 -> Decrement seats, then insert the booking.
    //          total_price is calculated by PostgreSQL in exact NUMERIC math
    //          (price arrives as the string "1500.00", no JavaScript float rounding).
    await client.query(
      `
      UPDATE events
      SET available_seats = available_seats - $1, updated_at = NOW()
      WHERE id = $2
      `,
      [tickets_booked, event_id],
    );

    const bookingResult = await client.query(
      `
      INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
      VALUES ($1, $2, $3::int, $4::numeric * $3::int)
      RETURNING *
      `,
      [event_id, user.id, tickets_booked, event.price],
    );

    return bookingResult.rows[0];
  });
};

const getMyBookingsFromDB = async (userId: number) => {
  const result = await pool.query(
    `
    SELECT
      b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
      e.id AS event_id, e.title AS event_title,
      e.date AS event_date, e.location AS event_location
    FROM bookings b
    JOIN events e ON e.id = b.event_id
    WHERE b.attendee_id = $1
    ORDER BY b.created_at DESC, b.id DESC
    `,
    [userId],
  );

  // Shape each row into the nested "event" object the API returns
  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancelBookingIntoDB = async (id: number, user: TAuthUser) => {
  return withTransaction(async (client) => {
    // 1 -> Does the booking exist?
    const found = await client.query(
      `
      SELECT event_id FROM bookings WHERE id = $1
      `,
      [id],
    );
    if (found.rowCount === 0) {
      throw new AppError(404, "Booking not found");
    }

    // Lock the event first, then the booking (same order as booking/updating events)
    const eventResult = await client.query(
      `
      SELECT id, date FROM events WHERE id = $1 FOR UPDATE
      `,
      [found.rows[0].event_id],
    );
    const bookingResult = await client.query(
      `
      SELECT * FROM bookings WHERE id = $1 FOR UPDATE
      `,
      [id],
    );
    const event = eventResult.rows[0];
    const booking = bookingResult.rows[0];

    // 1 (cont.) -> Only the owner of the booking can cancel it
    if (booking.attendee_id !== user.id) {
      throw new AppError(403, "Forbidden: you can only cancel your own bookings");
    }

    // 2 -> Already cancelled?
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }

    // 3 -> Cannot cancel after the event has started
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Cannot cancel a booking after the event has started");
    }

    // 4 -> Cancel the booking and give the seats back to the event
    const cancelled = await client.query(
      `
      UPDATE bookings
      SET status = 'cancelled', updated_at = NOW()
      WHERE id = $1
      RETURNING *
      `,
      [id],
    );
    await client.query(
      `
      UPDATE events
      SET available_seats = available_seats + $1, updated_at = NOW()
      WHERE id = $2
      `,
      [booking.tickets_booked, booking.event_id],
    );

    return cancelled.rows[0];
  });
};

export const bookingService = {
  createBookingIntoDB,
  getMyBookingsFromDB,
  cancelBookingIntoDB,
};
