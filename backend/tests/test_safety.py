"""What must never reach a plate. Fixed rules only: Sarvam has no say in any of this."""
import pytest
from conftest import INGREDIENT_ROWS

from app.safety import Food, Rules, food_from_row, named_foods, usable_date

ROWS = {row["name"]: food_from_row(row) for row in INGREDIENT_ROWS}


def rules(diet="non_veg", allergies=(), avoid=()) -> Rules:
    return Rules(INGREDIENT_ROWS, diet, list(allergies), list(avoid))


def unlisted(name, category="other", allergens=None) -> Food:
    return Food((name,), category, None, None if allergens is None else frozenset(allergens))


# ---------- Dates ----------
@pytest.mark.parametrize("expires_on,category,usable", [
    ("2026-12-26", "dairy_eggs", False), ("2026-12-27", "dairy_eggs", True), ("2027-01-10", "meat_fish", True),
    (None, "vegetables", True), (None, "meat_fish", False),
])
def test_the_last_day_still_counts_and_undated_meat_never_does(expires_on, category, usable):
    assert usable_date(expires_on, category, "2026-12-27") is usable


# ---------- Allergies ----------
@pytest.mark.parametrize("allergy,out", [
    ("peanuts", {"Peanuts", "Groundnut oil"}), ("sesame", {"Gingelly oil"}), ("mustard", {"Mustard seeds"}), ("egg", {"Eggs"}),
    ("fish", {"Fish"}), ("shellfish", {"Prawns"}), ("milk", {"Milk", "Curd", "Buttermilk", "Paneer", "Butter", "Cheese", "Ghee"}),
    ("gluten", {"Wheat flour", "Rava", "Oats", "Vermicelli"}), ("tree nuts", set()), ("soy", set()),
])
def test_every_listed_allergy(allergy, out):
    mine = rules(allergies=[allergy])
    unknown = {"Bread", "Biscuits", "Noodles", "Sambar powder", "Dosa batter"}  # differs from packet to packet
    assert {name for name, food in ROWS.items() if not mine.allows(food)} == out | unknown
    assert not mine.unchecked


@pytest.mark.parametrize("typed,gone", [
    ("prawn", "Prawns"), ("Eral", "Prawns"), ("seafood", "Fish"), ("groundnut", "Peanuts"), ("nuts", "Peanuts"), ("curd", "Paneer"), ("thayir", "Milk"),
    ("wheat", "Rava"), ("godhumai", "Vermicelli"), ("ellu", "Gingelly oil"), ("mustard oil", "Mustard seeds"), ("தக்காளி", "Tomatoes"), ("thakkali", "Tomatoes"),
    ("tomatoes", "Tomatoes"), ("onion", "Small onions"), ("eggs and tomato", "Tomatoes"), ("eggs and tomato", "Eggs"), ("chilli", "Green chillies"),
    ("allergic to prawns", "Prawns"), ("brinjals", "Brinjal"), ("lactose", "Ghee"), ("dairy", "Curd"),
])
def test_allergies_typed_in_any_words(typed, gone):
    mine = rules(allergies=[typed])
    assert not mine.allows(ROWS[gone])
    assert not mine.unchecked


def test_an_allergy_we_dont_know_is_said_and_still_searched():
    mine = rules(allergies=["kiwi"])
    assert mine.unchecked == ["kiwi"]
    assert not mine.allows(unlisted("Kiwi fruit", "fruits", []))
    assert mine.unsafe_words("Slice the kiwis on top.")
    assert mine.allows(ROWS["Rice"])


def test_unknown_allergens_are_out_only_for_people_with_allergies():
    assert not rules(allergies=["soy"]).allows(unlisted("Dragon fruit", "fruits"))
    assert rules().allows(unlisted("Dragon fruit", "fruits")) and rules().allows(ROWS["Bread"])
    assert rules(allergies=["none"]).allows(ROWS["Bread"])  # typed instead of tapping "No allergies"


def test_a_name_gives_an_allergen_away_even_if_the_list_says_none():
    assert not rules(allergies=["tree nuts"]).allows(unlisted("Cashew sweet", "grains_dal", []))


# ---------- Diet and foods to avoid ----------
@pytest.mark.parametrize("diet,name,ok", [
    ("veg", "Eggs", False), ("egg", "Eggs", True), ("veg", "Chicken", False), ("egg", "Fish", False), ("non_veg", "Mutton", True), ("veg", "Paneer", True),
])
def test_diet(diet, name, ok):
    assert rules(diet).allows(ROWS[name]) is ok


@pytest.mark.parametrize("name,category,ok", [
    ("Dragon fruit", "fruits", True), ("Kollu", "grains_dal", True), ("Frozen snack", "snacks", False), ("Mystery", "other", False),
    ("Chicken rice mix", "grains_dal", False), ("Beef", "vegetables", False), ("Egg noodles", "grains_dal", False),
])
def test_food_we_dont_know_is_for_vegetarians_only_if_it_is_clearly_a_plant(name, category, ok):
    assert rules("veg").allows(unlisted(name, category)) is ok
    assert rules("non_veg").allows(unlisted(name, category))


def test_foods_to_avoid():
    mine = rules(avoid=["kathirikai", "milk", "seafood"])
    assert not any(mine.allows(ROWS[name]) for name in ("Brinjal", "Milk", "Fish", "Prawns"))
    assert mine.allows(ROWS["Curd"]) and mine.allows(ROWS["Bread"])  # a dislike isn't an allergy


# ---------- Words in a recipe ----------
@pytest.mark.parametrize("allergy,step", [
    ("tree nuts", "Top with fried cashews."), ("tree nuts", "Add badam."), ("milk", "Stir in a little cream."), ("milk", "Finish with ghee."),
    ("soy", "Splash in soy sauce."), ("gluten", "Add a pinch of asafoetida."), ("gluten", "Thicken it with maida."), ("peanuts", "Add peanut butter."),
    ("egg", "Mix in mayonnaise."), ("sesame", "Sprinkle sesame seeds."), ("shellfish", "Add the shrimps."), ("gluten", "Serve with bread."),
    ("mustard", "Crackle the MUSTARD seeds."), ("fish", "Add fish sauce."),
])
def test_an_allergen_hiding_in_a_step(allergy, step):
    assert rules(allergies=[allergy]).unsafe_words(step)


def test_safe_steps_pass():
    mine = rules("veg", ["egg", "peanuts", "tree nuts", "milk"])
    assert not mine.unsafe_words("Grate the coconut. Fry the eggplant until creamy and buttery, then add 1 teaspoon of salt.")


def test_a_vegetarian_never_gets_a_meat_step():
    assert rules("veg").unsafe_words("Add chicken stock.") and rules("egg").unsafe_words("Add bacon.")
    assert rules("veg").unsafe_words("Beat the egg.") and not rules("egg").unsafe_words("Beat the egg.")


def test_a_step_may_only_name_its_ingredients():
    has = [ROWS["Rice"], ROWS["Coriander powder"], ROWS["Green chillies"], ROWS["Cooking oil"], ROWS["Garlic"]]
    assert named_foods("Heat oil. Fry 2 cloves of garlic, chillies and coriander, then add the rice and water.", INGREDIENT_ROWS, has) == []
    assert named_foods("Add coriander leaves.", INGREDIENT_ROWS, has) == ["coriander leaf"]
    assert named_foods("Add olive oil and a potato.", INGREDIENT_ROWS, has) == ["olive oil", "potato"]
    assert named_foods("Cook until the greens are soft.", INGREDIENT_ROWS, has) == []
