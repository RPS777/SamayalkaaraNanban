"""Cooking, undo, food from outside and today's totals."""
from datetime import timedelta
from uuid import uuid4

import httpx
import pytest
from conftest import INGREDIENT_ROWS, USER_ID, chat_answer, make_token
from fastapi.testclient import TestClient
from test_dishes import PROFILE

from app.contracts import ProfileInput
from app.dates import india_today
from app.main import app

me = TestClient(app, headers={"Authorization": f"Bearer {make_token()}"})
ROWS = {row["name"]: row for row in INGREDIENT_ROWS}
FIELDS = ("kcal", "protein_g", "carbs_g", "fat_g", "fibre_g")


def day(n: int) -> str:
    return str(india_today() + timedelta(days=n))


def person(key_server, **changes):
    key_server.profiles[USER_ID] = {**ProfileInput(**{**PROFILE, **changes}).model_dump(), "user_id": USER_ID}


def buy(name, quantity=1000, unit="g", expires_on=None, **more) -> str:
    item = {"id": str(uuid4()), "name": name, "unit": unit, "quantity": quantity, "added_by": "typed", "expires_on": expires_on or day(5), **more}
    assert me.post("/v1/items", json={"items": [item]}).status_code == 201
    return item["id"]


def numbers(name):
    return {field: ROWS[name][f"{field.removesuffix('_g')}_100g"] for field in FIELDS}


def recipe(key_server, grams: dict[str, float], estimated: dict | None = None, **changes) -> str:
    """A saved dish, with the sums the app would have made."""
    per = {name: (estimated or {}).get(name) or numbers(name) for name in grams}
    dish_id = str(uuid4())
    key_server.dishes[dish_id] = {
        "id": dish_id, "user_id": USER_ID, "recipe_key": dish_id, "name": "Egg rice", "language": "en-IN", "servings": 1, "minutes": 20, "taste": "spicy", "translations": {},
        "steps": ["Cook it all for 20 minutes.", "Eat."], "nutrition_tag": "ai_estimate" if estimated else "calculated",
        "ingredients": [{"ingredient_id": ROWS[n]["id"], "name": n, "grams": g, "from": "stock", "category": ROWS[n]["category"], "allergens": ROWS[n]["allergens"],
                         "per_100g": per[n], "tag": "ai_estimate" if n in (estimated or {}) else "calculated"} for n, g in grams.items()],
        **{field: round(sum(per[n][field] * g / 100 for n, g in grams.items()), 1) for field in FIELDS}, **changes}
    return dish_id


@pytest.fixture
def egg_rice(key_server):
    person(key_server)
    return {"rice": buy("Rice", 200), "eggs": buy("Eggs", 2, "piece"), "dish": recipe(key_server, {"Rice": 75, "Eggs": 100, "Cooking oil": 5})}


def cook(dish, used=(), bought=(), request_id=None, **more):
    return me.post("/v1/meals/cook", json={"request_id": request_id or str(uuid4()), "dish_id": dish,
                                          "used": [{"item_id": i, "quantity": q} for i, q in used], "bought": list(bought), **more})


def stock(key_server, item_id):
    item = key_server.items[item_id]
    return item["quantity_left"], item["status"]


def refused(r, status, code):
    assert (r.status_code, r.json()["error"]["code"]) == (status, code), r.text


KCAL = 0.75 * 365 + 143 + 0.05 * 884


# ---------- Cooking ----------
def test_cooking_changes_stock_and_today(egg_rice, key_server):
    r = cook(egg_rice["dish"], [(egg_rice["rice"], 75), (egg_rice["eggs"], 2)]).json()
    assert r["meal"]["kcal"] == pytest.approx(KCAL, abs=0.1) and not r["meal"]["kcal_is_estimate"]
    assert (stock(key_server, egg_rice["rice"]), stock(key_server, egg_rice["eggs"])) == ((125, "in_stock"), (0, "used"))
    today = me.get("/v1/today").json()
    assert today == r["today"] and today["kcal_left"] == pytest.approx(2000 - KCAL, abs=0.1) and today["spicy_count"] == 1


def test_a_double_tap_saves_one_meal(egg_rice, key_server):
    tap = {"dish": egg_rice["dish"], "used": [(egg_rice["rice"], 150), (egg_rice["eggs"], 2)], "request_id": str(uuid4())}
    first = cook(**tap)
    assert cook(**tap).json() == first.json() and len(key_server.meals) == 1 and stock(key_server, egg_rice["rice"]) == (50, "in_stock")


def test_half_eaten_is_half_the_calories_but_all_the_food(egg_rice, key_server):
    r = cook(egg_rice["dish"], [(egg_rice["rice"], 75), (egg_rice["eggs"], 2)], servings=0.5).json()
    assert r["meal"]["kcal"] == pytest.approx(KCAL / 2, abs=0.1) and stock(key_server, egg_rice["eggs"]) == (0, "used")


def test_changed_amounts_change_the_calories(egg_rice):
    r = cook(egg_rice["dish"], [(egg_rice["rice"], 150), (egg_rice["eggs"], 1)]).json()
    assert r["meal"]["kcal"] == pytest.approx(1.5 * 365 + 71.5 + 44.2, abs=0.1)
    assert cook(egg_rice["dish"], [(egg_rice["eggs"], 1)]).json()["meal"]["kcal"] == pytest.approx(71.5 + 44.2, abs=0.1)  # no rice at all


def test_a_changed_amount_keeps_the_saved_estimate(key_server, pretend_sarvam):
    person(key_server)
    poha = buy("Poha", 500)
    dish = recipe(key_server, {"Poha": 60}, {"Poha": {"kcal": 350, "protein_g": 7, "carbs_g": 77, "fat_g": 1, "fibre_g": 2}})
    meal = cook(dish, [(poha, 120)]).json()["meal"]
    assert (meal["kcal"], meal["kcal_is_estimate"]) == (420, True) and not pretend_sarvam.requests


def test_unknown_calories_are_never_zero(key_server):
    person(key_server)
    rice = buy("Rice")
    dish = recipe(key_server, {"Rice": 75}, nutrition_tag="not_available", **dict.fromkeys(FIELDS))
    r = cook(dish, [(rice, 75)]).json()
    assert r["meal"]["kcal"] is None and r["today"]["meals_without_kcal"] == 1 and r["today"]["kcal_left"] == 2000


@pytest.mark.parametrize("quantity,status,code", [(201, 409, "not_enough_stock"), (0, 422, "bad_request")])
def test_impossible_amounts_change_nothing(egg_rice, key_server, quantity, status, code):
    refused(cook(egg_rice["dish"], [(egg_rice["eggs"], 1), (egg_rice["rice"], quantity)]), status, code)
    assert stock(key_server, egg_rice["eggs"]) == (2, "in_stock") and not key_server.meals


def test_everything_is_checked_again_when_saving(egg_rice, key_server):
    used = [(egg_rice["rice"], 75), (egg_rice["eggs"], 2)]
    key_server.items[egg_rice["rice"]]["expires_on"] = day(-1)  # expired overnight
    refused(cook(egg_rice["dish"], used), 409, "item_expired")
    key_server.items[egg_rice["rice"]]["expires_on"] = day(1)
    person(key_server, allergies=["egg"])
    refused(cook(egg_rice["dish"], used), 404, "not_found")
    person(key_server)
    me.post(f"/v1/items/{egg_rice['eggs']}/finish")
    refused(cook(egg_rice["dish"], used), 409, "item_not_in_stock")
    refused(cook(egg_rice["dish"], [(buy("Tomatoes"), 50)]), 422, "bad_request")  # not in this dish
    refused(cook(egg_rice["dish"]), 422, "bad_request")
    assert not key_server.meals


def test_the_databases_own_no_is_understood(egg_rice, monkeypatch):
    import pretend_database

    def someone_was_faster(*_):
        raise pretend_database.Refused("not_enough_stock")

    monkeypatch.setattr(pretend_database, "cook_meal", someone_was_faster)
    refused(cook(egg_rice["dish"], [(egg_rice["rice"], 75)]), 409, "not_enough_stock")


# ---------- Bought for the dish ----------
def new(name, **more):
    return {"id": str(uuid4()), "ingredient_id": ROWS[name]["id"], **more}


def test_bought_food_joins_the_kitchen_in_the_same_save(key_server):
    person(key_server)
    rice, dish = buy("Rice"), recipe(key_server, {"Rice": 75, "Eggs": 100})
    eggs = new("Eggs", unit="piece", quantity=6, price=42, expires_on=day(10), expiry_is_approx=True)
    r = cook(dish, [(rice, 75)], [eggs]).json()
    item = key_server.items[eggs["id"]]
    assert (item["quantity_bought"], item["quantity_left"], item["price"], item["allergens"]) == (6, 4, 42, ["egg"])
    assert r["meal"]["kcal"] == pytest.approx(0.75 * 365 + 143, abs=0.1)


def test_bought_less_than_was_used(key_server):
    person(key_server)
    dish = recipe(key_server, {"Rice": 75, "Eggs": 100})
    refused(cook(dish, [(buy("Rice"), 75)], [new("Eggs", unit="piece", quantity=1)]), 409, "not_enough_stock")


def test_bought_nearly_what_the_recipe_says(key_server):
    person(key_server)
    tomato = new("Tomatoes", unit="piece", quantity=1)
    r = cook(recipe(key_server, {"Rice": 100, "Tomatoes": 105}), [(buy("Rice"), 100)], [tomato]).json()
    assert key_server.items[tomato["id"]]["status"] == "used" and r["meal"]["kcal"] == pytest.approx(365 + 0.91 * 18, abs=0.1)


def test_what_wasnt_bought_isnt_counted(key_server):
    person(key_server)
    assert cook(recipe(key_server, {"Rice": 100, "Eggs": 100}), [(buy("Rice"), 100)]).json()["meal"]["kcal"] == 365


def test_a_basic_bought_for_the_dish(egg_rice, key_server):
    oil = ROWS["Cooking oil"]["id"]
    me.post(f"/v1/basics/{oil}/finish")
    line = new("Cooking oil", price=150)
    r = cook(egg_rice["dish"], [(egg_rice["rice"], 75), (egg_rice["eggs"], 2)], [line]).json()
    assert r["meal"]["kcal"] == pytest.approx(KCAL, abs=0.1)
    basic = next(b for b in me.get("/v1/items").json()["basics"] if b["ingredient_id"] == oil)
    assert basic["at_home"] and basic["item"]["price"] == 150


@pytest.mark.parametrize("line", [new("Milk", unit="ml", quantity=500), new("Eggs", unit="ml", quantity=5), {**new("Eggs"), "ingredient_id": 9999}])
def test_wrong_things_bought(egg_rice, line):
    refused(cook(egg_rice["dish"], [(egg_rice["rice"], 75)], [line]), 422, "bad_request")


# ---------- Undo ----------
def test_undo_puts_everything_back(egg_rice, key_server):
    meal = cook(egg_rice["dish"], [(egg_rice["rice"], 75), (egg_rice["eggs"], 2)]).json()["meal"]["id"]
    for _ in range(2):  # tapping twice is safe
        today = me.delete(f"/v1/meals/{meal}").json()
        assert (today["meals"], today["kcal_left"]) == ([], 2000)
    assert (stock(key_server, egg_rice["rice"]), stock(key_server, egg_rice["eggs"])) == ((200, "in_stock"), (2, "in_stock"))


def test_undo_is_refused_when_it_would_be_wrong(egg_rice, key_server):
    meal = cook(egg_rice["dish"], [(egg_rice["rice"], 75), (egg_rice["eggs"], 1)]).json()["meal"]["id"]
    me.post(f"/v1/items/{egg_rice['rice']}/throw")
    refused(me.delete(f"/v1/meals/{meal}"), 409, "item_thrown")
    key_server.meals[meal]["eaten_on"] = day(-1)
    refused(me.delete(f"/v1/meals/{meal}"), 409, "meal_too_old")


def test_nobody_can_undo_or_see_another_persons_meal(egg_rice, key_server):
    meal = cook(egg_rice["dish"], [(egg_rice["rice"], 75)]).json()["meal"]["id"]
    other = str(uuid4())
    key_server.profiles[other] = {**key_server.profiles[USER_ID], "user_id": other}
    priya = TestClient(app, headers={"Authorization": f"Bearer {make_token(sub=other)}"})
    assert priya.delete(f"/v1/meals/{meal}").json()["meals"] == [] and meal in key_server.meals


# ---------- Food from outside ----------
def says(pretend_sarvam, *answers):
    pretend_sarvam.chat = [(200, chat_answer(a)) for a in answers]


def guess(name="2 samosas"):
    return me.post("/v1/meals/outside/guess", json={"name": name}).json()


def test_a_guess_is_only_a_guess(key_server, pretend_sarvam):
    says(pretend_sarvam, {"is_food": True, "kcal": 262.4, "taste": "spicy"})
    assert guess() == {"kcal": 262, "taste": "spicy"} and not key_server.meals


@pytest.mark.parametrize("answers,kcal,asked", [
    ([{"is_food": True, "kcal": 0}, {"is_food": True, "kcal": 90}], 90, 2), ([{"is_food": True, "kcal": 9000}], None, 2), ([{"is_food": False, "kcal": 90}], None, 1),
])
def test_unbelievable_guesses(pretend_sarvam, answers, kcal, asked):
    says(pretend_sarvam, *answers)
    assert guess()["kcal"] == kcal and len(pretend_sarvam.requests) == asked


def test_outside_food_is_saved_once_after_checking(key_server):
    person(key_server)
    tea = {"request_id": str(uuid4()), "name": " Tea ", "kcal": 90, "kcal_is_estimate": True, "taste": "sweet", "price": 15}
    first, again = (me.post("/v1/meals/outside", json=tea).json() for _ in range(2))
    assert first == again and (first["meal"]["name"], first["meal"]["price"], first["meal"]["kcal_is_estimate"], first["today"]["sweet_count"]) == ("Tea", 15, True, 1)
    unknown = me.post("/v1/meals/outside", json={"request_id": str(uuid4()), "name": "Vada", "kcal_is_estimate": True}).json()
    assert unknown["today"]["meals_without_kcal"] == 1 and not unknown["meal"]["kcal_is_estimate"]
    assert me.delete(f"/v1/meals/{first['meal']['id']}").json()["kcal_eaten"] == 0


@pytest.mark.parametrize("wrong", [{"name": "  "}, {"kcal": -1}, {"kcal": 99999}, {"price": -5}, {"name": "x" * 121}])
def test_wrong_outside_food(wrong):
    refused(me.post("/v1/meals/outside", json={"request_id": str(uuid4()), "name": "Tea", **wrong}), 422, "bad_request")


def test_a_new_day_starts_at_midnight(key_server):
    person(key_server)
    me.post("/v1/meals/outside", json={"request_id": str(uuid4()), "name": "Tea", "kcal": 90})
    next(iter(key_server.meals.values()))["eaten_on"] = day(-1)
    assert me.get("/v1/today").json()["kcal_eaten"] == 0


def test_no_profile_no_target():
    refused(me.get("/v1/today"), 404, "profile_missing")


def test_sarvam_is_busy(pretend_sarvam):
    pretend_sarvam.chat = [(httpx.ConnectTimeout("slow"), {})]
    refused(me.post("/v1/meals/outside/guess", json={"name": "Tea"}), 503, "app_busy")
