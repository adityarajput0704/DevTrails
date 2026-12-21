import IssueSearchCache from "../models/IssueSearchCache.js";
import { z } from "zod";

const searchSchema = z.object({
  language: z.string().trim().min(1).max(40).regex(/^[A-Za-z0-9+#. -]+$/),
  level: z.enum(["beginner", "intermediate", "advanced"]),
});

const levelFilters = {
  beginner: 'label:"good first issue"',
  intermediate: 'label:"help wanted"',
  advanced: 'label:"help wanted" -label:"good first issue"',
};

const cacheDurationMs = 10 * 60 * 1000;
const pendingSearches = new Map();

function scoreIssue(issue, level) {
  const labels = issue.labels.map((label) => label.name.toLowerCase());
  const body = issue.body?.trim() ?? "";
  let score = 45;
  const reasons = ["Open, unassigned issue matches the requested language and level."];

  if (body.length >= 200) {
    score += 20;
    reasons.push("Description provides useful context.");
  } else if (body.length >= 80) {
    score += 10;
    reasons.push("Description provides some context.");
  } else {
    score -= 10;
    reasons.push("Description has limited detail.");
  }

  if (/acceptance criteria|steps to reproduce|expected behavior|definition of done/i.test(body)) {
    score += 15;
    reasons.push("Description includes actionable guidance.");
  }

  if (labels.includes("good first issue")) {
    score += 20;
    reasons.push('Tagged "good first issue".');
  }
  if (labels.includes("help wanted")) {
    score += 15;
    reasons.push('Tagged "help wanted".');
  }
  if (level === "advanced" && !labels.includes("good first issue")) {
    score += 10;
    reasons.push('Does not have the "good first issue" label.');
  }
  return { score: Math.max(0, Math.min(100, score)), reasons };
}

function invalidInput(res, issue) {
  return res.status(400).json({
    error: {
      code: "INVALID_INPUT",
      message: `${issue.path.join(".")}: ${issue.message}`,
    },
  });
}

export async function searchIssues(req, res) {
  const parsed = searchSchema.safeParse(req.query);
  if (!parsed.success) return invalidInput(res, parsed.error.issues[0]);

  const { language, level } = parsed.data;
  const key = `${language.toLowerCase()}:${level}`;
  const cached = await IssueSearchCache.findOne({
    key,
    expiresAt: { $gt: new Date() },
  }).lean();

  if (cached) return res.json({ issues: cached.issues, cached: true });

  let searchPromise = pendingSearches.get(key);
  if (!searchPromise) {
    searchPromise = fetchAndCacheIssues(language, level, key);
    pendingSearches.set(key, searchPromise);
  }

  try {
    const issues = await searchPromise;
    return res.json({ issues, cached: false });
  } finally {
    if (pendingSearches.get(key) === searchPromise) pendingSearches.delete(key);
  }
}

async function fetchAndCacheIssues(language, level, key) {
  if (!process.env.GITHUB_TOKEN) {
    const error = new Error("GitHub token is not configured.");
    error.status = 503;
    throw error;
  }

  const query = `is:issue is:open is:unlocked no:assignee language:"${language}" ${levelFilters[level]}`;
  const params = new URLSearchParams({ q: query, per_page: "30", sort: "created", order: "desc" });
  const response = await fetch(`https://api.github.com/search/issues?${params}`, {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });

  if (!response.ok) {
    const error = new Error("GitHub issue search failed.");
    error.status = 502;
    throw error;
  }

  const data = await response.json();
  if (!Array.isArray(data.items)) {
    const error = new Error("GitHub returned an invalid issue search response.");
    error.status = 502;
    throw error;
  }

  const issues = data.items.filter((issue) => !issue.locked).map((issue) => {
    const { score, reasons } = scoreIssue(issue, level);
    return {
      id: issue.id,
      number: issue.number,
      title: issue.title,
      body: issue.body ?? "",
      url: issue.html_url,
      repository: issue.repository_url.split("/repos/")[1],
      createdAt: issue.created_at,
      labels: issue.labels.map((label) => label.name),
      score,
      reasons,
    };
  });

  await IssueSearchCache.findOneAndUpdate(
    { key },
    { issues, expiresAt: new Date(Date.now() + cacheDurationMs) },
    { upsert: true, returnDocument: "after" }
  );

  return issues;
}
