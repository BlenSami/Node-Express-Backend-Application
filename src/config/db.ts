import config from "./index.js";
import { Pool } from "pg";

export const pool = new Pool({
  connectionString: config.connection_string,
});

export const initDB = async () => {
  try {
    await pool.query(`
            CREATE TABLE IF NOT EXISTS users(
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) NOT NULL UNIQUE,
            password VARCHAR  (255) NOT NULL,
            role VARCHAR(20) DEFAULT 'attendee',
            created_at TIMESTAMPTZ DEFAULT NOW(),
            updated_at TIMESTAMPTZ DEFAULT NOW()
            
            )
            
            `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS events(
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      date TIMESTAMPTZ NOT NULL,
      location TEXT NOT NULL,
      total_seats INT NOT NULL CHECK(total_seats > 0),
      available_seats INT NOT NULL CHECK (available_seats BETWEEN 0 AND total_seats),
      price NUMERIC (12,2) NOT NULL CHECK (price >= 0),
      organizer_id INT NOT NULL REFERENCES users(id),
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
      )
      
      `);
    await pool.query(`
        CREATE TABLE IF NOT EXISTS bookings(
     id SERIAL PRIMARY KEY,
     event_id INT NOT NULL REFERENCES events(id) ON   DELETE CASCADE,
      attendee_id INT NOT NULL REFERENCES users(id),
      tickets_booked INT NOT NULL CHECK (tickets_booked > 0),
     total_price NUMERIC(12,2) NOT NULL CHECK (total_price >= 0),
     status VARCHAR(20) NOT NULL DEFAULT 'confirmed'   CHECK (status IN ('confirmed', 'cancelled')),
     created_at TIMESTAMPTZ DEFAULT NOW(),
     updated_at TIMESTAMPTZ DEFAULT NOW()
  )
`);
  } catch (error) {
    console.log(error);
  }
};
