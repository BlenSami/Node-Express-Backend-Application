import bcrypt from "bcryptjs";
import type { SignupInput } from "../../types/index.js";
import { pool } from "../../config/db.js";
import jwt from "jsonwebtoken";
import config from "../../config/index.js";

const createUserIntoDB = async (payLoad: SignupInput) => {
  const { name, email, password, role } = payLoad;
  const hashPassword = await bcrypt.hash(password, 10);

  const result = await pool.query(
    `
    INSERT INTO users (name,email,password,role)
    VALUES ($1,$2,$3,COALESCE($4,'attendee'))
    ON CONFLICT (email) DO NOTHING
    RETURNING  id, name, email,role, created_at, updated_at
    
    `,
    [name, email, hashPassword, role],
  );
  return result;
};

const loginUserIntoDB = async (payLoad: any) => {
  const { email, password } = payLoad;
  const user = await pool.query(
    `
        SELECT * FROM users
        WHERE email=$1 
        `,
    [email],
  );
  if (!user.rows[0]) {
    return;
  }
  const matchPassword = await bcrypt.compare(password, user.rows[0].password);
  if (!matchPassword) {
    return;
  }
  const jwtPayLoad = {
    id: user.rows[0].id,
    name: user.rows[0].name,
    email: user.rows[0].email,
    role: user.rows[0].role,
  };
  const accessToken = jwt.sign(jwtPayLoad, config.jwt_secret, {
    expiresIn: "1d",
  });
  delete user.rows[0].password;
  const { id, name, role } = user.rows[0];
  return { accessToken, user: { id, name, email, role } };
};

export const authService = {
  createUserIntoDB,
  loginUserIntoDB,
};
