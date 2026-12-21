import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";

let app;
let User;
let IssueSearchCache;
let SavedIssue;
let mongoServer;

const originalEnv = {
  CLIENT_URL: process.env.CLIENT_URL,
  GITHUB_TOKEN: process.env.GITHUB_TOKEN,
  JWT_SECRET: process.env.JWT_SECRET,
};

beforeAll(async () => {
  process.env.CLIENT_URL = "http://localhost:5173";
  process.env.GITHUB_TOKEN = "test-github-token";
  process.env.JWT_SECRET = "test-jwt-secret";

  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  const [appModule, userModule, cacheModule, savedIssueModule] = await Promise.all([
    import("../src/app.js"),
    import("../src/models/User.js"),
    import("../src/models/IssueSearchCache.js"),
    import("../src/models/SavedIssue.js"),
  ]);
  app = appModule.default;
  User = userModule.default;
  IssueSearchCache = cacheModule.default;
  SavedIssue = savedIssueModule.default;

  await Promise.all([User.init(), IssueSearchCache.init(), SavedIssue.init()]);
}, 60000);

afterEach(async () => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  await Promise.all([
    User.deleteMany({}),
    IssueSearchCache.deleteMany({}),
    SavedIssue.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();

  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

async function createUser(email = "dev@example.com") {
  const response = await request(app)
    .post("/api/auth/register")
    .send({ name: "Dev User", email, password: "password-123" })
    .expect(201);
  return response.body;
}

function githubResponse(items) {
  return {
    ok: true,
    json: async () => ({ items }),
  };
}

function githubIssue(overrides = {}) {
  return {
    id: 12345,
    number: 42,
    title: "Improve the example",
    body: `Acceptance criteria: ${"The description gives useful context. ".repeat(10)}`,
    html_url: "https://github.com/example/project/issues/42",
    repository_url: "https://api.github.com/repos/example/project",
    created_at: "2026-12-01T00:00:00Z",
    labels: [{ name: "good first issue" }],
    locked: false,
    ...overrides,
  };
}

describe("authentication", () => {
  it("limits login passwords and compares passwords for unknown emails", async () => {
    const compare = vi.spyOn(bcrypt, "compare");

    await request(app)
      .post("/api/auth/login")
      .send({ email: "missing@example.com", password: "unknown-password" })
      .expect(401);

    expect(compare).toHaveBeenCalledWith(
      "unknown-password",
      expect.stringMatching(/^\$2[aby]\$10\$/)
    );

    const password = "p".repeat(72);
    await request(app)
      .post("/api/auth/register")
      .send({ name: "Long Password", email: "long@example.com", password })
      .expect(201);
    await request(app)
      .post("/api/auth/login")
      .send({ email: "long@example.com", password })
      .expect(200);
    await request(app)
      .post("/api/auth/login")
      .send({ email: "long@example.com", password: `${password}x` })
      .expect(400);
  });

  it("requires Bearer auth and rejects tokens for deleted users", async () => {
    const { token, user } = await createUser();

    await request(app).get("/api/auth/me").expect(401);
    await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Basic ${token}`)
      .expect(401);
    await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    await User.deleteOne({ _id: user.id });
    await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(401);
  });
});

describe("issue search", () => {
  it("filters and scores GitHub issues, then serves the cached result", async () => {
    const { token } = await createUser();
    const fetchMock = vi.fn().mockResolvedValue(
      githubResponse([
        githubIssue(),
        githubIssue({ id: 12346, locked: true, title: "Locked issue" }),
      ])
    );
    vi.stubGlobal("fetch", fetchMock);
    const startedAt = Date.now();

    const first = await request(app)
      .get("/api/issues/search")
      .query({ language: "JavaScript", level: "beginner" })
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(first.body.cached).toBe(false);
    expect(first.body.issues).toHaveLength(1);
    expect(first.body.issues[0]).toMatchObject({ score: 100, title: "Improve the example" });
    expect(first.body.issues[0].reasons.length).toBeGreaterThan(0);

    const [url, options] = fetchMock.mock.calls[0];
    const githubQuery = new URL(url).searchParams.get("q");
    expect(githubQuery).toContain("is:issue");
    expect(githubQuery).toContain("is:open");
    expect(githubQuery).toContain("is:unlocked");
    expect(githubQuery).toContain("no:assignee");
    expect(githubQuery).toContain('language:"JavaScript"');
    expect(githubQuery).toContain('label:"good first issue"');
    expect(options.headers.Authorization).toBe("Bearer test-github-token");

    const cachedEntry = await IssueSearchCache.findOne({ key: "javascript:beginner" }).lean();
    expect(cachedEntry.expiresAt.getTime()).toBeGreaterThan(startedAt + 9 * 60 * 1000);
    expect(cachedEntry.expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + 10 * 60 * 1000);

    const second = await request(app)
      .get("/api/issues/search")
      .query({ language: "JavaScript", level: "beginner" })
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    expect(second.body.cached).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await IssueSearchCache.updateOne(
      { key: "javascript:beginner" },
      { $set: { expiresAt: new Date(Date.now() - 1000) } }
    );
    const refreshed = await request(app)
      .get("/api/issues/search")
      .query({ language: "JavaScript", level: "beginner" })
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    expect(refreshed.body.cached).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("coalesces concurrent cache misses into one GitHub request", async () => {
    const { token } = await createUser();
    let releaseFetch;
    const fetchResult = new Promise((resolve) => {
      releaseFetch = () => resolve(githubResponse([githubIssue()]));
    });
    const fetchMock = vi.fn(() => fetchResult);
    vi.stubGlobal("fetch", fetchMock);

    const sendSearch = () => request(app)
      .get("/api/issues/search")
      .query({ language: "JavaScript", level: "beginner" })
      .set("Authorization", `Bearer ${token}`);

    const firstRequest = sendSearch().then((response) => response);
    const secondRequest = sendSearch().then((response) => response);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    releaseFetch();

    const [first, second] = await Promise.all([firstRequest, secondRequest]);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
  });

  it("rejects missing search filters", async () => {
    const { token } = await createUser();
    await request(app)
      .get("/api/issues/search")
      .set("Authorization", `Bearer ${token}`)
      .expect(400);
  });
});

describe("saved issues", () => {
  it("supports owner-only CRUD and prevents per-user duplicates", async () => {
    const owner = await createUser("owner@example.com");
    const otherUser = await createUser("other@example.com");
    const issue = {
      id: 67890,
      number: 42,
      title: "Improve the example",
      body: "A useful description.",
      url: "https://github.com/example/project/issues/42",
      repository: "example/project",
      createdAt: "2026-12-01T00:00:00Z",
      labels: ["good first issue"],
      score: 85,
      reasons: ["Clear task."],
    };

    const created = await request(app)
      .post("/api/saved-issues")
      .set("Authorization", `Bearer ${owner.token}`)
      .send(issue)
      .expect(201);
    const savedId = created.body.savedIssue._id;
    expect(created.body.savedIssue.status).toBe("interested");
    expect(created.body.savedIssue.priority).toBe("medium");

    await request(app)
      .post("/api/saved-issues")
      .set("Authorization", `Bearer ${owner.token}`)
      .send(issue)
      .expect(409);

    await request(app)
      .post("/api/saved-issues")
      .set("Authorization", `Bearer ${otherUser.token}`)
      .send(issue)
      .expect(201);

    const ownerList = await request(app)
      .get("/api/saved-issues")
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(200);
    expect(ownerList.body.savedIssues).toHaveLength(1);

    const updated = await request(app)
      .patch(`/api/saved-issues/${savedId}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ status: "working", priority: "high", notes: "Start with tests." })
      .expect(200);
    expect(updated.body.savedIssue).toMatchObject({
      status: "working",
      priority: "high",
      notes: "Start with tests.",
    });
    await request(app)
      .patch(`/api/saved-issues/${savedId}`)
      .set("Authorization", `Bearer ${otherUser.token}`)
      .send({ status: "merged" })
      .expect(404);
    await request(app)
      .delete(`/api/saved-issues/${savedId}`)
      .set("Authorization", `Bearer ${otherUser.token}`)
      .expect(404);
    await request(app)
      .delete(`/api/saved-issues/${savedId}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(204);
  });
});
