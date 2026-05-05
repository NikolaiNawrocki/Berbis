# How to Run Berbis 🚀

You can run the application in two ways: using a single command (recommended) or by running the backend and frontend separately.

## Prerequisites

- Node.js (v18 or higher)
- npm

## Initial Setup

Before running the app for the first time, make sure dependencies are installed and the database is set up:

```bash
# In the root directory
npm install

# Initialize the database
cd server
npm install
npx prisma db push
cd ..
```

---

## Option 1: The Easy Way (Recommended)

Run both the backend and frontend with a single command from the root directory:

```bash
npm run dev:all
```

This will start:
- Backend server on port **5000**
- Frontend application on port **5173** (or next available)

---

## Option 2: The Manual Way

If you prefer to see logs in separate terminals, you can run them individually.

**Terminal 1 (Backend):**
```bash
cd server
npm start
```
*Wait for "Server running on port 5000" and "Connected to database"*

**Terminal 2 (Frontend):**
```bash
npm run dev
```

---

## Troubleshooting

### Port Conflicts
If you see `EADDRINUSE`, it means the port is already taken.
- **Backend**: Needs port 5000. Kill any process using it.
- **Frontend**: Vite will automatically try the next available port (5174, etc).

### Database Issues
If you see database errors, try regenerating the Prisma client:
```bash
cd server
npx prisma generate
```

### "File Locked" Error
If you cannot start the server because of a file lock (e.g., `query-engine-windows.exe`), close all Node.js processes or restart your computer.
