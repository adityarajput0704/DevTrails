import mongoose from "mongoose";

const issueSearchCacheSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    issues: { type: [mongoose.Schema.Types.Mixed], required: true },
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("IssueSearchCache", issueSearchCacheSchema);
