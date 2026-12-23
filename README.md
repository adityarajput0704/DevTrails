# DevTrails

DevTrails helps developers find open GitHub issues that match a programming language and experience level, then save and track issues they want to work on.

## Features

- Register and log in with JWT-based authentication.
- Search open, unlocked, unassigned GitHub issues by language and level: beginner, intermediate, or advanced.
- View a 0–100 issue score and the reasons behind it.
- Cache GitHub search results in MongoDB for 10 minutes.
- Save issues to a personal board, update status, priority, and notes, or remove them.
- Keep saved issues private to their owner and prevent duplicate saves by the same user.
- Use a responsive interface for desktop and mobile.

## Technologies

- **Client:** React, Vite, React Router
- **Server:** Node.js, Express
- **Database:** MongoDB, Mongoose
- **Authentication and validation:** JWT, bcryptjs, Zod
- **Testing:** Vitest, Supertest, mongodb-memory-server
- **External API:** GitHub Issue Search API

## Architecture

```text
React client (Vite)
       │ /api requests
       ▼
Express routes → middleware → controllers
       │                         ├── GitHub Issue Search API
       │                         └── Mongoose models
       ▼
    MongoDB
```

The Vite development server proxies `/api` requests to Express. The GitHub token stays on the server and is read from the server environment; it is never sent to the browser. MongoDB stores users, saved issues, and cached search results.

## Requirements

- Node.js 20.19 or newer
- MongoDB, local or hosted
- A GitHub token for issue search

## Setup and installation

Clone the repository, then install dependencies for the root, server, and client:

```sh
git clone https://github.com/adityarajput0704/devtrails.git
cd devtrails
npm install
cd server && npm install
cd ../client && npm install
```

Create a local server environment file and add your own values:

```sh
cp server/.env.example server/.env
```

Set `MONGO_URI`, `JWT_SECRET`, `GITHUB_TOKEN`, `CLIENT_URL`, and `PORT` in `server/.env`. Keep this file private; `.env` files are ignored by Git.

## Run the application

Start the backend and frontend in separate terminals from the project root:

```sh
cd server && npm run dev
```

```sh
cd client && npm run dev
```

Open the Vite URL shown in the client terminal (usually `http://localhost:5173`). The Express server listens on port `5001` by default.

## Production deployment

When the frontend and backend are deployed separately, set `VITE_API_URL` in the frontend host's build environment to the public Express API base URL, including `/api`, for example `https://api.example.com/api`. You can copy `client/.env.example` to `client/.env.production` for a local production build and replace the example URL. Vite embeds this value at build time, so rebuild the frontend after changing it.

Set the backend's `CLIENT_URL` to the exact public frontend origin, such as `https://app.example.com`, so Express CORS allows browser requests from the deployed site. Keep `GITHUB_TOKEN`, `JWT_SECRET`, and `MONGO_URI` in the backend host's private environment settings. The Vite proxy is only for local development.

## Short demonstration

1. Register an account or log in.
2. On **Find issues**, choose a language and experience level, then search.
3. Open **Why this score?** to see how a result was scored, then save an issue.
4. Open **My board** to change its status or priority, add notes, or remove it.

## API overview

- `POST /api/auth/register` and `POST /api/auth/login` return a JWT.
- Protected routes expect `Authorization: Bearer <JWT>`.
- `GET /api/issues/search?language=JavaScript&level=beginner` searches GitHub issues. Supported levels are `beginner`, `intermediate`, and `advanced`.
- `POST /api/saved-issues` saves an issue; `GET /api/saved-issues` lists the current user's issues.
- `PATCH /api/saved-issues/:id` updates status, priority, or notes; `DELETE /api/saved-issues/:id` removes an issue.

## Tests

Run the API suite:

```sh
cd server && npm test
```

The Vitest and Supertest suite uses an in-memory MongoDB instance and mocked GitHub responses. The first run may download a MongoDB binary for `mongodb-memory-server`.

### Workflows verified

- **Authentication:** registration and login, Bearer-only authorization, deleted-user token rejection, a 72-character password, rejection of a 73-character password, and a bcrypt comparison for an unknown email.
- **Issue search:** protected access, GitHub query filters, locked-issue exclusion, score and reasons, cache reuse and expiration behavior, and one GitHub request for concurrent identical cache misses.
- **Saved issues:** create, list, update, and delete; defaults; duplicate prevention per user; and rejection of another user's update or delete.
- **Client:** `cd client && npm run build` and `npm run lint` pass. Browser checks with mocked API responses verified search/save/board interactions, retained search results when switching pages, and responsive layouts.

The latest recorded backend test run passed all 6 tests. The browser checks used mocked API responses rather than a live backend.

### Known limitations

- Automated API tests use in-memory MongoDB and mocked GitHub responses; they do not verify a live MongoDB deployment or GitHub token/API access.
- The cache tests verify expiry timestamps and that expired entries are refreshed when requested. MongoDB's background TTL deletion timing is not tested and is asynchronous.
- Frontend browser checks used mock responses. A deployed frontend/backend connection has not been verified; production requires the correct `VITE_API_URL` and backend `CLIENT_URL`.
- GitHub search is subject to GitHub availability and API rate limits.

## AI development experience: Code0

I used Code0 as a coding assistant to implement and refine features. I independently checked its changes with the API suite, client build and lint, and browser checks using mocked API responses.

Specific Code0 tasks and independent verification:

1. **Authentication fixes:** Code0 helped enforce Bearer tokens, cap login passwords, and reduce the unknown-email timing difference. I verified the relevant cases in the API suite; they passed.
2. **GitHub issue search:** Code0 helped implement language/level filters, scoring reasons, and MongoDB caching. I verified the filters, locked-issue exclusion, scores, cache refresh/reuse, and concurrent-request coalescing with mocked GitHub responses; the tests passed.
3. **Saved-issue API:** Code0 helped implement CRUD, per-user ownership, and duplicate prevention. I verified create/list/update/delete, defaults, duplicate handling, and cross-user access rejection; the tests passed.
4. **React client:** Code0 helped build and refine login, search, and board pages, including responsive layout and preserving search results between pages. I ran the client build and lint and checked search/save/board flows and page switching in a browser with mock API responses; these checks passed.
5. **Test and deployment documentation:** Code0 helped add the API test suite, README, and configurable `VITE_API_URL`. I ran all 6 API tests and verified the client build with a sample production API URL; both checks passed. No live production deployment was verified.
