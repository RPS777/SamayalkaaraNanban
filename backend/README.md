# Nanban backend (sample version)

Returns made-up data for every endpoint, so the screens can be built first. To run it, see the main `README.md`.

## After changing `app/contracts.py`

From the `backend` folder, refresh the OpenAPI file:

```powershell
.venv\Scripts\python -c "import json; from app.main import app; json.dump(app.openapi(), open('openapi.json', 'w', encoding='utf-8'), indent=2, ensure_ascii=False)"
```

Then, from the `frontend` folder, refresh the React types:

```powershell
npm run types
```

**This version does not check who the user is.** Don't connect real data until `current_user` in `app/main.py` verifies the Supabase token.
