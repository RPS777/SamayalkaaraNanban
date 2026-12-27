"""Made-up sample data that matches the wireframes. Delete this file when the real logic is done."""
import io
import math
import struct
import wave
from datetime import datetime, timedelta, timezone
from uuid import UUID

from .contracts import (
    Budget, CookRequest, DraftItem, DraftList, Meal, MealSaved, OutsideFoodRequest,
    Today,
)

IST = timezone(timedelta(hours=5, minutes=30))


def uid(n: int) -> UUID:
    return UUID(f"00000000-0000-4000-8000-{n:012d}")


PHOTO_DRAFT = DraftList(heard=None, items=[
    DraftItem(name="Curd", category="dairy_eggs", unit="g", quantity=400, price=40, expires_on="2026-12-27", allergens=["milk"], check_fields=["expires_on"],
              label_per_100g={"kcal": 62, "protein_g": 3.1, "carbs_g": 4.7, "fat_g": 3.4, "fibre_g": 0}),
])


_MEALS = [
    Meal(id=uid(201), source="cooked", dish_id=None, name="Egg dosa", taste="neither", servings=1, kcal=460, kcal_is_estimate=False, eaten_at="2026-12-26T08:40:00+05:30"),
    Meal(id=uid(202), source="outside", dish_id=None, name="Kesari and filter coffee", taste="sweet", servings=1, kcal=400, kcal_is_estimate=True, eaten_at="2026-12-26T11:15:00+05:30"),
]


def today(meals: list[Meal]) -> Today:
    eaten = sum(m.kcal or 0 for m in meals)
    return Today(date="2026-12-26", kcal_eaten=eaten, kcal_target=2250, kcal_left=2250 - eaten, meals_without_kcal=sum(m.kcal is None for m in meals),
                 protein_g=24, fibre_g=6, sweet_count=sum(m.taste == "sweet" for m in meals), spicy_count=sum(m.taste == "spicy" for m in meals), taste_limit=3, meals=meals)


TODAY = today(_MEALS)


def cooked(b: CookRequest) -> MealSaved:
    meal = Meal(id=b.request_id, source="cooked", dish_id=b.dish_id, name="Curd rice", taste="neither", servings=b.servings, kcal=380 * b.servings,
                kcal_is_estimate=False, eaten_at=datetime.now(IST))
    return MealSaved(meal=meal, today=today([*_MEALS, meal]), message="Super, machan! Stock and calories updated.")


def outside(b: OutsideFoodRequest) -> MealSaved:
    meal = Meal(id=b.request_id, source="outside", dish_id=None, name=b.name, taste=b.taste or "neither", servings=b.servings, kcal=b.kcal if b.kcal is not None else 300,
                kcal_is_estimate=b.kcal is None, eaten_at=datetime.now(IST))
    return MealSaved(meal=meal, today=today([*_MEALS, meal]), message="Added. No judgement, machan!")


BUDGET = Budget(
    month="2026-12", spent=2140, items_without_price=1, wasted=60, monthly_budget=None, money_saved=None,
    days=[{"day": f"2026-12-{d:02d}", "spent": a} for d, a in [(1, 320), (5, 210), (8, 185), (12, 405), (15, 120), (19, 390), (22, 150), (26, 360)]],
    months=[{"month": m, "spent": a} for m, a in [("2026-09", 2980), ("2026-10", 2760), ("2026-11", 2450), ("2026-12", 2140)]],
    categories=[{"category": c, "spent": a} for c, a in [("grains_dal", 640), ("vegetables", 620), ("dairy_eggs", 480), ("snacks", 400)]],
)


def beep() -> bytes:
    """Half a second of sound, standing in for Nanban's voice."""
    out = io.BytesIO()
    with wave.open(out, "wb") as w:
        w.setnchannels(1), w.setsampwidth(2), w.setframerate(16000)
        w.writeframes(b"".join(struct.pack("<h", int(6000 * math.sin(i / 16000 * 440 * 2 * math.pi))) for i in range(8000)))
    return out.getvalue()
