# CivicConnect - Frontend

React + Vite + TypeScript + Tailwind CSS frontend for the CivicConnect civic issue reporting system.

## Prerequisites

- Node.js 18+ or Bun
- Backend server running on port 5000

## Installation

```bash
bun install
# or
npm install
```

## Environment Variables

Create a `.env` file in this directory:

```env
VITE_API_URL=http://localhost:5000
```

## Running the Development Server

```bash
bun run dev
# or
npm run dev
```

The frontend will run on **port 3000** (or the next available port).

## Building for Production

```bash
bun run build
# or
npm run build
```

## Features

- **Landing Page**: Hero section, role cards, features overview
- **Citizen Dashboard**: Report issues, track status, view leaderboard
- **Worker Dashboard**: View assigned tasks, update status, upload proof
- **Admin Dashboard**: Manage users, assign workers, view all issues
- **Gamification**: Points, levels, and leaderboard system
- **GPS Location**: Real GPS support for issue location

## API Proxy

API requests are proxied to the backend server via Vite's proxy configuration:

- `/api/*` → `http://localhost:5000/api/*`
- `/uploads/*` → `http://localhost:5000/uploads/*`
- `/proofs/*` → `http://localhost:5000/proofs/*`
