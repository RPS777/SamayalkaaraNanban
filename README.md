# Samayalkaara Nanban

*Your cooking friend who knows your kitchen, your budget and your body.*

A web app for phone and laptop that helps bachelors in India save money by cooking what they already have. Built for the Sarvam AI Year-End Hackathon.

**Status:** all the main features work on a computer: voice groceries, expiry, dishes, cooking by voice, budget and taste control, in English and Tamil. Going online is next: [docs/go-online.md](docs/go-online.md).

## What is where

| Folder | What it holds |
|---|---|
| `frontend/` | The screens: React, Vite, TypeScript, Tailwind CSS |
| `backend/` | The API: FastAPI. The fixed rules, the database and all Sarvam calls |
| `supabase/migrations/` | Database files, to run in order |
| `docs/` | PRD, build plan, data model, API contracts |

## Run it

You need Node.js 22 or newer and Python 3.11 or newer. Fill in the two settings files first: step 8 of [docs/supabase-setup.md](docs/supabase-setup.md). Use two terminals, both starting in this folder. The commands are for Windows PowerShell.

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

Open http://localhost:5173 and sign in. A new person first gets a short chat, then Home.
All API addresses are listed at http://localhost:8000/docs. They need a real login, so the easiest way to try them is through the app.

After the first time, you only need the last command in each part.

## Set up Supabase

Follow [docs/supabase-setup.md](docs/supabase-setup.md). Only one person needs to create the project.

## Check your work

| Where | Command | What it checks |
|---|---|---|
| `backend` | `.venv\Scripts\python -m pytest` | Every endpoint matches its contract |
| `frontend` | `npm run lint` | Common mistakes |
| `frontend` | `npm run build` | TypeScript errors, and that the app builds |

## Secrets

Real keys go in `.env` files, which stay on your computer. Only `.env.example` files, without values, go to GitHub. The Sarvam key belongs in `backend` only.
