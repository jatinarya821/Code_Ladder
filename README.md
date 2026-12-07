# Code Ladder

Code Ladder is a coding practice tracker for students. The React dashboard shows weekly activity and rankings by batch, section and club from saved problems. The scoring guide loads the supported platforms, topics and difficulty weights from the Express API.

## Run locally

Use Node.js 22.13 or newer and a MongoDB replica set (or Atlas cluster). Transactions are required for safe registration and group deletion; a standalone MongoDB server is not sufficient. Before starting the API, configure the replica set and environment as described below. Then open two terminals from the project root.

**Terminal 1 — Express API**

```sh
cd server
npm ci
npm run dev
```

Before starting the API, set `JWT_SECRET` in the ignored `server/.env` file. Generate a signing secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. On Render, set a separate secret under the same name before deploying.

The API defaults to port 4000. Set `MONGODB_URI` to a replica-set database. To use Atlas, set `MONGODB_URI` in `server/.env`. Include the application database name in the URI. On startup the service connects and creates the indexes for users, problems and groups before accepting requests. Use `npm start` to run without watch mode.

**Optional: start a separate local replica set on Windows**

If MongoDB is installed as a standalone server, leave it running and start a separate replica set with its own data directory. In a new PowerShell terminal, adjust the `mongod.exe` path if your installed version differs:

```powershell
New-Item -ItemType Directory -Force "$env:LOCALAPPDATA\CodeLadderReplica" | Out-Null
& "C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe" --replSet codeLadderLocal --port 27018 --bind_ip 127.0.0.1 --dbpath "$env:LOCALAPPDATA\CodeLadderReplica"
```

Keep that terminal open. In another terminal, from `server/`, run `npm ci` first, then run this command once to initialize the replica set:

```powershell
node --input-type=module -e "import mongoose from 'mongoose'; const c = new mongoose.mongo.MongoClient('mongodb://127.0.0.1:27018/?directConnection=true'); await c.connect(); await c.db('admin').command({replSetInitiate:{_id:'codeLadderLocal',members:[{_id:0,host:'127.0.0.1:27018'}]}}); await c.close()"
```

Set `MONGODB_URI=mongodb://127.0.0.1:27018/code_ladder_dev?replicaSet=codeLadderLocal` in `server/.env.development.local`, then restart `npm run dev`. This is a separate database; accounts and problems in the old standalone database are not automatically copied.

**Terminal 2 — React client**

Keep the API terminal open while using Vite. For local signup testing with a separate database, put `MONGODB_URI=mongodb://127.0.0.1:27017/code_ladder_dev?replicaSet=rs0` (adjust the host, port and replica-set name for your setup) in `server/.env.development.local`. The dev script reads this override after `.env`. Production startup and operator commands use their configured database separately.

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

Run `npm test` in `server/` against a local replica set. For the Windows example above, run:

```powershell
$env:TEST_MONGODB_URI = "mongodb://127.0.0.1:27018/?replicaSet=codeLadderLocal"
npm test
```

The test suite creates and drops a temporary database. Never point `TEST_MONGODB_URI` at production. The default test URI is `mongodb://127.0.0.1:27017/?replicaSet=rs0`.

### Recovering legacy group locks

Older versions could leave `deleting` or `pendingReferences` flags behind after an interruption. This release keeps checking those flags for compatibility during rolling deployments. Do not clear them while any old or new API instance or group operator may be running: that could break an in-flight operation. If stale locks are actually present, stop all API instances and group operators, verify `MONGODB_URI` points to the intended database, then run `npm run recover-group-locks -- --confirm-api-stopped` from `server/`. Restart the API afterwards. This clears only the old lock flags; it does not delete groups or accounts.
