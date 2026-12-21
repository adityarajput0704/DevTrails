import mongoose from "mongoose";

const savedIssueSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    githubIssueId: { type: Number, required: true },
    number: { type: Number, required: true },
    title: { type: String, required: true, trim: true },
    body: { type: String, default: "" },
    url: { type: String, required: true },
    repository: { type: String, required: true },
    githubCreatedAt: { type: Date },
    labels: { type: [String], default: [] },
    score: { type: Number, min: 0, max: 100 },
    reasons: { type: [String], default: [] },
    status: {
      type: String,
      enum: ["interested", "working", "pr_raised", "merged", "dropped"],
      default: "interested",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    notes: { type: String, trim: true, maxlength: 5000, default: "" },
  },
  { timestamps: true }
);

savedIssueSchema.index({ userId: 1, githubIssueId: 1 }, { unique: true });

export default mongoose.model("SavedIssue", savedIssueSchema);
