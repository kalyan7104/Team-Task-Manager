# TaskFlow — Team Task Manager

A full-stack web app for managing projects, assigning tasks, and tracking progress with role-based access control.

## Live Demo
- **Frontend:** https://your-frontend.railway.app
- **Backend API:** https://your-backend.railway.app

## Features
- JWT Authentication (Signup / Login)
- Create & manage projects
- Invite team members by email (Admin / Member roles)
- Create, assign, and track tasks (TODO / IN_PROGRESS / DONE)
- Due dates with overdue detection
- Dashboard with stats (total projects, tasks, overdue)
- Role-based access: Admins manage everything; Members update their own tasks

## Tech Stack
| Layer | Tech |
|-------|------|
| Frontend | React 18, Vite, React Router v6 |
| Backend | Node.js, Express |
| Database | PostgreSQL (via Prisma ORM) |
| Auth | JWT + bcrypt |
| Deployment | Railway |

## Local Setup

### Prerequisites
- Node.js 18+
- PostgreSQL database

### Backend
```bash
cd backend
cp .env.example .env
# Edit .env with your DATABASE_URL and JWT_SECRET
npm install
npm run db:push      # creates tables
npm run dev          # starts on :5000
```

### Frontend
```bash
cd frontend
cp .env.example .env
# For local dev, leave VITE_API_URL empty (uses Vite proxy)
npm install
npm run dev          # starts on :5173
```

## Deployment on Railway

### 1. Deploy Backend
1. Create a new Railway project
2. Add a **PostgreSQL** plugin — Railway auto-sets `DATABASE_URL`
3. Connect your GitHub repo, set root directory to `backend/`
4. Add environment variable: `JWT_SECRET=your-secret-key`
5. Railway runs: `npx prisma generate && npx prisma db push && node src/index.js`

### 2. Deploy Frontend
1. Add a new service in the same Railway project
2. Set root directory to `frontend/`
3. Add environment variable: `VITE_API_URL=https://your-backend.railway.app`
4. Railway builds and serves the React app

## API Reference

### Auth
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/signup` | `{name, email, password}` | Register |
| POST | `/api/auth/login` | `{email, password}` | Login → JWT |

### Projects *(requires Bearer token)*
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/projects` | List user's projects |
| POST | `/api/projects` | Create project |
| GET | `/api/projects/:id` | Get project details |
| PUT | `/api/projects/:id` | Update project (Admin) |
| DELETE | `/api/projects/:id` | Delete project (Admin) |
| POST | `/api/projects/:id/members` | Add member by email (Admin) |
| DELETE | `/api/projects/:id/members/:userId` | Remove member (Admin) |

### Tasks *(requires Bearer token)*
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/tasks` | Create task |
| PUT | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard` | Get stats summary |

## Role-Based Access
| Action | Admin | Member |
|--------|-------|--------|
| Create/delete project | ✅ | ❌ |
| Add/remove members | ✅ | ❌ |
| Create tasks | ✅ | ✅ |
| Edit any task | ✅ | ❌ |
| Edit own/assigned task | ✅ | ✅ |
| Delete own task | ✅ | ✅ |

## Project Structure
```
team-task-manager/
├── backend/
│   ├── prisma/schema.prisma     # DB schema
│   ├── src/
│   │   ├── index.js             # Express server
│   │   ├── middleware/auth.js   # JWT middleware
│   │   └── routes/
│   │       ├── auth.js
│   │       ├── projects.js
│   │       ├── tasks.js
│   │       └── dashboard.js
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # Router + Auth context
│   │   ├── api/client.js        # Axios instance
│   │   └── pages/
│   │       ├── Login.jsx
│   │       ├── Signup.jsx
│   │       ├── Dashboard.jsx
│   │       ├── Projects.jsx
│   │       └── ProjectDetail.jsx
│   └── package.json
└── README.md
```
