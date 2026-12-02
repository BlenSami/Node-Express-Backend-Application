# EventHive API

Backend REST API for an event and ticket booking platform. Organisers publish events with a fixed seat inventory. Attendees book and cancel tickets against that inventory.

## Submission Links

| Item | Link |
|---|---|
| Live deployment | https://nodeexpressbackendapplication.vercel.app |
| GitHub repository | https://github.com/BlenSami/Node-Express-Backend-Application.git |
| Technical interview video | `<VIDEO_LINK>` |

## Features

- JWT authentication with two roles: `attendee` and `organizer`
- Organisers create, update and delete their own events
- Event listing and event detail with organiser information
- Ticket booking with seat inventory control and server-side price calculation
- Booking cancellation with automatic seat restoration
- Consistent JSON response format

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Language | TypeScript |
| Framework | Express 5 |
| Database | PostgreSQL via the native `pg` Pool (parameterised queries only) |
| Authentication | `jsonwebtoken` and `bcryptjs` (10 salt rounds) |
| Build | `tsup` (bundles `src/server.ts` to `dist/server.js`) |
| Hosting | Vercel (backend) and `<NEON / SUPABASE / AIVEN>` (database) |

## Project Structure

```
.
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── vercel.json
└── src
    ├── app.ts
    ├── server.ts
    ├── config
    │   ├── index.ts
    │   └── db.ts
    ├── middleware
    │   ├── auth.ts
    │   └── globalErrorHandler.ts
    ├── types
    │   └── index.ts
    └── modules
        ├── auth       (route, controller, service)
        ├── event      (route, controller, service)
        └── booking    (route, controller, service)
```

## Roles and Permissions

| Capability | Attendee | Organizer |
|---|---|---|
| Register and log in | Yes | Yes |
| List events | Yes | Yes |
| View a single event | No | Yes |
| Create events | No | Yes |
| Update and delete events | No | Own events only |
| Book tickets | Yes | Yes (not for their own events) |
| View and cancel own bookings | Yes | Yes |

## Setup Instructions

### Prerequisites

- Node.js (LTS)
- A PostgreSQL database (local or hosted)

### Steps


1. Create a `.env` file in the project root using the values shown under Environment Variables.

2. Start the development server.

   ```bash
   npm run dev
   ```

   The API is served at `http://localhost:<PORT>/api/v1`. The `users`, `events` and `bookings` tables are created automatically on start-up (`CREATE TABLE IF NOT EXISTS` in `src/config/db.ts`).

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the server with file watching (`tsx watch`) |
| `npm run build` | Bundle the application to `dist/` using `tsup` |
| `npm start` | Run the compiled build (`node dist/server.js`) |

## Environment Variables

`.env.example`

```env
PORT=5000
DATABASE_URL=postgresql://<user>:<password>@<host>:<port>/<database>?sslmode=require
JWT_SECRET=<long-random-string>
```

| Variable | Description |
|---|---|
| `PORT` | Port the HTTP server listens on |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign and verify JWTs |

## Database Schema

| Table | Columns and constraints |
|---|---|
| `users` | `id` SERIAL PK, `name` NOT NULL, `email` UNIQUE NOT NULL, `password` NOT NULL (hashed), `role` default `attendee` (validated as `attendee` or `organizer` in the application), `created_at`, `updated_at` |
| `events` | `id` SERIAL PK, `title`, `description`, `category`, `date`, `location` (all NOT NULL), `total_seats` CHECK > 0, `available_seats` CHECK between 0 and `total_seats`, `price` NUMERIC(12,2) CHECK >= 0, `organizer_id` FK to `users.id`, `created_at`, `updated_at` |
| `bookings` | `id` SERIAL PK, `event_id` FK to `events.id` ON DELETE CASCADE, `attendee_id` FK to `users.id`, `tickets_booked` CHECK > 0, `total_price` NUMERIC(12,2) CHECK >= 0, `status` (`confirmed` or `cancelled`, default `confirmed`), `created_at`, `updated_at` |

## Authentication

- Log in to receive a JWT in `data.accessToken`
- Send the token in the `Authorization` header of protected requests:

  ```
  Authorization: <JWT_TOKEN>
  ```

- The token payload contains `id`, `name`, `email` and `role`
- Tokens expire after 1 day
- Missing, malformed, expired or invalid token returns `401`
- Valid token with an insufficient role returns `403`
- Passwords are hashed with bcrypt and never returned in any response

## Response Format

Success

```json
{
  "success": true,
  "message": "Operation message",
  "data": {}
}
```

Error

```json
{
  "success": false,
  "message": "Error description"
}
```

| Status | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 400 | Validation failure or business rule violation |
| 401 | Missing or invalid token / invalid credentials |
| 403 | Insufficient role or not the resource owner |
| 404 | Resource not found |
| 409 | Conflict |
| 500 | Internal server error |

## API Documentation

Base URL: `https://nodeexpressbackendapplication.vercel.app/api/v1`

| # | Method | Endpoint | Access |
|---|---|---|---|
| 1 | POST | `/auth/signup` | Public |
| 2 | POST | `/auth/login` | Public |
| 3 | POST | `/events` | Organizer |
| 4 | GET | `/events` | Public |
| 5 | GET | `/events/:id` | Organizer |
| 6 | PATCH | `/events/:id` | Owning organizer |
| 7 | DELETE | `/events/:id` | Owning organizer |
| 8 | POST | `/bookings` | Any authenticated user |
| 9 | GET | `/bookings` | Any authenticated user |
| 10 | PATCH | `/bookings/:id/cancel` | Booking owner |

### 1. Register

`POST /api/v1/auth/signup` (Public)

Request body

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

- `name`, `email` and `password` are required (1 to 255 characters)
- `role` is optional and defaults to `attendee`; only `attendee` and `organizer` are accepted

Response `201`

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

Errors: `400` validation failure | `409` email already exists

### 2. Login

`POST /api/v1/auth/login` (Public)

Request body

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

Response `200`

```json
{
  "success": true,
  "message": "Login Successfull",
  "data": {
    "accessToken": "<JWT_TOKEN>",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

Errors: `400` validation failure | `401` invalid email or password

### 3. Create Event

`POST /api/v1/events` (Organizer only)

Headers: `Authorization`

Request body

```json
{
  "title": "Tech Summit 2027",
  "description": "Annual technology conference",
  "category": "Conference",
  "date": "2027-03-15T09:00:00.000Z",
  "location": "Dhaka",
  "total_seats": 100,
  "price": 1500
}
```

`organizer_id` is taken from the token. `available_seats` starts equal to `total_seats`.

Response `201`

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "Tech Summit 2027",
    "description": "Annual technology conference",
    "category": "Conference",
    "date": "2027-03-15T09:00:00.000Z",
    "location": "Dhaka",
    "total_seats": 100,
    "available_seats": 100,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T09:05:00.000Z",
    "updated_at": "2026-11-15T09:05:00.000Z"
  }
}
```

Errors: `401` | `403` caller is not an organiser

### 4. List Events

`GET /api/v1/events` (Public)

Returns all events, newest first. An empty result returns `"data": []`.

Response `200`

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "Tech Summit 2027",
      "description": "Annual technology conference",
      "category": "Conference",
      "date": "2027-03-15T09:00:00.000Z",
      "location": "Dhaka",
      "total_seats": 100,
      "available_seats": 100,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T09:05:00.000Z",
      "updated_at": "2026-11-15T09:05:00.000Z"
    }
  ]
}
```

### 5. Get Event by ID

`GET /api/v1/events/:id` (Organizer token required)

Headers: `Authorization`

Response `200`

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": {
    "id": 1,
    "title": "Tech Summit 2027",
    "description": "Annual technology conference",
    "category": "Conference",
    "date": "2027-03-15T09:00:00.000Z",
    "location": "Dhaka",
    "total_seats": 100,
    "available_seats": 100,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T09:05:00.000Z",
    "updated_at": "2026-11-15T09:05:00.000Z"
  }
}
```

Errors: `400` invalid id | `401` | `403` | `404` event not found

### 6. Update Event

`PATCH /api/v1/events/:id` (Owning organizer only)

Headers: `Authorization`

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. At least one is required.

Request body

```json
{
  "title": "Tech Summit 2027 - Updated",
  "total_seats": 60
}
```

Rules

- When `total_seats` is supplied, `available_seats = new total_seats - confirmed tickets sold`
- If the result is negative, the request is rejected with `400`
- If `total_seats` is not supplied, `available_seats` is unchanged
- A price change applies to future bookings only

Response `200`

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "Tech Summit 2027 - Updated",
    "description": "Annual technology conference",
    "category": "Conference",
    "date": "2027-03-15T09:00:00.000Z",
    "location": "Dhaka",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T09:05:00.000Z",
    "updated_at": "2026-11-15T10:00:00.000Z"
  }
}
```

Errors: `400` invalid id, empty body or `total_seats` below tickets sold | `401` | `403` not the owner | `404`

### 7. Delete Event

`DELETE /api/v1/events/:id` (Owning organizer only)

Headers: `Authorization`

An event with confirmed bookings cannot be deleted. Deleting an event also removes its cancelled bookings.

Response `200`

```json
{
  "success": true,
  "message": "Event deleted successfully"
}
```

Errors: `400` invalid id | `401` | `403` not the owner | `404` | `409` event has confirmed bookings

### 8. Book Tickets

`POST /api/v1/bookings` (Any authenticated user)

Headers: `Authorization`

Request body

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Both fields must be positive integers.

Rules (checked in this order)

1. Event must exist (`404`)
2. An organiser cannot book their own event (`403`)
3. Event date must not have passed (`400`)
4. Sufficient available seats must exist (`400`)
5. `total_price = event price x tickets_booked`; `available_seats` is decremented and a `confirmed` booking is created

Response `201`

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
    "created_at": "2026-11-16T12:00:00.000Z",
    "updated_at": "2026-11-16T12:00:00.000Z"
  }
}
```

Errors: `400` validation failure, past event or insufficient seats | `401` | `403` organiser booking own event | `404`

### 9. My Bookings

`GET /api/v1/bookings` (Any authenticated user)

Headers: `Authorization`

Returns only the caller's bookings, newest first. An empty result returns `"data": []`.

Response `200`

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "Tech Summit 2027",
        "date": "2027-03-15T09:00:00.000Z",
        "location": "Dhaka"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-16T12:00:00.000Z"
    }
  ]
}
```

Errors: `401`

### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel` (Booking owner only)

Headers: `Authorization`

Rules (checked in this order)

1. Booking must exist (`404`)
2. Booking must belong to the caller (`403`)
3. Booking must not already be cancelled (`409`)
4. Event date must not have passed (`400`)

On success the booking status becomes `cancelled` and the tickets are returned to `available_seats`.

Response `200`

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-16T12:00:00.000Z",
    "updated_at": "2026-11-16T13:00:00.000Z"
  }
}
```

Errors: `400` invalid id or past event | `401` | `403` another user's booking | `404` | `409` already cancelled

## Business Rules

- Seats are decremented with a single conditional `UPDATE ... WHERE available_seats >= tickets`, which prevents overselling
- `total_price` is calculated on the server at booking time and is not affected by later price changes
- An organiser cannot book their own event
- Past events can neither be booked nor cancelled
- Cancelling a booking returns its tickets to the event
- Events with confirmed bookings cannot be deleted
- All SQL queries are parameterised

## Deployment

- Live URL: https://nodeexpressbackendapplication.vercel.app
- Backend: Vercel (`vercel.json` routes all requests to `dist/server.js`)
- Build command: `npm run build`
- Database: `<NEON>`
- Environment variables (`DATABASE_URL`, `JWT_SECRET`, `PORT`) are configured in the Vercel project settings

## Technical Interview Video

Link: Q1: https://drive.google.com/file/d/1XlV35kVkowf2SeXzCeqZ4WV9JybLpdqX/view?usp=sharing

      Q2:https://drive.google.com/file/d/1PlAcOm4yx3ZUTMmZ5b5cCQ9jAAhENN6H/view?usp=sharing

Questions answered: `<QUESTION_1>` and `<QUESTION_3>`