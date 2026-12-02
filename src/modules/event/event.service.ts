import { pool } from "../../config/db.js";
import type { CreateEventInput } from "../../types/index.js";

const createEventIntoDB = async (payLoad: CreateEventInput) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
    organizer_id,
  } = payLoad;
  const result = await pool.query(
    `
        INSERT INTO events (
        title, description, category, date, location,
        total_seats, available_seats, price, organizer_id
         )
       VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
       RETURNING id, title, description, category, date, location,
        total_seats, available_seats, price, organizer_id, created_at, updated_at
        
        
        `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      organizer_id,
    ],
  );
  return result.rows[0];
};

const getAllEventsIntoDB = async () => {
  const result = await pool.query(`
        SELECT id,title, description, category, date,location, total_seats, available_seats,price,organizer_id, created_at, updated_at

        FROM events ORDER BY created_at DESC
        
        `);

  return result;
};

const getSingleIdFromDB = async (id: number) => {
  const result = await pool.query(
    `
     SELECT e.id, e.title, e.description, e.category, e.date, e.location,
     e.total_seats, e.available_seats, e.price, e.organizer_id,
         e.created_at, e.updated_at,
         u.name AS organizer_name,
         u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1
        
        `,
    [id],
  );

  return result;
};
const updateEventIntoDB = async (id: number, payLoad: any) => {
  const { title, description, category, date, location, total_seats, price } =
    payLoad;
  let availableSeats = null;
  if (total_seats !== undefined) {
    const sold = await pool.query(
      `
      SELECT COALESCE(SUM(tickets_booked),0) AS sold
      FROM bookings
      WHERE event_id = $1 AND status ='confirmed' 
      
      `,
      [id],
    );
    availableSeats = total_seats - Number(sold.rows[0].sold);
    if (availableSeats < 0) {
      return;
    }
  }

  const result = await pool.query(
    `
      UPDATE events SET
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        category = COALESCE($3, category),
        date = COALESCE($4, date),
        location = COALESCE($5, location),
        total_seats = COALESCE($6, total_seats),
        price = COALESCE($7, price),
        available_seats = COALESCE($8,available_seats),
        updated_at = NOW()

        WHERE id = $9
        RETURNING id, title, description, category, date, location, total_seats, available_seats, price,organizer_id, created_at, updated_at
         

        
    
    
    `,
    [
      title ?? null,
      description ?? null,
      category ?? null,
      date ?? null,
      location ?? null,
      total_seats ?? null,
      price ?? null,
      availableSeats,
      id,
    ],
  );
  return result.rows[0];
};
const deleteEventFromDB = async (id: number) => {
  const confirmTicketCheck = await pool.query(
    `
    SELECT * FROM bookings
    WHERE event_id = $1 AND status = 'confirmed'
    
   `,
    [id],
  );

  if (confirmTicketCheck.rows[0]) {
    return false;
  }
  const result = await pool.query(
    `
      DELETE FROM events WHERE id=$1
    `,
    [id],
  );
  return result;
};
export const eventService = {
  getAllEventsIntoDB,
  createEventIntoDB,
  getSingleIdFromDB,
  updateEventIntoDB,
  deleteEventFromDB,
};
