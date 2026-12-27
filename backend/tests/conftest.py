"""A stand-in for Supabase's login keys and database, so tests need no internet and no real accounts."""
import base64
import json
import os
import threading
import time
from pathlib import Path
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qsl, urlparse

import httpx
import jwt
import pretend_database
import pytest
from cryptography.hazmat.primitives.asymmetric import ec

USER_ID = "7d1c1a52-3b0e-4a55-9d0c-0c6b6f6f0a01"
KEY = ec.generate_private_key(ec.SECP256R1())


def ingredient_rows() -> list[dict]:
    """The groceries in the real database file, as the ingredients table holds them."""
    sql = (Path(__file__).parents[2] / "supabase/migrations/0005_ingredient_rows.sql").read_text(encoding="utf-8")
    nutrition = ("kcal", "protein", "carbs", "fat", "fibre")
    return [
        {**{k: v for k, v in g.items() if k not in ("ta", "hi", *nutrition)}, "names": {"ta-IN": g["ta"], "hi-IN": g["hi"]}, **{f"{n}_100g": g[n] for n in nutrition}}
        for g in json.loads(sql.split("$list$")[1])
    ]


INGREDIENT_ROWS = ingredient_rows()


class KeyServer(BaseHTTPRequestHandler):
    up = True
    database_up = True
    profiles: dict[str, dict] = {}  # user ID -> row
    items: dict[str, dict] = {}  # item ID -> row
    used_in_meals: set[str] = set()  # item IDs
    ingredients: list[dict] = INGREDIENT_ROWS
    dishes: dict[str, dict] = {}  # recipe_key -> row. One person's recipe is saved once
    daily_food: dict[str, dict] = {}  # user ID -> today's row, to pretend without a meal
    meals: dict[str, dict] = {}  # meal ID -> row
    finished: dict[str, dict] = {}  # "user ID ingredient ID" -> row
    ingredient_reads = 0

    def do_GET(self):
        if self.path.startswith("/rest/v1/"):
            return self.reply(200, self.matching_rows()) if self.database_up else self.down()
        jwk = json.loads(jwt.algorithms.ECAlgorithm.to_jwk(KEY.public_key()))
        body = json.dumps({"keys": [{**jwk, "kid": "test-key", "alg": "ES256", "use": "sig"}]}).encode()
        found = self.path == "/auth/v1/.well-known/jwks.json"
        self.send_response(200 if self.up and found else 500)
        self.end_headers()
        self.wfile.write(body)

    # Below, the database acts like Supabase: only with our key, only the signed-in user's rows, and with its checks.
    def do_POST(self):
        sent, user = self.body(), self.signed_in_user()
        if not self.database_up:
            return self.down()
        path = urlparse(self.path).path
        try:
            if path.endswith("/rpc/cook_meal"):
                return self.reply(200, pretend_database.cook_meal(user, self.items, self.meals, list(self.dishes.values()), self.finished, sent))
            if path.endswith("/rpc/undo_meal"):
                return self.reply(200, pretend_database.undo_meal(user, self.items, self.meals, sent["p_meal_id"]))
            if path.endswith("/rpc/clear_sample_kitchen"):
                return self.reply(204, pretend_database.clear_sample_kitchen(user, self.items, self.meals))
            if path.endswith("/rpc/delete_my_account"):
                return self.reply(204, pretend_database.delete_account(user, self.profiles, self.items, self.dishes, self.meals, self.finished))
        except pretend_database.Refused as e:
            return self.reply(400, {"code": "P0001", "message": str(e)})
        rows = sent if isinstance(sent, list) else [sent]
        if any(row["user_id"] != user for row in rows):
            return self.reply(403, {"code": "42501", "message": "new row violates row-level security policy"})
        if path.endswith("/finished_basics"):
            self.finished.update({f"{user} {row['ingredient_id']}": row for row in rows})
            return self.reply(201, rows)
        if path.endswith("/meals"):
            for row in rows:
                if all(m["request_id"] != row["request_id"] for m in self.meals.values()):
                    meal = pretend_database.new_meal(row)
                    self.meals[meal["id"]] = meal
            return self.reply(201, [])
        table, key = self.table()
        saved = []
        for row in rows:
            if row[key] in table and "ignore-duplicates" in self.headers["Prefer"]:
                continue
            if row[key] in table and "merge-duplicates" not in self.headers["Prefer"]:
                return self.reply(409, {"code": "23505", "message": "duplicate key"})
            table[row[key]] = {"created_at": "2026-12-27T00:00:00Z", **({"closed_on": None, "grams_per_unit": None, "is_sample": False} if key == "id" else {}), **row}
            saved.append(table[row[key]])
        self.reply(201, saved)

    def do_PATCH(self):
        changes = self.body()
        if not self.database_up:
            return self.down()
        rows = self.matching_rows()
        for row in rows:
            if "recipe_key" in row:
                row.update(changes)
                continue
            new = {**row, **changes}
            fits = 0 <= new["quantity_left"] <= new["quantity_bought"]
            if not fits or (new["status"] == "in_stock") != (new["closed_on"] is None) or (new["status"] == "used") != (new["quantity_left"] == 0):
                return self.reply(400, {"code": "23514", "message": "violates check constraint"})
            row.update(changes)
        self.reply(200, rows)

    def do_DELETE(self):
        self.body()  # left unread, Windows sometimes breaks the connection
        rows = self.matching_rows()
        if urlparse(self.path).path.endswith("/finished_basics"):
            for row in rows:
                del self.finished[f"{row['user_id']} {row['ingredient_id']}"]
            return self.reply(200, rows)
        if any(row["id"] in self.used_in_meals for row in rows):
            return self.reply(409, {"code": "23503", "message": "violates foreign key constraint"})
        for row in rows:
            del self.items[row["id"]]
        self.reply(200, rows)

    def table(self) -> tuple[dict, str]:
        return {"profiles": (self.profiles, "user_id"), "items": (self.items, "id"), "dishes": (self.dishes, "recipe_key"), "daily_food": (self.daily_food, "user_id"),
                "meals": (self.meals, "id"), "finished_basics": (self.finished, "")}[urlparse(self.path).path.removeprefix("/rest/v1/")]

    def matching_rows(self) -> list[dict]:
        if urlparse(self.path).path == "/rest/v1/ingredients":  # shared by everyone who is signed in
            assert self.signed_in_user()
            KeyServer.ingredient_reads += 1
            return self.ingredients
        if (view := urlparse(self.path).path.removeprefix("/rest/v1/")).startswith("monthly_"):
            return pretend_database.monthly(view, self.signed_in_user(), self.items, self.meals)
        table = self.table()[0]
        if table is self.daily_food and not table:
            table = dict(enumerate(pretend_database.daily_food(self.meals, self.signed_in_user())))
        rows = [row for row in table.values() if row["user_id"] == self.signed_in_user()]
        for column, rule in parse_qsl(urlparse(self.path).query):
            if column in ("select", "limit"):
                continue
            how, value = rule.split(".", 1)
            allowed = {"eq": lambda: [value], "in": lambda: value.strip("()").replace('"', "").split(",")}[how]()
            rows = [row for row in rows if (str(row[column]) if column != "is_sample" else str(row.get(column, False)).lower()) in allowed]
        return rows

    def body(self):
        return json.loads(self.rfile.read(int(self.headers["Content-Length"])))

    def down(self):
        self.reply(500, {"code": "XX000", "message": "database is down"})

    def signed_in_user(self) -> str:
        assert self.headers["apikey"] == "sb_publishable_test"
        return jwt.decode(self.headers["Authorization"].removeprefix("Bearer "), KEY.public_key(), ["ES256"], audience="authenticated", options={"verify_iat": False})["sub"]  # Supabase's own clock is right

    def reply(self, status, body):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        if status != 204:  # Supabase sends nothing for a function without an answer
            self.wfile.write(json.dumps(body).encode())

    def log_message(self, *_):
        pass


_server = HTTPServer(("127.0.0.1", 0), KeyServer)
threading.Thread(target=_server.serve_forever, daemon=True).start()
PROJECT = f"http://127.0.0.1:{_server.server_port}"
os.environ["SUPABASE_PUBLISHABLE_KEY"] = "sb_publishable_test"
os.environ["SARVAM_API_KEY"] = "pretend-key"  # so tests can never use the real one
os.environ["SUPABASE_URL"] = PROJECT  # set before the app starts, so tests never use the real project


def make_token(key=KEY, algorithm="ES256", kid="test-key", remove=(), **changes) -> str:
    """A genuine login, unless something is changed."""
    claims = {"sub": USER_ID, "iss": f"{PROJECT}/auth/v1", "aud": "authenticated", "role": "authenticated",
              "iat": int(time.time()), "exp": int(time.time()) + 3600, **changes}
    return jwt.encode({k: v for k, v in claims.items() if k not in remove}, key, algorithm, headers={"kid": kid})


from app import ingredients, sarvam  # noqa: E402  needs the settings above


class PretendSarvam:
    """Answers in order. The last answer repeats. Never touches the internet."""

    def __init__(self):
        self.speech = [(200, {"transcript": "1 kilo rice 60 rupees", "language_code": "en-IN"})]
        self.chat = [(200, spoken_answer(spoken_item("Rice", amount=1, unit="kg", price=60)))]
        self.sound = [(200, {"audios": [base64.b64encode(b"mp3 sound").decode()]})]
        self.prism = None  # a function from a dish name to (sweet, spicy). None: Prism is down
        self.translate = None  # a function from English text to the answer
        self.requests: list[httpx.Request] = []

    def __call__(self, request: httpx.Request) -> httpx.Response:
        if request.url.path != "/v2/systemone":  # Prism is only for taste, so it isn't counted with the rest
            self.requests.append(request)
        if request.url.path == "/translate" and self.translate:
            return httpx.Response(200, json={"translated_text": self.translate(json.loads(request.content)["input"])})
        if request.url.path == "/v2/systemone":
            if not self.prism:
                return httpx.Response(503, json={})
            sweet, spicy = self.prism(json.loads(request.content)["state"]["dish"])
            return httpx.Response(200, json={"answers": {"sweet": {"type": "noul", "noul": sweet}, "spicy": {"type": "noul", "noul": spicy}}})
        answers = {"/speech-to-text": self.speech, "/text-to-speech": self.sound}.get(request.url.path, self.chat)
        status, body = answers.pop(0) if len(answers) > 1 else answers[0]
        if isinstance(status, Exception):
            raise status
        return httpx.Response(status, json=body)


def spoken_item(name="Rice", **said) -> dict:
    return {"name_as_said": name, "english_name": name, "local_name": name, **said}


def spoken_answer(*items, expiries=()) -> dict:
    return {"choices": [{"message": {"content": json.dumps({"items": items, "expiries": expiries})}}]}


def chat_answer(answer: dict) -> dict:
    return {"choices": [{"message": {"content": json.dumps(answer)}}]}


@pytest.fixture(autouse=True)
def pretend_sarvam(monkeypatch):
    pretend = PretendSarvam()
    monkeypatch.setattr(sarvam, "connection", httpx.Client(base_url="https://sarvam.test", transport=httpx.MockTransport(pretend)))
    return pretend


@pytest.fixture
def key_server():
    yield KeyServer
    KeyServer.up = KeyServer.database_up = True


@pytest.fixture(autouse=True)
def empty_database():
    KeyServer.profiles.clear()
    KeyServer.items.clear()
    KeyServer.dishes.clear()
    KeyServer.daily_food.clear()
    KeyServer.meals.clear()
    KeyServer.finished.clear()
    KeyServer.used_in_meals.clear()
    KeyServer.ingredients = INGREDIENT_ROWS
    ingredients.forget()
