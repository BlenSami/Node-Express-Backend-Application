import { Router } from "express";
import { authController } from "./auth.controller.js";

const router = Router();

router.post("/signup", authController.signUpUser);
router.post("/login", authController.longinUser);

export const authRouter = router;
