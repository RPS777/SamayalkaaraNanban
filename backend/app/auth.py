"""Checks that a login is genuine, using our Supabase project's public keys."""
import logging
import os
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path
from typing import Annotated
from uuid import UUID

import jwt
from dotenv import load_dotenv
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .errors import ApiError

log = logging.getLogger("uvicorn.error")
load_dotenv(Path(__file__).parents[1] / ".env")  # settings already in the environment win


@dataclass(frozen=True)
class User:
    id: UUID
    token: str = field(repr=False)  # for database calls as this user. Never log it


def login_address() -> str:
    url = os.getenv("SUPABASE_URL", "").rstrip("/")
    if not url:
        raise RuntimeError("SUPABASE_URL is missing. Add it to backend/.env")
    return f"{url}/auth/v1"


@lru_cache
def login_keys() -> jwt.PyJWKClient:
    # Supabase says not to keep its keys for longer than 10 minutes
    return jwt.PyJWKClient(f"{login_address()}/.well-known/jwks.json", lifespan=600, timeout=5, headers={"User-Agent": "nanban-api"})


bearer = HTTPBearer(auto_error=False, description="The Supabase login token")


def current_user(login: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]) -> User:
    refused = ApiError(401, "not_signed_in", "Please sign in again.")
    if login is None:
        raise refused
    token = login.credentials
    try:
        claims = jwt.decode(
            token, login_keys().get_signing_key_from_jwt(token), algorithms=["ES256"], audience="authenticated",
            # "iat" (when it was made) is not checked: a slightly slow clock would refuse every new login
            issuer=login_address(), leeway=10, options={"require": ["exp", "sub", "aud", "iss"], "verify_iat": False},
        )
        if claims.get("role") != "authenticated":
            raise refused
        return User(id=UUID(claims["sub"]), token=token)
    except jwt.PyJWKClientConnectionError:
        raise ApiError(503, "app_busy", "We can't check your sign-in right now. Please try again in a minute.") from None
    except (jwt.PyJWTError, ValueError) as e:
        log.warning("Login refused: %s", type(e).__name__)  # the reason only, never the token
        raise refused from None
