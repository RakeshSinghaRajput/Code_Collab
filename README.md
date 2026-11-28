# CodeCollab - Collaborative Code Snippet Sharing & Review Platform

A full-stack collaborative code snippet sharing platform built with React, Vite, Express, MongoDB, and Socket.IO.

## Features

### User Management
- User registration with name, username, email, and password
- JWT authentication with access tokens (15m) and refresh tokens (7d)
- Profile management (view and update)
- Role-Based Access Control: Admin, Editor, Viewer
- Admin user management (list users, update roles)

### Code Snippet Management
- Create, edit, and delete code snippets
- View snippet details with syntax highlighting
- Share snippets via unique shareable URL
- Set visibility: Public, Private, or Unlisted
- Add title, description, tags, and select programming language
- Snippet-level access control (owner, collaborators with EDITOR/VIEWER permissions)

### Real-Time Collaborative Editing
- Multiple users edit the same snippet simultaneously
- Real-time code synchronization via Socket.IO
- Connected user presence indicators
- Cursor position broadcasting
- Unauthorized users cannot join editing sessions

### Version History
- Automatic version creation on code changes
- View version history with version numbers and summaries
- Compare two versions side-by-side
- Restore an earlier version (creates a new version)
- Restore strategy preserves full version history

### Comment and Review System
- Add comments to specific code lines
- Threaded replies to comments
- Resolve and reopen discussions
- Real-time comment updates via Socket.IO
- Mock email notifications for new comments

### Search and Filtering
- Full-text search across titles, tags, code content, and descriptions
- Filter by programming language, author, and creation date
- Pagination support
- Empty states for no results

### Activity Feed
- Real-time activity updates (snippet created/updated, comment added, discussion resolved, snippet shared)
- Socket.IO live updates
- User, snippet, and action details

## Technology Stack

### Frontend
- React.js with Vite
- React Router for client-side routing
- Zustand for state management
- Monaco Editor for code editing
- Socket.IO Client for real-time features
- Axios for API calls
- Tailwind CSS for styling
- Lucide React for icons
- date-fns for date formatting

### Backend
- Node.js with Express.js
- MongoDB with Mongoose ODM
- Socket.IO for real-time collaboration
- JWT authentication with refresh tokens (HTTP-only cookies)
- bcryptjs for password hashing
- Zod for request validation
- Swagger/OpenAPI for API documentation
- Helmet, CORS, and rate limiting for security

## Project Structure

```
CodeSnippit/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js              # MongoDB connection
│   │   │   └── swagger.js         # Swagger/OpenAPI config
│   │   ├── controllers/           # (route handlers inline in routes)
│   │   ├── middleware/
│   │   │   ├── auth.js            # JWT auth, role-based access
│   │   │   └── validate.js        # Zod validation middleware
│   │   ├── models/
│   │   │   ├── User.js            # User schema & model
│   │   │   ├── Snippet.js         # Snippet schema & model
│   │   │   ├── SnippetVersion.js  # Version history schema
│   │   │   ├── Comment.js         # Comment schema & model
│   │   │   ├── Activity.js        # Activity feed schema
│   │   │   └── Notification.js    # Notification schema
│   │   ├── routes/
│   │   │   ├── authRoutes.js      # Auth & user management
│   │   │   ├── snippetRoutes.js   # Snippet CRUD, share, versions
│   │   │   ├── commentRoutes.js   # Comments & threads
│   │   │   ├── activityRoutes.js  # Activity feed
│   │   │   └── notificationRoutes.js
│   │   ├── services/
│   │   │   ├── activityService.js # Activity logging with Socket.IO
│   │   │   └── notificationService.js
│   │   ├── sockets/
│   │   │   └── collabSocket.js    # Real-time collaboration
│   │   ├── utils/
│   │   │   └── snippetAccess.js   # Snippet-level permission checks
│   │   └── server.js              # Express app entry point
│   ├── seed.js                    # Database seeder
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppShell.jsx       # Sidebar navigation shell
│   │   │   ├── CreateSnippetModal.jsx
│   │   │   ├── ShareModal.jsx
│   │   │   └── SnippetCard.jsx
│   │   ├── lib/
│   │   │   ├── api.js             # Axios instance & API wrappers
│   │   │   └── utils.js           # TimeAgo, languages
│   │   ├── pages/
│   │   │   ├── App.jsx            # Route configuration
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── MySnippetsPage.jsx
│   │   │   ├── SharedPage.jsx
│   │   │   ├── ExplorePage.jsx
│   │   │   ├── ActivityPage.jsx
│   │   │   ├── SettingsPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── SignUpPage.jsx
│   │   │   └── LiveEditorPage.jsx
│   │   ├── store/
│   │   │   ├── useAuthStore.js    # Auth state (Zustand)
│   │   │   └── useSocketStore.js  # Socket.IO state
│   │   ├── index.css              # Tailwind CSS + custom components
│   │   └── main.jsx               # React entry point
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── .env
```

## Setup Instructions

### Prerequisites
- Node.js (v18 or higher)
- MongoDB Atlas account or local MongoDB instance
- npm or yarn

### 1. Clone the Repository

```bash
# Clone or navigate to the project directory
cd D:\CodeSnippit
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Configure environment variables
# Edit .env with your MongoDB URI and other settings
# Example .env:
# MONGO_URI="mongodb+srv://<user>:<pass>@cluster.mongodb.net/codecollab?retryWrites=true&w=majority"
# PORT=5000
# CLIENT_URL=http://localhost:3000
# JWT_ACCESS_SECRET=your-secret-key
# JWT_REFRESH_SECRET=your-refresh-secret
# JWT_ACCESS_EXPIRES=15m
# JWT_REFRESH_EXPIRES=7d

# Seed the database (optional - creates demo users and snippets)
npm run seed

# Start the development server
npm run dev

# Backend runs on http://localhost:5000
# Swagger docs at http://localhost:5000/api/docs
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Configure environment variables
# Edit .env if needed:
# VITE_API_URL=http://localhost:5000/api
# VITE_WS_URL=http://localhost:5000

# Start the development server
npm run dev

# Frontend runs on http://localhost:3000
```

### 4. Access the Application

Open your browser and navigate to: **http://localhost:3000**

#### Demo Credentials (after seeding)
| Email | Password | Role |
|-------|----------|------|
| sarah.chen@codecollab.io | password123 | ADMIN |
| alex.rivera@codecollab.io | password123 | EDITOR |
| elena.rostova@codecollab.io | password123 | VIEWER |

## API Documentation

Swagger/OpenAPI documentation is available at:
```
http://localhost:5000/api/docs
```

### Key API Endpoints

#### Authentication
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /api/auth/register | Register new user | No |
| POST | /api/auth/login | Login with credentials | No |
| POST | /api/auth/logout | Logout | No |
| POST | /api/auth/refresh | Refresh access token | Cookie |
| GET | /api/auth/me | Get current user | Bearer |
| PATCH | /api/auth/me | Update profile | Bearer |
| GET | /api/auth/users | List users (Admin) | Bearer + ADMIN |
| PATCH | /api/auth/users/:id/role | Update user role (Admin) | Bearer + ADMIN |
| GET | /api/auth/users/:id/snippets | Get user's snippets | Bearer |

#### Snippets
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | /api/snippets | List/search snippets with filters | Optional |
| GET | /api/snippets/:id | Get snippet by ID or shareSlug | Optional |
| POST | /api/snippets | Create new snippet | Bearer + EDITOR/ADMIN |
| PATCH | /api/snippets/:id | Update snippet | Bearer + Edit permission |
| DELETE | /api/snippets/:id | Delete snippet | Bearer + Owner/Admin |
| POST | /api/snippets/:id/share | Share snippet with collaborator | Bearer + Owner/Admin |
| DELETE | /api/snippets/:id/share/:userId | Remove collaborator | Bearer + Owner/Admin |
| GET | /api/snippets/:id/versions | Get version history | Optional |
| GET | /api/snippets/:id/versions/compare | Compare two versions | Optional |
| POST | /api/snippets/:id/versions/:versionId/restore | Restore a version | Bearer + Edit permission |

#### Comments
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | /api/snippets/:id/comments | Get comments (threaded) | Optional |
| POST | /api/snippets/:id/comments | Add comment | Bearer |
| PATCH | /api/snippets/comments/:id | Edit comment | Bearer + Author/Admin |
| PATCH | /api/snippets/comments/:id/resolve | Resolve/reopen discussion | Bearer |
| DELETE | /api/snippets/comments/:id | Delete comment | Bearer + Author/Admin |

#### Activity
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | /api/activities | Get activity feed | Optional |

#### Notifications
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | /api/notifications | Get user notifications | Bearer |
| PATCH | /api/notifications/:id/read | Mark notification as read | Bearer |
| PATCH | /api/notifications/read-all | Mark all as read | Bearer |

## Security

- Passwords hashed with bcrypt (10 salt rounds)
- JWT access tokens expire in 15 minutes
- Refresh tokens stored in HTTP-only cookies (7 day expiry)
- Role-based access control on all protected endpoints
- Snippet-level access control (owner, collaborators, visibility)
- Rate limiting on API requests (150 requests/minute)
- CORS configured for frontend origin
- Helmet security headers
- Input validation with Zod schemas

## Real-Time Features

Socket.IO is used for:
- Collaborative editing presence (who's online)
- Real-time code synchronization
- Cursor position broadcasting
- Real-time comment updates
- Real-time activity feed updates

## Database Models

### User
- name, username, email, passwordHash, bio, avatarUrl, role (ADMIN/EDITOR/VIEWER), timestamps

### Snippet
- title, description, code, language, tags, owner, visibility (public/private/unlisted), shareSlug, collaborators[], timestamps

### SnippetVersion
- snippet, versionNumber, code, author, summary, createdAt

### Comment
- snippet, version, lineNumber, author, parentComment, content, isResolved, timestamps

### Activity
- user, snippet, action, metadata, createdAt

### Notification
- recipient, message, snippet, isRead, createdAt

## License

MIT