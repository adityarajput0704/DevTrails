import mongoose from "mongoose";
import SavedIssue from "../models/SavedIssue.js";

function notFound(res) {
  return res.status(404).json({
    error: { code: "NOT_FOUND", message: "Saved issue not found." },
  });
}

export async function createSavedIssue(req, res) {
  const {
    id,
    number,
    title,
    body,
    url,
    repository,
    createdAt,
    labels,
    score,
    reasons,
    status,
    priority,
    notes,
  } = req.body;

  const savedIssue = await SavedIssue.create({
    userId: req.userId,
    githubIssueId: id,
    number,
    title,
    body,
    url,
    repository,
    githubCreatedAt: createdAt ? new Date(createdAt) : undefined,
    labels,
    score,
    reasons,
    status,
    priority,
    notes,
  });

  res.status(201).json({ savedIssue });
}

export async function listSavedIssues(req, res) {
  const savedIssues = await SavedIssue.find({ userId: req.userId })
    .sort({ updatedAt: -1 })
    .lean();

  res.json({ savedIssues });
}

export async function updateSavedIssue(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);

  const savedIssue = await SavedIssue.findOneAndUpdate(
    { _id: req.params.id, userId: req.userId },
    { $set: req.body },
    { returnDocument: "after", runValidators: true }
  );

  if (!savedIssue) return notFound(res);
  res.json({ savedIssue });
}

export async function deleteSavedIssue(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return notFound(res);

  const savedIssue = await SavedIssue.findOneAndDelete({
    _id: req.params.id,
    userId: req.userId,
  });

  if (!savedIssue) return notFound(res);
  res.status(204).end();
}
