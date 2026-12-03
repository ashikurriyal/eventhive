# EventHive API

Backend for an event and ticket booking platform. Organizers create events, and users book tickets with seat-count checks.

Built with Express 5, TypeScript, PostgreSQL (`pg`, raw SQL, no ORM), JWT and Zod.

- **Live API:** https://eventhive-rosy-three.vercel.app
- **Interview video:** https://drive.google.com/drive/folders/1vIg0pfcMysX_F3xNwPtp0NDYHHddLb1V?dmr=1&ec=wgc-drive-%5Bmodule%5D-goto

## Features

- Signup / login with hashed passwords (bcrypt) and JWT
- Two roles: `attendee` and `organizer`
- Organizers can create, update and delete their own events
- Anyone can browse and search events
- Users can book tickets, see their bookings and cancel them
- Booking and cancelling run inside a database transaction, so seats can't be oversold

## Project Structure

```text
src/
├── app.ts / server.ts
├── config/        # env variables, pg pool, table creation
├── middleware/    # auth, validation, error handler, 404
├── modules/
│   ├── auth/      # route, controller, service, validation
│   ├── event/
│   └── booking/
├── types/
└── utils/         # AppError, sendResponse, transaction helper
```

## Setup

```bash
git clone https://github.com/ashikurriyal/eventhive.git
cd eventhive
npm install
cp .env.example .env   # add your values
npm run dev
```

Tables are created automatically when the server starts.

### Environment variables

```env
PORT=5005
DATABASE_URL=postgresql://<username>:<password>@<host>/<database>?sslmode=verify-full
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=7d
```

## API Endpoints

Base URL: `/api/v1`

Protected routes need the token in the header: `Authorization: Bearer <token>` (a bare `<token>` also works).

| Method | Endpoint | Access | Body |
| --- | --- | --- | --- |
| POST | `/auth/signup` | Public | `name`, `email`, `password`, `role` (optional: `attendee` / `organizer`) |
| POST | `/auth/login` | Public | `email`, `password` |
| POST | `/events` | Organizer | `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` |
| GET | `/events?search=` | Public | (search is optional, matches title or description) |
| GET | `/events/:id` | Public | (includes organizer details) |
| PATCH | `/events/:id` | Event owner | any of the create fields (at least one) |
| DELETE | `/events/:id` | Event owner | |
| POST | `/bookings` | Attendee / Organizer | `event_id`, `tickets_booked` |
| GET | `/bookings` | Logged-in user | (returns only your own bookings) |
| PATCH | `/bookings/:id/cancel` | Booking owner | |

### Business rules

- **Create event:** `available_seats` starts equal to `total_seats`. `organizer_id` comes from the token.
- **Update event:** if `total_seats` changes, `available_seats = total_seats - confirmed tickets sold`. It can't go below the tickets already sold (400).
- **Delete event:** not allowed while the event has confirmed bookings (400).
- **Book tickets:** the event must exist (404), you can't book your own event (403), the event must not have passed (400), and there must be enough seats (400). `total_price = price × tickets_booked`.
- **Cancel booking:** only your own booking (403), not already cancelled (409), not after the event has started (400). The seats are added back to the event.

### Example: book tickets

```http
POST /api/v1/bookings
Authorization: Bearer <token>

{ "event_id": 1, "tickets_booked": 2 }
```

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

### Error response

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

Status codes used: `200`, `201`, `400` (validation / business rule), `401` (no or invalid token), `403` (not allowed), `404` (not found), `409` (duplicate email / already cancelled), `500`.
