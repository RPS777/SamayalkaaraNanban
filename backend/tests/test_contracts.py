"""Checks every endpoint against its contract. Run: python -m pytest"""
import pytest
from conftest import USER_ID, make_token
from fastapi.testclient import TestClient

from app import contracts as c
from app.main import app

client = TestClient(app, headers={"Authorization": f"Bearer {make_token()}"})
U = "00000000-0000-4000-8000-0000000000"
DISH = "00000000-0000-4000-8000-000000000101"
AUDIO = {"audio": ("a.webm", b"x", "audio/webm")}
NEW = {"id": U + "99", "name": "Rice", "unit": "g", "quantity": 1000, "added_by": "voice"}
PROFILE = {"name": "K", "birth_year": 2002, "sex": "male", "height_cm": 172, "weight_kg": 68, "activity": "light", "diet": "egg"}

SAVED_DISH = {
    "id": DISH, "user_id": USER_ID, "recipe_key": "k", "name": "Tomato rice", "language": "en-IN", "servings": 1, "minutes": 20, "taste": "neither", "translations": {},
    "ingredients": [{"ingredient_id": 48, "name": "Rice", "grams": 75, "from": "stock", "category": "grains_dal", "allergens": []}], "steps": ["Boil the rice.", "Eat."],
    "kcal": 274, "protein_g": 5, "carbs_g": 60, "fat_g": 1, "fibre_g": 1, "nutrition_tag": "calculated",
}


@pytest.fixture(autouse=True)
def someone_with_a_dish(request, key_server):
    """The dish addresses need a person and a saved dish. test_dishes.py covers the rest."""
    if any(part in request.node.name for part in ("/dishes", "/meals", "/today")):
        key_server.dishes["k"] = {**SAVED_DISH}
        key_server.profiles[USER_ID] = {**c.ProfileInput(**PROFILE).model_dump(), "user_id": USER_ID, "maintenance_kcal": 2000}


CASES = [
    ("GET", "/profile", {}, 404, c.ErrorResponse),  # a new person. test_profile.py covers the rest
    ("PUT", "/profile", {"json": PROFILE}, 200, c.Profile),
    ("DELETE", "/account", {}, 204, None),
    ("GET", "/sample-kitchen", {}, 200, c.SampleKitchen),
    ("POST", "/sample-kitchen", {}, 404, c.ErrorResponse),  # no profile yet. test_sample_kitchen.py covers the rest
    ("DELETE", "/sample-kitchen", {}, 204, None),
    ("POST", "/groceries/voice", {"files": AUDIO}, 200, c.DraftList),
    ("POST", "/groceries/photo", {"files": {"front": ("f.jpg", b"x", "image/jpeg")}}, 200, c.DraftList),
    ("GET", "/items", {}, 200, c.Kitchen),
    ("POST", "/items", {"json": {"items": [NEW]}}, 201, c.ItemList),
    # Nothing is in the kitchen here. test_kitchen.py covers the rest
    ("PATCH", f"/items/{U}02", {"json": {"expires_on": "2026-12-30"}}, 404, c.ErrorResponse),
    ("POST", f"/items/{U}01/finish", {}, 404, c.ErrorResponse),
    ("POST", f"/items/{U}01/throw", {}, 404, c.ErrorResponse),
    ("DELETE", f"/items/{U}01", {}, 404, c.ErrorResponse),
    ("GET", "/ingredients", {}, 200, c.KnownGroceries),
    ("POST", "/dishes/suggest", {"json": {"wish": "something quick"}}, 200, c.Suggestions),
    ("GET", f"/dishes/{DISH}", {}, 200, c.Dish),
    ("PATCH", f"/dishes/{DISH}", {"json": {"taste": "spicy"}}, 200, c.Dish),
    ("GET", f"/dishes/{DISH}/steps/1/audio", {}, 200, None),
    ("POST", f"/dishes/{DISH}/ask", {"data": {"step": 1, "text": "Next"}}, 200, c.Answer),
    ("POST", f"/dishes/{DISH}/ask", {"data": {"step": 1}, "files": AUDIO}, 502, c.ErrorResponse),
    ("POST", "/voice/text", {"files": AUDIO}, 200, c.Transcript),
    ("POST", "/basics/69/finish", {}, 200, c.Basic),
    ("POST", "/basics/69/have", {}, 200, c.Basic),
    # Rice isn't in the kitchen here. test_meals.py covers the rest
    ("POST", "/meals/cook", {"json": {"request_id": U + "77", "dish_id": DISH, "used": [{"item_id": U + "02", "quantity": 75}]}}, 409, c.ErrorResponse),
    ("POST", "/meals/outside/guess", {"json": {"name": "Samosa"}}, 502, c.ErrorResponse),
    ("POST", "/meals/outside", {"json": {"request_id": U + "78", "name": "Samosa"}}, 201, c.MealSaved),
    ("DELETE", f"/meals/{U}01", {}, 200, c.Today),
    ("GET", "/today", {}, 200, c.Today),
    ("GET", "/budget?month=2026-12", {}, 200, c.Budget),
]


@pytest.mark.parametrize("method,path,args,status,model", CASES)
def test_endpoint(method, path, args, status, model):
    r = client.request(method, "/v1" + path, **args)
    assert r.status_code == status, r.text
    if model:
        model.model_validate(r.json())


def test_every_endpoint_is_covered():
    real = {(m.upper(), p) for p, ops in app.openapi()["paths"].items() if p.startswith("/v1") for m in ops}
    assert len(real) == len({(m, p.split("?")[0].replace(DISH, "D").replace(U + "01", "I").replace(U + "02", "I").replace("/69/", "/B/")) for m, p, *_ in CASES})


BAD = [
    ("GET", "/items", {"headers": {"Authorization": ""}}, 401, "not_signed_in"),
    ("POST", "/items", {"json": {"items": [{**NEW, "quantity": 0}]}}, 422, "bad_request"),
    ("POST", "/items", {"json": {"items": [{**NEW, "unit": "kg"}]}}, 422, "bad_request"),
    ("PUT", "/profile", {"json": {**PROFILE, "birth_year": 2015}}, 422, "bad_request"),
    ("GET", f"/dishes/{U}55", {}, 404, "not_found"),
    ("GET", f"/dishes/{DISH}/steps/9/audio", {}, 404, "not_found"),
    ("POST", f"/dishes/{DISH}/ask", {"data": {"step": 1}}, 422, "bad_request"),
    ("POST", "/groceries/voice", {"files": {"audio": ("a.webm", b"x" * 2_000_001, "audio/webm")}}, 413, "file_too_large"),
    ("GET", "/budget?month=2026-13", {}, 422, "bad_request"),
    ("GET", "/nothing-here", {}, 404, "not_found"),
]


@pytest.mark.parametrize("method,path,args,status,code", BAD)
def test_errors_share_one_shape(method, path, args, status, code):
    r = client.request(method, "/v1" + path, **args)
    assert r.status_code == status, r.text
    assert c.ErrorResponse.model_validate(r.json()).error.code == code


def test_openapi_shows_our_error_shape():
    for path, ops in app.openapi()["paths"].items():
        for op in ops.values():
            if path.startswith("/v1"):
                assert op["responses"]["422"]["content"]["application/json"]["schema"]["$ref"].endswith("ErrorResponse"), path
                assert op["security"]
