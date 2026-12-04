# CodeCollab — Collaborative Code Snippet Sharing & Review Platform

A full-stack real-time collaborative code snippet platform built with **React + Vite** (frontend) and **Express + MongoDB + Socket.IO** (backend).

---

## Project Structure

```
CodeSnippit/
├── backend/     ← Express API + Socket.IO  (port 5000)
└── frontend/    ← React + Vite SPA         (port 3000)
```

---

## Quick Start

### 1. Backend

```powershell
cd backend

# Install dependencies
npm install

# Configure environment
copy .env.example .env
# Edit .env with your credentials (see Environment Variables below)

# (Optional) Seed the database with demo data
npm run seed

# Start dev server
npm run dev
```

> Backend runs at **http://localhost:5000**  
> Swagger API docs at **http://localhost:5000/api/docs**

---

### 2. Frontend

```powershell
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

> Frontend runs at **http://localhost:3000**

---

## Environment Variables

### `backend/.env`

| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string |
| `PORT` | Backend port (default: 5000) |
| `NODE_ENV` | `development` or `production` |
| `CLIENT_URL` | Frontend URL (e.g. `http://localhost:3000`) |
| `JWT_ACCESS_SECRET` | Secret for signing JWT access tokens |
| `JWT_REFRESH_SECRET` | Secret for signing JWT refresh tokens |
| `JWT_ACCESS_EXPIRES` | Access token expiry (default: `15m`) |
| `JWT_REFRESH_EXPIRES` | Refresh token expiry (default: `7d`) |
| `GITHUB_CLIENT_ID` | GitHub OAuth App client ID |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth App client secret |
| `GITHUB_CALLBACK_URL` | `http://localhost:5000/api/auth/github/callback` |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `GOOGLE_CALLBACK_URL` | `http://localhost:5000/api/auth/google/callback` |

---

## OAuth Setup

### GitHub OAuth

1. Go to **GitHub → Settings → Developer settings → OAuth Apps → New OAuth App**
2. Fill in:
   - **Application name**: CodeCollab (or any name)
   - **Homepage URL**: `http://localhost:3000`
   - **Authorization callback URL**: `http://localhost:5000/api/auth/github/callback`
3. Click **Register application**
4. Copy **Client ID** and **Client Secret** into `backend/.env`:
   ```
   GITHUB_CLIENT_ID=your_client_id_here
   GITHUB_CLIENT_SECRET=your_client_secret_here
   ```

### Google OAuth

1. Go to **Google Cloud Console → APIs & Services → Credentials**
2. Click **Create Credentials → OAuth client ID**
3. Set **Application type** to **Web application**
4. Add **Authorized redirect URI**: `http://localhost:5000/api/auth/google/callback`
5. Click **Create**
6. Copy **Client ID** and **Client Secret** into `backend/.env`:
   ```
   GOOGLE_CLIENT_ID=your_client_id_here
   GOOGLE_CLIENT_SECRET=your_client_secret_here
   ```
7. Also configure the **OAuth consent screen** (External) with your app name and your Gmail as a test user.

> **Note:** For production, replace all `localhost` URLs with your deployed domain.

---

## Demo Credentials (after seeding)

| User | Email | Password | Role |
|------|-------|----------|------|
| Sarah Chen | sarah.chen@codecollab.io | password123 | ADMIN |
| Alex Rivera | alex.rivera@codecollab.io | password123 | EDITOR |
| Elena Patel | elena.patel@codecollab.io | password123 | VIEWER |

---

## Features

- **Authentication**: Email/password + GitHub OAuth + Google OAuth
- **JWT**: Short-lived access tokens (15m) + HTTP-only refresh token cookies (7d)
- **Role-Based Access Control**: ADMIN / EDITOR / VIEWER
- **Code Snippets**: Create, edit, delete, search, filter by language/visibility
- **Real-time Collaboration**: Socket.IO live editing with presence indicators
- **Version History**: Auto-saved snapshot on every save with diff comparison
- **Comments & Threads**: Inline comments on snippets with resolve/reopen
- **Sharing**: Share snippets with specific users (viewer or editor permission)
- **Activity Feed**: Global timeline of snippet/comment events
- **Notifications**: Real-time in-app notifications
- **API Docs**: Swagger UI at `/api/docs`

---

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register with email/password |
| POST | `/api/auth/login` | Login with email/password |
| POST | `/api/auth/logout` | Logout (clear refresh cookie) |
| POST | `/api/auth/refresh` | Refresh access token |
| GET | `/api/auth/me` | Get current user |
| PATCH | `/api/auth/me` | Update profile |
| GET | `/api/auth/github` | Initiate GitHub OAuth |
| GET | `/api/auth/github/callback` | GitHub OAuth callback |
| GET | `/api/auth/google` | Initiate Google OAuth |
| GET | `/api/auth/google/callback` | Google OAuth callback |

### Snippets
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/snippets` | List snippets (with filters) |
| POST | `/api/snippets` | Create snippet |
| GET | `/api/snippets/:id` | Get snippet |
| PATCH | `/api/snippets/:id` | Update snippet |
| DELETE | `/api/snippets/:id` | Delete snippet |
| POST | `/api/snippets/:id/share` | Share with user |
| GET | `/api/snippets/:id/versions` | Version history |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, React Router v6, Zustand, Tailwind CSS v4, Monaco Editor |
| Backend | Node.js, Express.js (ESM), Mongoose, Socket.IO |
| Auth | JWT (access + refresh), Passport.js (GitHub + Google OAuth) |
| Database | MongoDB Atlas |
| Validation | Zod |
| Docs | Swagger UI |
