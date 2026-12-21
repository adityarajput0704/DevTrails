import { Router } from "express";
import { z } from "zod";
import { register, login, me } from "../controller/auth.js";
import { validate } from "../middleware/validate.js";
import { requireAuth } from "../middleware/auth.js";

const email = z.string().trim().toLowerCase().email();
const registerSchema = z.object({
  name: z.string().trim().min(2),
  email,
  password: z.string().min(8).max(72),
});
const loginSchema = z.object({ email, password: z.string().min(1).max(72) });

const router = Router();
router.post("/register", validate(registerSchema), register);
router.post("/login", validate(loginSchema), login);
router.get("/me", requireAuth, me);

export default router;