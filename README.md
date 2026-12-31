# RentLoop

**Own Less. Experience More.**

RentLoop is a peer-to-peer rental marketplace. The monorepo includes a responsive React marketplace and an Express/Mongoose API.

## Requirements

- Node.js 20.19 or later
- MongoDB running as a replica set (required for transactional booking state changes)

## Setup

1. Copy `server/.env.example` to `server/.env` and configure `MONGODB_URI`, a 32+ character `JWT_SECRET`, and `CLIENT_URL=http://localhost:5173`.
2. Copy `client/.env.example` to `client/.env`.
3. Install dependencies with `npm install`, `npm install --prefix server`, and `npm install --prefix client`.
4. Start both apps with `npm run dev`. The React app is at `http://localhost:5173`; the API is at `http://localhost:5000`.
5. To populate the home page, run `npm run seed` with the server environment configured.

`npm test` runs backend tests. `npm run build` builds the frontend. MongoDB must be a replica set for transactional booking and dispute operations.

The frontend uses React, Vite, Tailwind CSS, React Router, Axios, and Lucide icons. Its visual system pairs soft grey and white surfaces with neon-lime accents.

See [API documentation](docs/api.md), [backend environment example](server/.env.example), and [frontend environment example](client/.env.example).
