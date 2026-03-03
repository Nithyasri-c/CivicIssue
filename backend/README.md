# CivicConnect - Backend

Express + Node.js + Prisma + SQLite backend for the CivicConnect civic issue reporting system.

## Prerequisites

- Node.js 18+ or Bun
- SQLite (included)

## Installation

```bash
bun install
# or
npm install
```

## Environment Variables

Create a `.env` file in this directory:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-change-in-production

# Database
DATABASE_URL="file:./db/custom.db"

# CORS Origin (frontend URL)
CORS_ORIGIN=http://localhost:3000
```

## Database Setup

The database is already set up with Prisma. To regenerate the Prisma client:

```bash
bun run db:generate
# or
npm run db:generate
```

To reset the database:

```bash
bun run db:push
# or
npm run db:push
```

## Running the Development Server

```bash
bun run dev
# or
npm run dev
```

The backend will run on **port 5000**.

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/session` - Get current session

### Users
- `GET /api/users` - Get all users (admin) or workers
- `POST /api/users` - Create new user (admin only)
- `PUT /api/users/:id` - Update user (admin only)
- `DELETE /api/users/:id` - Delete user (admin only)

### Issues
- `GET /api/issues` - Get all issues (filtered by role)
- `GET /api/issues/:id` - Get single issue
- `POST /api/issues` - Create new issue
- `PUT /api/issues/:id` - Update issue (status, assign worker)
- `DELETE /api/issues/:id` - Delete issue (admin only)

### Feedback
- `GET /api/feedback` - Get all feedback
- `POST /api/feedback` - Submit feedback

### Leaderboard
- `GET /api/leaderboard` - Get top users by points

### Health Check
- `GET /api/health` - Server health status

## User Roles

- **CITIZEN**: Report issues, track status, give feedback
- **WORKER**: View assigned tasks, update status, upload proof
- **ADMIN**: Manage all users, assign workers, full system access

## Points System

- Issue reported: 10 points
- Issue with photo: +5 points
- Issue with location: +3 points
- Issue with GPS: +5 points
- Issue resolved: +25 points (bonus to reporter)

## Level System

Points determine user level:
- Level 1: 0-49 points
- Level 2: 50-99 points
- Level 3: 100-249 points
- Level 4: 250-499 points
- Level 5: 500-999 points
- Level 10: 1000+ points
