"""Estimates the calories that keep a person's weight steady. An estimate, not medical advice."""
from .contracts import ProfileInput
from .dates import india_today

ACTIVITY = {"low": 1.2, "light": 1.375, "moderate": 1.55, "high": 1.725}


def estimate_kcal(p: ProfileInput) -> int:
    """Mifflin-St Jeor formula (1990) times an activity factor, to the nearest 50."""
    age = india_today().year - p.birth_year
    at_rest = 10 * p.weight_kg + 6.25 * p.height_cm - 5 * age + (5 if p.sex == "male" else -161)
    kcal = round(at_rest * ACTIVITY[p.activity] / 50) * 50
    return min(max(kcal, 1000), 6000)  # the range the profile accepts
