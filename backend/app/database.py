"""Talks to the Supabase database as the signed-in user, so its row rules always apply."""
import os
from typing import Annotated

import httpx
from fastapi import Depends
from postgrest import SyncPostgrestClient

from .auth import User, current_user

# One shared connection, because opening one is slow. It holds no login: each request sends its own.
connection = httpx.Client(timeout=6, transport=httpx.HTTPTransport(retries=1))


def open_database(user: Annotated[User, Depends(current_user)]) -> SyncPostgrestClient:
    key = os.getenv("SUPABASE_PUBLISHABLE_KEY", "")
    if not key:
        raise RuntimeError("SUPABASE_PUBLISHABLE_KEY is missing. Add it to backend/.env")
    return SyncPostgrestClient(
        f"{os.environ['SUPABASE_URL'].rstrip('/')}/rest/v1", http_client=connection, retry_enabled=False,
        headers={"apikey": key, "Authorization": f"Bearer {user.token}", "Accept": "application/json", "Content-Type": "application/json"},
    )


Database = Annotated[SyncPostgrestClient, Depends(open_database)]
SignedIn = Annotated[User, Depends(current_user)]
