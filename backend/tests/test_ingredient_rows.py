"""Checks the groceries in the database file itself, so a wrong number or a clashing name never reaches a kitchen."""
import pytest
from conftest import INGREDIENT_ROWS as ROWS

ALLERGENS = {"peanuts", "tree nuts", "milk", "egg", "gluten", "soy", "fish", "shellfish", "sesame", "mustard"}  # the profile's own words
BASICS = {"Salt", "Sugar", "Cooking oil", "Mustard seeds", "Cumin seeds", "Turmeric powder", "Chilli powder", "Coriander powder", "Pepper"}
BY_NAME = {row["name"]: row for row in ROWS}
WITH_NUTRITION = [row for row in ROWS if row["kcal_100g"] is not None]


def test_the_whole_list_is_there():
    assert [row["id"] for row in ROWS] == list(range(1, 84))
    assert {row["name"] for row in ROWS if row["is_staple"]} == BASICS


def test_no_name_points_to_two_groceries():
    seen = {}
    for row in ROWS:
        for name in [row["name"], *row["aliases"], *row["names"].values()]:
            assert name and name == name.strip()
            assert seen.setdefault(name.lower(), row["name"]) == row["name"], name


@pytest.mark.parametrize("row", ROWS, ids=lambda row: row["name"])
def test_every_row_is_complete(row):
    assert row["source"] and row["names"].keys() == {"ta-IN", "hi-IN"}
    assert row["allergens"] is None or set(row["allergens"]) <= ALLERGENS
    # Without a weight, something counted or poured can't be used in a dish
    assert row["unit"] == "g" or row["grams_per_piece" if row["unit"] == "piece" else "grams_per_ml"]
    assert row["category"] != "meat_fish" or (row["diet"] == "non_veg" and row["shelf_life_days"] <= 2)


@pytest.mark.parametrize("row", WITH_NUTRITION, ids=lambda row: row["name"])
def test_nutrition_is_possible(row):
    kcal, protein, carbs, fat, fibre = (row[f"{name}_100g"] for name in ("kcal", "protein", "carbs", "fat", "fibre"))
    assert protein + carbs + fat <= 100.5 and fibre <= carbs
    # Fibre gives about 2 kcal a gram, not 4. In dry spices that matters
    expected = 4 * protein + 4 * (carbs - fibre) + 2 * fibre + 9 * fat
    assert abs(kcal - expected) <= max(15, 0.2 * kcal)


def test_allergens_that_must_never_be_missed():
    for name, allergen in {"Groundnut oil": "peanuts", "Gingelly oil": "sesame", "Prawns": "shellfish", "Fish": "fish", "Eggs": "egg", "Ghee": "milk",
                           "Curd": "milk", "Paneer": "milk", "Rava": "gluten", "Vermicelli": "gluten", "Mustard seeds": "mustard", "Peanuts": "peanuts"}.items():
        assert allergen in BY_NAME[name]["allergens"]
    for name in ("Bread", "Biscuits", "Noodles", "Sambar powder", "Dosa batter"):  # differs from packet to packet
        assert BY_NAME[name]["allergens"] is None
    assert not {"groundnut oil", "gingelly oil"} & set(BY_NAME["Cooking oil"]["aliases"])
