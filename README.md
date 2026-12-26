# Samayalkaara Nanban

*Your cooking friend who knows your kitchen, your budget and your body.*

A web app for phone and laptop that helps bachelors in India save money by cooking what they already have. Built for the Sarvam AI Year-End Hackathon.

**Status:** project set up, with empty screens. Features come next.

## What is where

| Folder | What it holds |
|---|---|
| `frontend/` | The screens: React, Vite, TypeScript, Tailwind CSS |
| `backend/` | The API: FastAPI. Returns sample data for now |
| `supabase/migrations/` | Database files, to run in order |
| `docs/` | PRD, build plan, data model, API contracts |

## Run it

You need Node.js 22 or newer and Python 3.11 or newer. Use two terminals, both starting in this folder. The commands are for Windows PowerShell.

**1. Backend**

```powershell
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt -r requirements-dev.txt
.venv\Scripts\python -m uvicorn app.main:app --reload
```

**2. Frontend**

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Home should say "Nanban's kitchen is open."
To try the API, open http://localhost:8000/docs, press **Authorize** and type any word.

After the first time, you only need the last command in each part.

## Check your work

| Where | Command | What it checks |
|---|---|---|
| `backend` | `.venv\Scripts\python -m pytest` | Every endpoint matches its contract |
| `frontend` | `npm run lint` | Common mistakes |
| `frontend` | `npm run build` | TypeScript errors, and that the app builds |

## Secrets

Real keys go in `.env` files, which stay on your computer. Only `.env.example` files, without values, go to GitHub. The Sarvam key belongs in `backend` only.
