"""Sweet and spicy: the label, the count, the limit, and what happens at it."""
from uuid import uuid4

import pytest
from conftest import chat_answer
from test_dishes import Answers, buy, cook, dish, me, person, suggest  # noqa: F401
from test_meals import cook as cook_meal, day, recipe, refused

from app import taste

TASTES = {"Kesari": (0.96, 0.03), "Chilli rice": (0.1, 0.8), "Curd rice": (0.2, 0.49), "Edge": (0.5, 0.1), "Both": (0.7, 0.8)}


def eat(kind, name="Snack"):
    r = me.post("/v1/meals/outside", json={"request_id": str(uuid4()), "name": name, "taste": kind})
    assert r.status_code == 201, r.text
    return r.json()


def opened(dish_id):
    return me.get(f"/v1/dishes/{dish_id}").json()["taste_check"]


@pytest.fixture
def kesari(key_server):
    person(key_server)
    return {"id": recipe(key_server, {"Rice": 75}, taste="sweet"), "rice": buy("Rice", 1000)}


# ---------- The label ----------
@pytest.mark.parametrize("name,expected", [("Kesari", "sweet"), ("Chilli rice", "spicy"), ("Curd rice", "neither"), ("Edge", "sweet"), ("Both", "spicy")])
def test_the_surer_answer_wins(pretend_sarvam, name, expected):
    pretend_sarvam.prism = TASTES.get
    assert taste.label(name, "neither") == expected


@pytest.mark.parametrize("answer", [(2, 0), ("x", 0), (None, None)])
def test_a_strange_answer_uses_the_backup(pretend_sarvam, answer):
    pretend_sarvam.prism = lambda name: answer
    assert taste.label("Kesari", "sweet") == "sweet"


def test_dishes_get_prisms_label(key_server, cook, pretend_sarvam):  # noqa: F811
    person(key_server)
    buy("Rice"), buy("Tomatoes")
    pretend_sarvam.prism = lambda name: (0.1, 0.9)
    cook(Answers(dish(taste="neither")))
    assert suggest()["dishes"][0]["taste"] == "spicy"


def test_prism_down_never_holds_up_a_dish(key_server, cook):  # noqa: F811
    person(key_server)
    buy("Rice"), buy("Tomatoes")
    cook(Answers(dish(taste="spicy")))
    assert suggest()["dishes"][0]["taste"] == "spicy"


def test_outside_food_gets_a_label_even_without_calories(pretend_sarvam):
    pretend_sarvam.prism = lambda name: (0.9, 0)
    pretend_sarvam.chat = [(200, chat_answer({"is_food": True}))]
    assert me.post("/v1/meals/outside/guess", json={"name": "Jalebi"}).json() == {"kcal": None, "taste": "sweet"}


def test_a_corrected_label_stays(key_server, cook, pretend_sarvam):  # noqa: F811
    person(key_server)
    buy("Rice"), buy("Tomatoes")
    pretend_sarvam.prism = lambda name: (0.1, 0.9)
    cook(Answers(dish()))
    found = suggest()["dishes"][0]
    assert me.patch(f"/v1/dishes/{found['id']}", json={"taste": "neither"}).json()["taste"] == "neither"
    assert suggest()["dishes"][0]["taste"] == "neither"  # the same recipe, suggested again
    assert me.patch(f"/v1/dishes/{found['id']}", json={"taste": "sour"}).status_code == 422
    refused(me.patch(f"/v1/dishes/{uuid4()}", json={"taste": "sweet"}), 404, "not_found")


# ---------- The count and the limit ----------
def test_it_acts_on_the_third_not_after_it(kesari):
    assert opened(kesari["id"]) == {"result": "ok", "number": 1}
    eat("sweet"), eat("spicy"), eat("spicy"), eat("neither")
    assert opened(kesari["id"]) == {"result": "ok", "number": 2}  # sweet and spicy are counted apart
    eat("sweet")
    assert opened(kesari["id"]) == {"result": "nudge", "number": 3}
    today = eat("sweet")["today"]
    assert today["taste_checks"] == {"sweet": {"result": "nudge", "number": 4}, "spicy": {"result": "nudge", "number": 3}}


def test_a_nudge_never_stops_anyone(kesari, key_server):
    person(key_server, taste_limit=1)
    r = cook_meal(kesari["id"], [(kesari["rice"], 75)])
    assert r.status_code == 201 and r.json()["today"]["sweet_count"] == 1


def test_block_stops_the_dish_but_counts_outside_food(kesari, key_server):
    person(key_server, taste_limit=2, taste_mode="block")
    eat("sweet")
    assert opened(kesari["id"])["result"] == "block"
    refused(cook_meal(kesari["id"], [(kesari["rice"], 75)]), 409, "taste_blocked")
    assert key_server.items[kesari["rice"]]["quantity_left"] == 1000
    assert eat("sweet")["today"]["sweet_count"] == 2


def test_a_second_tap_after_the_limit_is_still_the_same_meal(kesari, key_server):
    person(key_server, taste_limit=2, taste_mode="block")
    tap = str(uuid4())
    first = cook_meal(kesari["id"], [(kesari["rice"], 75)], request_id=tap)
    assert first.status_code == 201 and cook_meal(kesari["id"], [(kesari["rice"], 75)], request_id=tap).json() == first.json()


def test_changes_in_the_profile_work_at_once(kesari, key_server):
    person(key_server, taste_limit=1, taste_mode="block")
    assert opened(kesari["id"])["result"] == "block"
    person(key_server, taste_limit=1, taste_mode="block", counted_tastes=["spicy"])
    assert opened(kesari["id"]) == {"result": "ok", "number": None}


def test_undo_and_midnight_lower_the_count(kesari, key_server):
    person(key_server, taste_limit=2)
    meal = eat("sweet")["meal"]["id"]
    assert opened(kesari["id"])["result"] == "nudge"
    me.delete(f"/v1/meals/{meal}")
    assert opened(kesari["id"])["result"] == "ok"
    key_server.meals[eat("sweet")["meal"]["id"]]["eaten_on"] = day(-1)
    assert opened(kesari["id"])["result"] == "ok"


# ---------- Suggestions ----------
def two_dishes(cook, pretend_sarvam):  # noqa: F811
    pretend_sarvam.prism = lambda name: (0.9, 0) if "sweet" in name.lower() else (0, 0)
    cook(Answers(dish("Sweet rice", {"Rice": 75, "Sugar": 20}, ["Boil the rice for 15 minutes.", "Add the sugar."]), dish()))


def test_blocked_dishes_come_last(key_server, cook, pretend_sarvam):  # noqa: F811
    person(key_server, taste_limit=1, taste_mode="block")
    buy("Rice"), buy("Tomatoes")
    two_dishes(cook, pretend_sarvam)
    assert [(d["name"], d["taste_check"]["result"]) for d in suggest()["dishes"]] == [("Tomato rice", "ok"), ("Sweet rice", "block")]


def test_something_else_without_that_taste(key_server, cook, pretend_sarvam):  # noqa: F811
    person(key_server)
    buy("Rice"), buy("Tomatoes")
    two_dishes(cook, pretend_sarvam)
    assert [d["name"] for d in suggest(skip_taste="sweet")["dishes"]] == ["Tomato rice"]


# ---------- Settings ----------
@pytest.mark.parametrize("wrong", [{"counted_tastes": []}, {"counted_tastes": ["salty"]}, {"taste_limit": 0}, {"taste_limit": 11}, {"taste_mode": "shout"}])
def test_settings_that_cant_be(wrong):
    from test_contracts import PROFILE
    refused(me.put("/v1/profile", json={**PROFILE, **wrong}), 422, "bad_request")


def test_settings_start_gentle():
    from test_contracts import PROFILE
    saved = me.put("/v1/profile", json=PROFILE).json()
    assert (saved["counted_tastes"], saved["taste_mode"], saved["taste_limit"]) == (["sweet", "spicy"], "nudge", 3)


def test_nobody_can_change_another_persons_dish(kesari, key_server):
    key_server.dishes[kesari["id"]]["user_id"] = str(uuid4())
    refused(me.patch(f"/v1/dishes/{kesari['id']}", json={"taste": "spicy"}), 404, "not_found")
    assert key_server.dishes[kesari["id"]]["taste"] == "sweet"
