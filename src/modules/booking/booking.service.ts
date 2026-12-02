import { eventService } from "./../event/event.service";
import { pool } from "../../config/db.js";

const createBookingIntoDB = async (
  event_id: number,
  attendee_id: number,
  tickets_booked: number,
) => {
  const seats = await pool.query(
    `
        UPDATE events 
        SET available_seats = available_seats - $1,updated_at= NOW()
        WHERE id = $2 AND available_seats >= $1
        RETURNING price
        
        `,
    [tickets_booked, event_id],
  );
  //   console.log(seats.rows[0]);
  if (seats.rows[0] === undefined) {
    return;
  }
  const result = await pool.query(
    `
    INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
    VALUES ($1, $2, $3, $3::int * $4::numeric, 'confirmed')
    RETURNING id, event_id, attendee_id, tickets_booked, total_price,
      status, created_at, updated_at
    `,
    [event_id, attendee_id, tickets_booked, seats.rows[0].price],
  );
  return result.rows[0];
};
const getUserBookingFromDB = async (attendee_id: number) => {
  const result = await pool.query(
    `
    SELECT b.id,b.event_id, b.tickets_booked, b.total_price, b.status, b.created_at, events.title, events.date, events.location  
    FROM  bookings b
    JOIN events ON events.id = b.event_id
    WHERE attendee_id = $1
    ORDER BY b.created_at DESC, b.id DESC
    `,
    [attendee_id],
  );
  return result;
};

const getSingleBookingFromDB = async (id: number) => {
  const result = await pool.query(
    `
    SELECT b.id, b.event_id, b.attendee_id,
      b.tickets_booked, b.total_price, b.status,
      b.created_at, b.updated_at,
      events.date 
    FROM bookings b
    JOIN events ON events.id = b.event_id
    WHERE b.id = $1
    `,
    [id],
  );
  return result;
};

const cancelBookingIntoDB = async (id: number) => {
  // only cancels if it is still confirmed
  const result = await pool.query(
    `
    UPDATE bookings
    SET status = 'cancelled', updated_at = NOW()
    WHERE id = $1 AND status = 'confirmed'
    RETURNING id, event_id, attendee_id, tickets_booked, total_price,
      status, created_at, updated_at
    `,
    [id],
  );
  if (result.rows[0] === undefined) {
    return;
  }

  // give the seats back
  await pool.query(
    `
    UPDATE events
    SET available_seats = available_seats + $1, updated_at = NOW()
    WHERE id = $2
    `,
    [result.rows[0].tickets_booked, result.rows[0].event_id],
  );
  return result.rows[0];
};

export const bookingService = {
  createBookingIntoDB,
  getUserBookingFromDB,
  cancelBookingIntoDB,
  getSingleBookingFromDB,
};
