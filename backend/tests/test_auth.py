"""Only genuine, unexpired logins from our own Supabase project get in."""
import time

import pytest
from conftest import USER_ID, make_token
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient

from app import auth
from app.main import app

client = TestClient(app)


def ask(token: str | None):
    return client.get("/v1/items", headers={"Authorization": f"Bearer {token}"} if token is not None else {})


def test_genuine_login_gets_in():
    assert ask(make_token()).status_code == 200


def test_login_works_when_the_servers_clock_is_slow():
    now = int(time.time())
    assert ask(make_token(iat=now + 120, exp=now + 3720)).status_code == 200


REFUSED = {
    "no token": lambda: None,
    "any word": lambda: "sample",
    "expired": lambda: make_token(exp=int(time.time()) - 60),
    "signed by someone else": lambda: make_token(key=ec.generate_private_key(ec.SECP256R1())),
    "unknown key name": lambda: make_token(kid="other-key"),
    "another project": lambda: make_token(iss="https://someone-else.supabase.co/auth/v1"),
    "meant for another app": lambda: make_token(aud="something-else"),
    "signed-out role": lambda: make_token(role="anon"),
    "admin role": lambda: make_token(role="service_role"),
    "no user": lambda: make_token(remove=["sub"]),
    "user is not an ID": lambda: make_token(sub="karthik"),
    "never expires": lambda: make_token(remove=["exp"]),
    "not signed at all": lambda: make_token(key=None, algorithm="none"),
    "signed with a shared password": lambda: make_token(key="a-shared-password-that-is-long-enough", algorithm="HS256"),
}


@pytest.mark.parametrize("why", REFUSED)
def test_fake_login_is_refused(why):
    r = ask(REFUSED[why]())
    assert r.status_code == 401, why
    assert r.json()["error"]["code"] == "not_signed_in"


def test_changed_token_is_refused():
    head, body, signature = make_token().split(".")
    other_body = make_token(sub="00000000-0000-4000-8000-000000000002").split(".")[1]
    assert ask(f"{head}.{other_body}.{signature}").status_code == 401


def test_nobody_gets_in_when_supabase_cannot_be_reached(key_server):
    key_server.up = False
    auth.login_keys.cache_clear()
    r = ask(make_token())
    assert r.status_code == 503
    assert r.json()["error"]["code"] == "app_busy"
    key_server.up = True
    assert ask(make_token()).status_code == 200


def test_later_features_get_the_user_id_and_token():
    token = make_token()
    user = auth.current_user(auth.HTTPAuthorizationCredentials(scheme="Bearer", credentials=token))
    assert (str(user.id), user.token) == (USER_ID, token)


def test_every_v1_address_needs_a_login():
    for path, methods in app.openapi()["paths"].items():
        for method in methods:
            if path.startswith("/v1"):
                url = path.replace("{item_id}", USER_ID).replace("{dish_id}", USER_ID).replace("{step}", "1")
                assert client.request(method, url).status_code == 401, f"{method} {path}"
