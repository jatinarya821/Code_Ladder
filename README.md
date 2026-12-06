# Code Ladder

Code Ladder is a coding practice tracker for students. The React dashboard shows weekly activity and rankings by batch, section and club from saved problems. The scoring guide loads the supported platforms, topics and difficulty weights from the Express API.

## Run locally

Use Node.js 22.13 or newer and a running MongoDB instance. From the project root, open two terminals.

**Terminal 1 — Express API**

```sh
cd server
npm ci
npm run dev
```

Before starting the API, set `JWT_SECRET` in the ignored `server/.env` file. Generate a signing secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. On Render, set a separate secret under the same name before deploying.

The API defaults to port 4000 and the local database `mongodb://127.0.0.1:27017/code_ladder`. To use Atlas, set `MONGODB_URI` in `server/.env`. Include the application database name in the URI. On startup the service connects and creates the indexes for users, problems and groups before accepting requests. Use `npm start` to run without watch mode.

**Terminal 2 — React client**

Keep the API terminal open while using Vite. For local signup testing with a separate database, put `MONGODB_URI=mongodb://127.0.0.1:27017/code_ladder_dev` in `server/.env.development.local`. The dev script reads this override after `.env`. Production startup and operator commands use their configured database separately.

```sh
cd client
npm ci
npm run dev
```

Open the URL Vite prints. It proxies `/api/v1` to port 4000. Expand **Platforms and topics** in the scoring guide to see the catalog. To check the frontend, run `npm run lint` and `npm run build` in `client/`.

## Phase 2 API

| GET route | Response |
| --- | --- |
| `/api/v1/health` | Returns 200 when MongoDB answers a ping, or 503 if the running API loses database access. |
| `/api/v1/catalog` | Catalog version, five platforms, seventeen topics and three scored difficulties. Entries use stable keys and display labels. |
| `/api/v1/groups` | Active groups in an `items` array. Optional filters are `type` (batch, section or club) and `parentBatchId`. Pagination starts at `page=1` and `limit=20`, with a maximum limit of 100. On first startup with this version, the API provisions batches 2024 through 2029 with section A in its configured database. |

For a separately hosted API, set `PORT`, `MONGODB_URI` and `CLIENT_ORIGIN` (the exact frontend origin, without a trailing slash) on the server. Set `VITE_API_BASE_URL` to the API URL ending in `/api/v1` before building the frontend. A frontend-only production build displays the sample dashboard.

## Student accounts and practice logs

From `server/`, run `npm run add-groups -- "2028" "A" "Algo Club"` to provision registration choices. Substitute your actual batch, section and optional club. Repeat for other sections. The command uses the configured database and reuses existing groups. Public registration requires an active batch and one of its sections.

Choose **Sign in → Create a student account**. The personal dashboard supports logging, filtering, editing and deleting solved problems and updating daily and weekly targets. The one-hour bearer token is held in React memory. Signing out or reloading the page clears the local session. Progress, streaks, charts and the leaderboard are calculated from saved entries.

All routes below start with `/api/v1`. Protected routes accept `Authorization: Bearer <token>`.

| Route | Purpose |
|---|---|
| `POST /auth/register`, `POST /auth/login` | Return the signed-in account and token. Registration always creates a Student. |
| `GET /me`, `PATCH /me/goals` | Read your account or set positive whole-number targets. |
| `GET /me/problems`, `POST /me/problems` | List or record your solves. List filters are platform, topic and difficulty, with page and limit. |
| `PATCH /me/problems/:id`, `DELETE /me/problems/:id` | Change or remove one of your entries. |
| `GET /admin/users` | List accounts with an authenticated Admin role. |
| `GET /me/dashboard` | Personal totals, goal progress, streaks and topic/difficulty counts. |
| `GET /community`, `GET /leaderboards`, `GET /profiles/:userId` | Public weekly activity, ranked students and profile statistics. |
| `GET /admin/problems`, `DELETE /admin/problems/:id` | Review or remove a problem as an admin. |
| `GET /admin/groups`, `POST /admin/groups`, `PATCH /admin/groups/:id`, `DELETE /admin/groups/:id` | List, create, rename, archive, restore or delete unused groups as an admin. |

To create the first admin, register normally, verify the account and its ID directly in the target database, then run `npm run promote-admin -- <userId>` from `server/` with operator database access. Sign in again to refresh the displayed role. The API checks the current database role on every admin request.

Run `npm test` in `server/` with MongoDB available at `127.0.0.1:27017`. The suite creates a disposable local database for the access-control and practice-log checks.
