import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import issueRoutes from "./routes/issues.js";
import savedIssueRoutes from "./routes/savedIssues.js";
import { errorHandler } from "./middleware/errorhandler.js";

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/issues", issueRoutes);
app.use("/api/saved-issues", savedIssueRoutes);
app.use(errorHandler);

export default app;