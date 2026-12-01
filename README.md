# Code Ladder

Code Ladder is a coding practice tracker for students. The React dashboard shows an archived sample week, weekly activity and rankings by batch, section and club. The scoring guide loads the supported platforms, topics and difficulty weights from the Express API.

## Run locally

Use Node.js 22.13 or newer and a running MongoDB instance. From the project root, open two terminals.

**Terminal 1 — Express API**

```sh
cd server
npm ci
npm run dev
```

The API defaults to port 4000 and the local database `mongodb://127.0.0.1:27017/code_ladder`. To use Atlas, set `MONGODB_URI` in an ignored `server/.env` file. Include the application database name in the URI. On startup the service connects and creates the indexes for users, problems and groups before accepting requests. Use `npm start` to run without watch mode.

**Terminal 2 — React client**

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
| `/api/v1/groups` | Active groups in an `items` array. Optional filters are `type` (batch, section or club) and `parentBatchId`. Pagination starts at `page=1` and `limit=20`, with a maximum limit of 100. A fresh database returns an empty list. |

For a separately hosted API, set `PORT`, `MONGODB_URI` and `CLIENT_ORIGIN` (the exact frontend origin, without a trailing slash) on the server. Set `VITE_API_BASE_URL` to the API URL ending in `/api/v1` before building the frontend. A frontend-only production build displays the sample dashboard.

Signup, login, problem entry and goal management are scheduled for Phase 3.
