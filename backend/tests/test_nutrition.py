"""The sums behind every dish. Nothing here asks Sarvam."""
import pytest
from conftest import INGREDIENT_ROWS

from app.contracts import LabelNutrition
from app.nutrition import Part, add_up, best_numbers, from_row, is_possible, most_grams

ROWS = {row["name"]: row for row in INGREDIENT_ROWS}


def per_100g(kcal, protein=0, carbs=0, fat=0, fibre=0) -> LabelNutrition:
    return LabelNutrition(kcal=kcal, protein_g=protein, carbs_g=carbs, fat_g=fat, fibre_g=fibre)


@pytest.mark.parametrize("row", [row for row in INGREDIENT_ROWS if row["kcal_100g"] is not None], ids=lambda row: row["name"])
def test_our_own_list_passes_our_own_rule(row):
    assert is_possible(from_row(row))


@pytest.mark.parametrize("numbers,ok", [
    (per_100g(365, 7, 80, 0.7, 1.3), True),
    (per_100g(100, 7, 80, 0.7, 1.3), False),  # calories far too low
    (per_100g(350, 40, 60, 20), False),  # 120 g in 100 g
    (per_100g(200, 5, 40, 2, 45), False),  # more fibre than carbs
    (per_100g(298, 12, 55, 18, 42), True),  # a dry spice: fibre counts as 2 kcal a gram
    (per_100g(22, 3, 3, 0.3, 1), True),  # very few calories, so a small gap is fine
    (per_100g(950, 0, 0, 100), False),
])
def test_impossible_numbers(numbers, ok):
    assert is_possible(numbers) is ok


def test_adding_up():
    curd_rice = [Part(75, from_row(ROWS["Rice"]), "calculated"), Part(200, from_row(ROWS["Curd"]), "calculated"), Part(5, from_row(ROWS["Cooking oil"]), "calculated")]
    total = add_up(curd_rice)
    assert total.kcal == pytest.approx(0.75 * 365 + 2 * 61 + 0.05 * 884, abs=0.1) and total.tag == "calculated"


def test_the_weakest_number_names_the_dish():
    label, listed, guess = Part(100, per_100g(100, 0, 25), "from_label"), Part(100, per_100g(100, 0, 25), "calculated"), Part(1, per_100g(100, 0, 25), "ai_estimate")
    assert add_up([label]).tag == "from_label" and add_up([label, listed]).tag == "calculated" and add_up([label, listed, guess]).tag == "ai_estimate"
    missing = add_up([label, Part(1, None, "not_available")])
    assert missing.tag == "not_available" and missing.kcal is None and missing.fibre_g is None


def test_a_label_comes_first_then_our_list():
    label = {"kcal": 70, "protein_g": 3, "carbs_g": 5, "fat_g": 4, "fibre_g": 0}
    assert best_numbers(ROWS["Curd"], label) == (per_100g(70, 3, 5, 4), "from_label")
    assert best_numbers(ROWS["Curd"], None)[1] == "calculated"
    assert best_numbers(ROWS["Curd"], {**label, "kcal": 700})[1] == "calculated"  # an impossible label
    assert best_numbers(ROWS["Curd"], {**label, "fibre_g": None})[0].fibre_g == ROWS["Curd"]["fibre_100g"]  # unknown isn't zero
    assert best_numbers(ROWS["Poha"], None) is None and best_numbers(None, {**label, "fibre_g": None}) is None


def test_sensible_amounts():
    assert most_grams(ROWS["Cooking oil"], "spices_oils") == most_grams(ROWS["Ghee"], "spices_oils") == 30
    assert most_grams(ROWS["Salt"], "spices_oils") < 10 and most_grams(ROWS["Rice"], "grains_dal") == 200
    assert most_grams(None, "vegetables") == 400
