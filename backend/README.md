# Nanban backend

The API for the app. To run it, see the main `README.md`.

## After changing `app/contracts.py`

From the `backend` folder, refresh the OpenAPI file:

```powershell
.venv\Scripts\python -c "import json; from app.main import app; json.dump(app.openapi(), open('openapi.json', 'w', encoding='utf-8'), indent=2, ensure_ascii=False)"
```

Then, from the `frontend` folder, refresh the React types:

```powershell
npm run types
```

## Who is signed in

Every `/v1` address needs a genuine Supabase login. `app/auth.py` checks it with the project's public keys, so `SUPABASE_URL` must be in `backend/.env`. To use the signed-in person in an endpoint, add `user: Annotated[User, Depends(current_user)]`. It gives `user.id`, and `user.token` for database calls. Never log the token.

## Saving data

Add `database: Database` from `app/database.py` to an endpoint. It works as the signed-in person, so Supabase's row rules apply. It needs `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in `backend/.env`. `app/kitchen.py` shows how to use it. Profile, kitchen, voice and dishes are real. The other endpoints still return sample data.

Common groceries and how long they keep are in `app/groceries.py`. Lines marked `# ours` are our own estimates, not from a published guide.

The tests make their own logins, so they never touch the real project.
