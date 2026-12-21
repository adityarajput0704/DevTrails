import { Router } from "express";
import { searchIssues } from "../controller/issues.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.get("/search", requireAuth, searchIssues);

export default router;
