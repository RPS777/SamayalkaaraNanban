"""The Nutrition Checker. Our code does every sum, and refuses numbers that can't be true."""
from typing import NamedTuple

from .contracts import LabelNutrition, Nutrition, NutritionTag

FIELDS = ("kcal", "protein_g", "carbs_g", "fat_g", "fibre_g")
STRONGEST_FIRST: tuple[NutritionTag, ...] = ("from_label", "calculated", "ai_estimate", "not_available")

# The most that makes sense on one plate, in grams, raw or dry
MOST = {"vegetables": 400, "fruits": 400, "dairy_eggs": 400, "grains_dal": 200, "meat_fish": 300, "snacks": 200, "spices_oils": 15, "other": 200}
MOST_OF = {
    "Cooking oil": 30, "Groundnut oil": 30, "Gingelly oil": 30, "Ghee": 30, "Butter": 30, "Salt": 8, "Sugar": 50, "Jaggery": 60, "Tamarind": 30,
    "Green chillies": 30, "Ginger": 30, "Garlic": 30, "Curry leaves": 15, "Mint": 60, "Coconut": 100, "Tea powder": 10, "Coffee powder": 15,
}


class Part(NamedTuple):
    grams: float
    per_100g: LabelNutrition | None
    tag: NutritionTag


def is_possible(n: LabelNutrition) -> bool:
    """Do these numbers, per 100 g, fit together? Fibre is part of carbs, but gives about 2 kcal a gram instead of 4."""
    fibre = n.fibre_g or 0
    expected = 4 * n.protein_g + 4 * (n.carbs_g - fibre) + 2 * fibre + 9 * n.fat_g
    return n.kcal <= 902 and n.protein_g + n.carbs_g + n.fat_g <= 100.5 and fibre <= n.carbs_g and abs(n.kcal - expected) <= max(15, 0.2 * n.kcal)


def from_row(row: dict) -> LabelNutrition | None:
    """What our own list says, or None if it has no number we trust."""
    if row["kcal_100g"] is None:
        return None
    return LabelNutrition(kcal=row["kcal_100g"], protein_g=row["protein_100g"], carbs_g=row["carbs_100g"], fat_g=row["fat_100g"], fibre_g=row["fibre_100g"])


def best_numbers(row: dict | None, label: dict | None) -> tuple[LabelNutrition, NutritionTag] | None:
    """The packet's label first, then our list. None means only an estimate is left."""
    listed = from_row(row) if row else None
    if label:
        numbers = LabelNutrition(**label)
        if numbers.fibre_g is None and listed:
            numbers = numbers.model_copy(update={"fibre_g": listed.fibre_g})
        if numbers.fibre_g is not None and is_possible(numbers):
            return numbers, "from_label"
    return (listed, "calculated") if listed else None


def add_up(parts: list[Part]) -> Nutrition:
    tag = max((part.tag for part in parts), key=STRONGEST_FIRST.index)
    if tag == "not_available":
        return Nutrition(**dict.fromkeys(FIELDS), tag=tag)
    return Nutrition(**{field: round(sum(part.grams * getattr(part.per_100g, field) / 100 for part in parts), 1) for field in FIELDS}, tag=tag)


def most_grams(row: dict | None, category: str) -> float:
    return MOST_OF.get(row["name"] if row else "", MOST[category])
