# DevTrails

DevTrails helps you find open GitHub issues by language and experience level, then track the issues you want to work on.

## Requirements

- Node.js 20.19 or newer
- MongoDB (local or hosted)
- A GitHub token for issue search

## Setup

Install dependencies from the repository root, then install the server and client dependencies:

```sh
npm install
cd server && npm install
cd ../client && npm install
```

Create the server environment file and fill in your local values:

```sh
cp server/.env.example server/.env
```

Never commit `server/.env` or share its secret values. Start the server and client in separate terminals:

```sh
cd server && npm run dev
```

```sh
cd client && npm run dev
```

Open the Vite URL shown in the client terminal (normally `http://localhost:5173`). The client proxies `/api` requests to the Express server on port `5001`.

## API

- `POST /api/auth/register` and `POST /api/auth/login` create a session and return a JWT.
- Protected routes expect `Authorization: Bearer <JWT>`.
- `GET /api/issues/search?language=JavaScript&level=beginner` searches open, unlocked, unassigned issues. Levels are `beginner`, `intermediate`, and `advanced`.
- `/api/saved-issues` supports `POST` and `GET`; `/api/saved-issues/:id` supports `PATCH` and `DELETE`.

The GitHub token is used only by the server. Issue search results are cached in MongoDB for 10 minutes.

## Tests

```sh
cd server && npm test
```

The API tests use Vitest, Supertest, and an in-memory MongoDB instance. GitHub requests are mocked. The first test run may download a MongoDB binary for the in-memory server.
