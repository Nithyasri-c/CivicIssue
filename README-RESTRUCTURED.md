# CivicConnect

A comprehensive civic issue reporting system with role-based dashboards for Citizens, Workers, and Admins.

## Project Structure

```
root/
├── frontend/          # React + Vite + TypeScript frontend (port 3000)
│   ├── src/
│   │   ├── components/ui/   # shadcn/ui components
│   │   ├── hooks/           # Custom React hooks
│   │   ├── lib/             # Utility functions
│   │   ├── App.tsx          # Main application component
│   │   ├── main.tsx         # Entry point
│   │   └── index.css        # Global styles
│   ├── package.json
│   └── vite.config.ts
│
├── backend/           # Express + Node.js backend (port 5000)
│   ├── src/
│   │   ├── routes/          # API route handlers
│   │   ├── middleware/      # Authentication middleware
│   │   ├── lib/             # Database, auth, upload utilities
│   │   └── index.ts         # Server entry point
│   ├── prisma/
│   │   └── schema.prisma    # Database schema
│   ├── db/
│   │   └── custom.db        # SQLite database
│   ├── package.json
│   └── .env
│
└── README.md
```

## Quick Start

### 1. Start the Backend

```bash
cd backend
bun install
bun run dev
```

The backend will run on **http://localhost:5000**

### 2. Start the Frontend

```bash
cd frontend
bun install
bun run dev
```

The frontend will run on **http://localhost:3000**

### 3. Access the Application

Open http://localhost:3000 in your browser.

## Features

### Role-Based Access

- **Citizen**: Report issues, track status, give feedback, earn points
- **Worker**: View assigned tasks, update status, upload proof photos
- **Admin**: Manage all users, assign workers, view analytics

### Gamification

- Points for reporting and resolving issues
- Level system based on points
- Community leaderboard

### GPS Support

- Real GPS location for issue reporting
- Reverse geocoding for address display
- Map links for location viewing

## Technology Stack

### Frontend
- React 19
- Vite 6
- TypeScript 5
- Tailwind CSS 4
- shadcn/ui components
- Lucide icons

### Backend
- Node.js
- Express 4
- TypeScript 5
- Prisma ORM
- SQLite
- JWT authentication
- bcryptjs for password hashing
- multer for file uploads

## API Communication

The frontend uses Vite's proxy to communicate with the backend:

- `/api/*` requests are proxied to `http://localhost:5000`
- File uploads stored in `backend/uploads/`
- CORS enabled for local development

## Environment Variables

### Frontend (.env)
```env
VITE_API_URL=http://localhost:5000
```

### Backend (.env)
```env
PORT=5000
NODE_ENV=development
JWT_SECRET=your-secret-key
DATABASE_URL="file:./db/custom.db"
CORS_ORIGIN=http://localhost:3000
```

## Test Accounts

The database includes test accounts:

- **Admin**: admin@civic.com / admin123
- **Worker**: worker@civic.com / worker123
- **Citizen**: citizen@civic.com / citizen123
