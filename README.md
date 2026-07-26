# LeadDesk Mini

A small lead-capture tool: a public landing page with a validated intake
form, and a password-protected `/admin` dashboard to search leads and move
them through **New → Contacted → Closed**.

Stack: **MongoDB (Atlas) + Express + React (Vite) + Node** — MERN.

> Footer credit: every page includes **"Built for Digital Heroes Training
> Task"**, linked to digitalheroesco.com, per the task's live-build
> requirement.

---

## 1. Data model

Two collections, both in the `leaddesk` database.

### `leads`
| field       | type                                                   | notes                                   |
|-------------|---------------------------------------------------------|------------------------------------------|
| `name`      | String, required, 2–100 chars                            | trimmed                                   |
| `email`     | String, required, regex-validated                        | trimmed, lowercased                       |
| `budgetRange` | String, required, enum                                  | `Under $1,000` / `$1,000-$5,000` / `$5,000-$15,000` / `$15,000-$50,000` / `$50,000+` |
| `message`   | String, required, 10–2000 chars                          | trimmed                                   |
| `status`    | String, enum `New` \| `Contacted` \| `Closed`             | defaults to `New`, indexed                |
| `sourceIp`  | String, hidden (`select: false`)                          | lightweight abuse audit trail             |
| `createdAt` / `updatedAt` | Date                                        | via Mongoose `timestamps`                 |

A compound text index on `name`/`email`/`message` exists for future
full-text search; the current `/admin` search box uses a simpler escaped
regex `$or` query across the same three fields, which is easier to reason
about at this data volume and still fast with the `status` index in place.

### `admins`
| field          | type                | notes                              |
|----------------|---------------------|-------------------------------------|
| `username`     | String, unique       | lowercased                          |
| `passwordHash` | String               | bcrypt, 12 salt rounds, never serialized (`toJSON` strips it) |

There's intentionally no self-service admin signup route — admins are
created with `npm run seed:admin`, reading credentials from environment
variables. That keeps the attack surface small: nobody can create an admin
account by hitting an API endpoint.

**Why two collections instead of one:** leads are public-write / admin-read
data; admins are credentials. Keeping them separate means the public form
endpoint never touches anything related to auth, and a bug in lead handling
can't leak credential data.

---

## 2. Auth approach (Task B)

- **Passwords**: hashed with `bcryptjs` (12 rounds) before storage. The
  plaintext password is never stored or logged.
- **Sessions**: JSON Web Tokens (`jsonwebtoken`), signed with a server-side
  secret (`JWT_SECRET`), 8-hour expiry. The token is set as an **httpOnly,
  SameSite, Secure-in-production cookie** — not stored in `localStorage` —
  so it isn't readable or stealable via XSS in client JS.
- **Every admin-only route** (`GET /api/leads`, `PATCH /api/leads/:id/status`,
  `GET /api/auth/me`) runs through `middleware/auth.js`, which verifies the
  JWT and rejects with `401` if it's missing, expired, or tampered with.
- **Rate limiting** on `/api/auth/login` (10 attempts / 15 min per IP) to
  slow down credential stuffing / brute force.
- **Generic error messages** on login failure ("Invalid username or
  password") so the API never reveals whether a username exists.
- The React app calls `GET /api/auth/me` on load to check for an existing
  valid session, and `/admin` is wrapped in a `ProtectedRoute` that redirects
  to `/login` if that check fails — so refreshing the page or opening
  `/admin` in a fresh, logged-out browser correctly requires login.
- **Logout** clears the cookie server-side (`POST /api/auth/logout`).

This is a standard, well-understood pattern (bcrypt + JWT-in-httpOnly-cookie)
rather than anything novel — appropriate for a small internal admin tool.

### Validation approach

Every field is validated **twice**:
1. **Client-side** (`LeadForm.jsx`) — instant feedback, same rules as the
   server, plus a hidden honeypot field (`company`) that catches simple
   spam bots without CAPTCHA friction.
2. **Server-side** (`express-validator` in `routes/leads.js` and
   `routes/auth.js`) — the real gate. Client validation can always be
   bypassed by calling the API directly, so nothing is trusted without the
   server re-checking it.

---

## 3. Running it locally

Requires Node 18+ and a MongoDB connection string (a free
[MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) cluster
works fine — see `server/.env.example` for the format).

```bash
# 1. Backend
cd server
cp .env.example .env        # fill in MONGO_URI and JWT_SECRET
npm install
npm run seed:admin          # creates the first admin login from .env
npm run dev                 # http://localhost:5000

# 2. Frontend (separate terminal)
cd client
cp .env.example .env        # VITE_API_URL=http://localhost:5000
npm install
npm run dev                 # http://localhost:5173
```

Visit `http://localhost:5173` for the landing page and
`http://localhost:5173/admin` for the dashboard (redirects to `/login`
until you sign in with the credentials from `SEED_ADMIN_USERNAME` /
`SEED_ADMIN_PASSWORD`).

---

## 4. Deployment (free tier)

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for the full step-by-step (MongoDB
Atlas + Render for the API + Vercel/Netlify for the frontend).

---

## 5. Project structure

```
leaddesk-mini/
├── server/                # Express API
│   ├── models/            # Lead.js, Admin.js (Mongoose schemas)
│   ├── routes/             # auth.js, leads.js
│   ├── middleware/auth.js  # JWT verification
│   ├── scripts/seedAdmin.js
│   └── server.js
└── client/                 # React (Vite) app
    └── src/
        ├── pages/           # Landing, Login, Admin
        ├── components/      # LeadForm, LeadTable, Footer
        └── api/client.js    # fetch wrapper (sends cookies)
```

## 6. What I'd add with more time

- Pagination controls in the admin UI (the API already supports
  `page`/`limit`, the UI currently just renders page 1)
- CSV export of filtered leads
- Email notification to the team on new lead submission
- Refresh tokens / silent re-auth instead of a hard 8-hour cutoff
- Audit log of who changed a lead's status and when
