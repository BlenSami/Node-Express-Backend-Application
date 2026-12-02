import type { NextFunction, Request, Response } from "express";
import { authService } from "./auth.service.js";

const signUpUser = async (req: Request, res: Response) => {
  try {
    const { name, email, password, role } = req.body;

    if (
      !(name.length > 0 && name.length <= 255) ||
      !(email.length > 0 && email.length <= 255) ||
      !(password.length > 0 && password.length <= 255) ||
      (role !== "attendee" && role !== "organizer" && role !== undefined)
    ) {
      return res.status(400).json({
        success: false,
        message: "Validation failure",
      });
    }

    const result = await authService.createUserIntoDB({
      name,
      email,
      password,
      role,
    });
    if (!result.rows[0]) {
      return res.status(409).json({
        success: false,
        message: "Email already exists",
      });
    }
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: result.rows[0],
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error?.message,
      error: error,
    });
  }
};
const longinUser = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Validation failure",
      });
    }
    const result = await authService.loginUserIntoDB(req.body);
    if (!result) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }
    res.status(200).json({
      success: true,
      message: "Login Successfull",
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error,
    });
  }
};

export const authController = {
  signUpUser,
  longinUser,
};
