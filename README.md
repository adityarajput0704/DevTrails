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

Run the API test suite:

```sh
cd server && npm test
```

The suite uses Vitest and Supertest with an in-memory MongoDB instance, and mocks GitHub API responses. The first run may download a MongoDB binary for `mongodb-memory-server`.

## AI development experience: Code0

I used Code0 as a coding assistant to implement and refine parts of DevTrails. I reviewed the changes and ran builds, lint checks, and tests rather than treating generated code as automatically verified.

Specific tasks Code0 assisted with:

1. Tightening authentication behavior, including the Bearer token scheme, login password limit, and a dummy password comparison for unknown email addresses.
2. Implementing GitHub issue search with language and level filters, issue scoring explanations, and MongoDB caching.
3. Building saved-issue CRUD with per-user ownership, duplicate prevention, status, priority, and notes.
4. Creating the React/Vite login, search, and board pages, then refining responsive layouts and preserving search results when switching pages.
5. Adding Vitest/Supertest API coverage with in-memory MongoDB and mocked GitHub responses, plus project setup documentation.
