import { Router } from "express";
import { z } from "zod";
import {
  createSavedIssue,
  deleteSavedIssue,
  listSavedIssues,
  updateSavedIssue,
} from "../controller/savedIssues.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const statuses = ["interested", "working", "pr_raised", "merged", "dropped"];
const priorities = ["low", "medium", "high"];

const createSchema = z.object({
  id: z.number().int().positive(),
  number: z.number().int().positive(),
  title: z.string().trim().min(1).max(500),
  body: z.string().nullable().transform((body) => body ?? "").optional().default(""),
  url: z.string().url(),
  repository: z.string().trim().min(1),
  createdAt: z.string().datetime().optional(),
  labels: z.array(z.string()).optional().default([]),
  score: z.number().int().min(0).max(100).optional(),
  reasons: z.array(z.string()).optional().default([]),
  status: z.enum(statuses).optional().default("interested"),
  priority: z.enum(priorities).optional().default("medium"),
  notes: z.string().trim().max(5000).optional().default(""),
});

const updateSchema = z
  .object({
    status: z.enum(statuses).optional(),
    priority: z.enum(priorities).optional(),
    notes: z.string().trim().max(5000).optional(),
  })
  .refine((fields) => Object.keys(fields).length > 0);

const router = Router();

router.use(requireAuth);
router.post("/", validate(createSchema), createSavedIssue);
router.get("/", listSavedIssues);
router.patch("/:id", validate(updateSchema), updateSavedIssue);
router.delete("/:id", deleteSavedIssue);

export default router;
