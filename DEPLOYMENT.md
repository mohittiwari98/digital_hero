# Deployment guide (all free tier)

Three pieces: **MongoDB Atlas** (database) → **Render** (API) →
**Vercel** or **Netlify** (React frontend). Total cost: $0.

## 1. Database — MongoDB Atlas

1. Create a free account at https://www.mongodb.com/cloud/atlas/register
2. Create a free **M0** cluster (any region close to you).
3. Under **Database Access**, add a database user with a strong password.
4. Under **Network Access**, add `0.0.0.0/0` (allow from anywhere) — fine
   for this small demo; for a real client you'd restrict this to your
   server's IP.
5. Click **Connect → Drivers**, copy the connection string. It looks like:
   `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
6. Add a database name to the path, e.g. end it with `/leaddesk` before the
   `?`.

## 2. API — Render

1. Push this repo to GitHub (public, per the task requirement).
2. Go to https://render.com → **New → Web Service** → connect the repo.
3. Settings:
   - **Root directory**: `server`
   - **Build command**: `npm install`
   - **Start command**: `npm start`
   - **Instance type**: Free
4. Add environment variables (from `server/.env.example`):
   - `MONGO_URI` — your Atlas connection string
   - `JWT_SECRET` — generate one: `openssl rand -base64 48`
   - `JWT_EXPIRES_IN` — `8h`
   - `CLIENT_ORIGIN` — your Vercel/Netlify URL once you have it (comma
     separate if you also want to keep `http://localhost:5173` during
     testing)
   - `SEED_ADMIN_USERNAME`, `SEED_ADMIN_PASSWORD` — your admin login
   - `NODE_ENV` — `production`
5. Deploy. Once live, open Render's **Shell** tab for the service and run:
   ```
   npm run seed:admin
   ```
   This creates the admin login in the database (safe to re-run; it
   upserts by username).
6. Note the deployed API URL, e.g. `https://leaddesk-mini-api.onrender.com`.

> Free Render web services spin down after inactivity and take ~30-50s to
> wake up on the first request — mention this in your Loom so it isn't
> mistaken for a bug.

## 3. Frontend — Vercel

1. Go to https://vercel.com → **New Project** → import the same repo.
2. **Root directory**: `client`
3. Framework preset: Vite (auto-detected)
4. Environment variable:
   - `VITE_API_URL` — the Render API URL from step 2.6, no trailing slash
5. Deploy. Note the deployed URL, e.g. `https://leaddesk-mini.vercel.app`.

## 4. Close the loop

Go back to Render and update `CLIENT_ORIGIN` to your real Vercel URL (so
CORS + the cookie's `SameSite=None` policy work), then redeploy the API.

## 5. Verify from a fresh browser

Open the Vercel URL in an incognito window with no local state:
- Submit the public lead form → confirm the success state.
- Go to `/admin` → confirms you're redirected to `/login`.
- Log in with the seeded admin credentials → confirms the lead you just
  submitted appears, search works, and changing its status persists after
  a page refresh.

That's the flow to record in the Loom for Task B.
