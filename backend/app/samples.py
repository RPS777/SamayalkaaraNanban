"""Made-up sample data that matches the wireframes. Delete this file when the real logic is done."""
import io
import math
import struct
import wave
from datetime import datetime, timedelta, timezone
from uuid import UUID

from .contracts import (
    Budget, CookRequest, DraftItem, DraftList, Item, ItemInput, Kitchen, Meal, MealSaved, OutsideFoodRequest, Profile,
    Suggestions, Today,
)

IST = timezone(timedelta(hours=5, minutes=30))


def uid(n: int) -> UUID:
    return UUID(f"00000000-0000-4000-8000-{n:012d}")


PROFILE = Profile(
    name="Karthik", birth_year=2002, sex="male", height_cm=172, weight_kg=68, activity="light", maintenance_kcal=2250,
    estimated_kcal=2250, diet="egg", allergies=["peanuts"], favourite_tastes=["spicy"],
)


def item(n, name, cat, unit, bought, left, price, expires, group, approx=False, label=None, allergens=()) -> Item:
    return Item(id=uid(n), name=name, category=cat, unit=unit, unit_label=label, quantity_bought=bought, quantity_left=left, price=price,
                purchased_on="2026-12-22", expires_on=expires, expiry_is_approx=approx, allergens=list(allergens), status="in_stock", group=group)


BREAD = item(1, "Bread", "snacks", "piece", 1, 0.5, 70, "2026-12-24", "expired", label="loaf", allergens=["gluten"])
CURD = item(2, "Curd", "dairy_eggs", "g", 400, 400, 40, "2026-12-27", "use_soon", allergens=["milk"])
KITCHEN = Kitchen(
    expired=[BREAD],
    use_soon=[
        CURD,
        item(3, "Tomatoes", "vegetables", "piece", 4, 2, 20, "2026-12-28", "use_soon", True),
        item(4, "Spinach", "vegetables", "piece", 1, 1, 25, "2026-12-28", "use_soon", True, "bunch"),
        item(5, "Coriander", "vegetables", "piece", 1, 1, 10, "2026-12-28", "use_soon", True, "bunch"),
        item(6, "Milk", "dairy_eggs", "ml", 500, 500, 30, "2026-12-29", "use_soon", allergens=["milk"]),
    ],
    fresh=[
        item(7, "Carrots", "vegetables", "g", 250, 250, 20, "2026-12-30", "fresh", True),
        item(8, "Green chillies", "vegetables", "g", 50, 50, 10, "2026-12-30", "fresh", True),
        item(9, "Eggs", "dairy_eggs", "piece", 6, 6, 45, "2027-01-05", "fresh", allergens=["egg"]),
        item(10, "Onions", "vegetables", "g", 1000, 1000, None, "2027-01-10", "fresh", True),
        item(11, "Toor dal", "grains_dal", "g", 1000, 1000, 160, "2027-06-14", "fresh"),
        item(12, "Rice", "grains_dal", "g", 5000, 4000, 300, "2027-09-30", "fresh", True),
    ],
)


def item_from_input(i: ItemInput) -> Item:
    return Item(**i.model_dump(exclude={"quantity", "label_per_100g", "added_by", "purchased_on"}), quantity_bought=i.quantity, quantity_left=i.quantity,
                purchased_on=i.purchased_on or "2026-12-26", status="in_stock", group="fresh")


VOICE_DRAFT = DraftList(
    heard="1 kg rice for 60 rupees, half a litre of milk for 30 expiring Tuesday, and 1 kg onions.",
    items=[
        DraftItem(name="Rice", category="grains_dal", unit="g", quantity=1000, price=60, expires_on="2027-09-30", expiry_is_approx=True, allergens=[]),
        DraftItem(name="Milk", category="dairy_eggs", unit="ml", quantity=500, price=30, expires_on="2026-12-29", allergens=["milk"]),
        DraftItem(name="Onions", category="vegetables", unit="g", quantity=1000, price=None, expires_on="2027-01-10", expiry_is_approx=True, allergens=[], check_fields=["price"]),
    ],
)
PHOTO_DRAFT = DraftList(heard=None, items=[
    DraftItem(name="Curd", category="dairy_eggs", unit="g", quantity=400, price=40, expires_on="2026-12-27", allergens=["milk"], check_fields=["expires_on"],
              label_per_100g={"kcal": 62, "protein_g": 3.1, "carbs_g": 4.7, "fat_g": 3.4, "fibre_g": 0}),
])


def ing(name, amount, grams, status="in_stock", n=None, qty=None, price=None):
    return dict(name=name, amount=amount, grams=grams, status=status, item_id=uid(n) if n else None, quantity=qty, about_price=price)


OIL = ing("Oil", "1 tsp", 5, "staple")
MUSTARD = ing("Mustard seeds", "a pinch", 1, "staple")
SALT = ing("Salt", "to taste", 2, "staple")
OK = {"result": "ok", "message": None}
SUGGESTIONS = Suggestions(
    message="Machan, curd expires tomorrow. Curd rice tonight?", shopping_list=[], assumed_staples=["Salt", "Sugar", "Oil", "Mustard seeds", "Turmeric", "Chilli powder"],
    dishes=[
        dict(id=uid(101), name="Curd rice", language="en-IN", servings=1, minutes=15, taste="neither", taste_check=OK,
             ingredients=[ing("Rice", "75 g", 75, n=12, qty=75), ing("Curd", "200 g", 200, n=2, qty=200), ing("Milk", "50 ml", 51.5, n=6, qty=50),
                          ing("Green chillies", "2", 8, n=8, qty=8), ing("Coriander", "a little", 5, n=5, qty=0.1), OIL, MUSTARD, SALT],
             steps=["Cook the rice until soft, then mash it lightly.", "Let it cool for five minutes. Stir in the curd, milk and salt.",
                    "Heat the oil. Add mustard and chillies, and wait for the crackle.", "Pour it over the rice, top with coriander, and eat!"],
             per_serving=dict(kcal=380, protein_g=11, carbs_g=62, fat_g=10, fibre_g=3, tag="calculated")),
        dict(id=uid(102), name="Tomato rice", language="en-IN", servings=1, minutes=25, taste="spicy", taste_check=OK,
             ingredients=[ing("Rice", "80 g", 80, n=12, qty=80), ing("Tomatoes", "2", 200, n=3, qty=2), ing("Onions", "1", 80, n=10, qty=80),
                          ing("Green chillies", "1", 4, n=8, qty=4), OIL, SALT],
             steps=["Cook the rice and spread it out to cool.", "Fry the onion and chilli until the onion turns golden.",
                    "Add the tomatoes and salt. Cook until thick and mushy.", "Mix in the rice, and eat!"],
             per_serving=dict(kcal=420, protein_g=8, carbs_g=72, fat_g=11, fibre_g=5, tag="calculated")),
        dict(id=uid(103), name="Keerai kootu", language="en-IN", servings=1, minutes=30, taste="neither", taste_check=OK,
             ingredients=[ing("Spinach", "1 bunch", 200, n=4, qty=1), ing("Toor dal", "50 g", 50, n=11, qty=50), ing("Carrots", "1", 60, n=7, qty=60),
                          ing("Coconut", "2 tbsp", 20, "to_buy", price=30), OIL, MUSTARD, SALT],
             steps=["Pressure cook the dal until soft.", "Boil the chopped spinach and carrot for five minutes.",
                    "Add the dal, ground coconut and salt. Simmer until thick.", "Heat the oil, crackle the mustard, pour it on top, and eat!"],
             per_serving=dict(kcal=290, protein_g=14, carbs_g=36, fat_g=10, fibre_g=9, tag="ai_estimate")),
    ],
)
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
    dish = next((d for d in SUGGESTIONS.dishes if d.id == b.dish_id), SUGGESTIONS.dishes[0])
    meal = Meal(id=b.request_id, source="cooked", dish_id=dish.id, name=dish.name, taste=dish.taste, servings=b.servings, kcal=dish.per_serving.kcal * b.servings,
                kcal_is_estimate=dish.per_serving.tag == "ai_estimate", eaten_at=datetime.now(IST))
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
