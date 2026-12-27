"""A pretend kitchen for someone who is just looking. Every row is marked, so "Start my own" removes only these. No AI is used."""
from datetime import date, datetime, time, timedelta
from uuid import UUID, uuid5

from postgrest import SyncPostgrestClient

from . import ingredients
from .budget import months_before
from .contracts import SampleKitchen
from .dates import INDIA, india_today
from .errors import ApiError
from .safety import Food, Rules, food_from_row

MOST_FRESH = 11  # and one that has expired

# Name, how much, unit label, price, days until it expires, days since it was bought. The first ones this person may have are used
STOCK = (
    ("Tomatoes", 500, None, 20, 1, 2), ("Curd", 400, None, 35, 1, 3), ("Spinach", 1, "bunch", 20, 0, 2), ("Bananas", 4, None, 24, 2, 1),
    ("Eggs", 6, None, 42, 9, 4), ("Rice", 2000, None, 120, 150, 9), ("Onions", 1000, None, 40, 10, 4), ("Potatoes", 1000, None, 35, 5, 3),
    ("Toor dal", 500, None, 80, 120, 9), ("Carrots", 250, None, 20, 3, 4), ("Paneer", 200, None, 90, 2, 1), ("Cabbage", 500, None, 25, 3, 4),
    ("Lemons", 3, None, 15, 8, 2), ("Poha", 500, None, 40, 80, 9), ("Moong dal", 500, None, 75, 120, 9), ("Green chillies", 100, None, 10, 4, 3),
    ("Beetroot", 500, None, 30, 5, 2), ("Oranges", 4, None, 60, 6, 1),
)
EXPIRED = (("Beans", 200, None, 20, -1, 5), ("Cucumber", 250, None, 15, -1, 5), ("Radish", 250, None, 15, -1, 8))

# Eaten up in an earlier month: name, how much, unit label, price, day of the month
EARLIER = (
    ("Rice", 5000, None, 320, 3), ("Toor dal", 1000, None, 160, 4), ("Onions", 2000, None, 80, 5), ("Tomatoes", 2000, None, 80, 8), ("Milk", 5000, None, 300, 10),
    ("Eggs", 30, None, 210, 12), ("Curd", 2000, None, 170, 15), ("Potatoes", 2000, None, 70, 16), ("Apples", 6, None, 150, 18), ("Bananas", 12, None, 60, 20),
    ("Peanuts", 500, None, 80, 22), ("Chicken", 1000, None, 240, 24),
)
THROWN = (("Carrots", 500, None, 40, 6), ("Cabbage", 1000, None, 45, 6))
MONTH_SIZES = (1, 1.25, 0.85)  # last month, and the two before it. All the same would look odd

# Food from outside: name, kcal, price, and all that is in it, as the allergy and diet rules see it
OUTSIDE = (
    ("Idli sambar", 250, 50, "idli, rice, urad dal, toor dal, tomato, onion, tamarind, hing", ("gluten", "mustard")),
    ("Lemon rice", 400, 60, "rice, lemon, peanuts, chana dal", ("peanuts", "mustard")),
    ("Filter coffee", 100, 20, "coffee, milk, sugar", ("milk",)),
    ("Curd rice", 350, 60, "curd, rice, milk", ("milk", "mustard")),
    ("Fruit bowl", 150, 60, "banana, apple, orange, papaya", ()),
    ("Tender coconut", 50, 50, "coconut", ()),
    ("Boiled corn", 120, 40, "sweet corn", ()),
)
MOST_OUTSIDE = 3


def is_on(database: SyncPostgrestClient) -> SampleKitchen:
    marked = (database.from_(table).select("id").eq("is_sample", "true").limit(1).execute().data for table in ("items", "meals"))
    return SampleKitchen(is_on=any(marked))


def start(database: SyncPostgrestClient, user_id: UUID) -> SampleKitchen:
    """Only for an empty kitchen. A second tap changes nothing, because each sample always gets the same ID."""
    profiles = database.from_("profiles").select("*").execute().data
    if not profiles:
        raise ApiError(404, "profile_missing", "Tell Nanban about yourself first.")
    rows = {row["name"]: row for row in ingredients.load(database)}
    basics = {row["id"] for row in rows.values() if row["is_staple"]}
    in_stock = database.from_("items").select("*").eq("status", "in_stock").execute().data
    if any(not item["is_sample"] and item["ingredient_id"] not in basics for item in in_stock):
        raise ApiError(409, "kitchen_not_empty", "Your kitchen already has food in it.")
    rules = Rules(list(rows.values()), profiles[0]["diet"], profiles[0]["allergies"], profiles[0]["avoid_foods"])
    items = [{**item, "id": sample_id(user_id, f"item {i}"), "user_id": str(user_id)} for i, item in enumerate(groceries(rows, rules))]
    meals = [{**meal, "request_id": sample_id(user_id, f"meal {i}"), "user_id": str(user_id)} for i, meal in enumerate(eaten_outside(rules))]
    if items:
        database.from_("items").upsert(items, on_conflict="id", ignore_duplicates=True).execute()
    if meals:
        database.from_("meals").upsert(meals, on_conflict="user_id,request_id", ignore_duplicates=True).execute()
    return is_on(database)


def clear(database: SyncPostgrestClient) -> None:
    """All or nothing, in the database. Meals cooked with a sample go too."""
    database.rpc("clear_sample_kitchen", {}).execute()


def sample_id(user_id: UUID, name: str) -> str:
    return str(uuid5(user_id, f"sample {name}"))


def earlier_months() -> list[tuple[str, float]]:
    this_month = f"{india_today():%Y-%m}"
    return [(months_before(this_month, back), size) for back, size in enumerate(MONTH_SIZES, 1)]


def groceries(rows: dict[str, dict], rules: Rules) -> list[dict]:
    today = india_today()

    def allowed(foods: tuple) -> list[tuple]:
        return [food for food in foods if food[0] in rows and rules.allows(food_from_row(rows[food[0]]))]

    def item(name: str, amount: float, label: str | None, price: float, bought: date, expires: date | None, closed: date | None = None, left: float | None = None) -> dict:
        row = rows[name]
        left = amount if closed is None else left or 0
        return {
            "ingredient_id": row["id"], "name": name, "category": row["category"], "unit": row["unit"], "unit_label": label, "quantity_bought": amount, "quantity_left": left,
            "price": price, "purchased_on": str(bought), "expires_on": expires and str(expires), "expiry_is_approx": expires is not None, "allergens": row["allergens"],
            "added_by": "typed", "status": "in_stock" if closed is None else "thrown" if left else "used", "closed_on": closed and str(closed), "is_sample": True,
        }

    def days(count: int) -> date:
        return today + timedelta(days=count)

    found = [item(name, amount, label, price, days(-ago), days(lasts)) for name, amount, label, price, lasts, ago in allowed(STOCK)[:MOST_FRESH] + allowed(EXPIRED)[:1]]
    for month, size in earlier_months():
        for name, amount, label, price, day in allowed(EARLIER):
            bought = date.fromisoformat(f"{month}-{day:02d}")
            found.append(item(name, amount, label, round(price * size), bought, None, bought + timedelta(days=4)))
        for name, amount, label, price, day in allowed(THROWN)[:1]:
            bought = date.fromisoformat(f"{month}-{day:02d}")
            found.append(item(name, amount, label, price, bought, None, bought + timedelta(days=8), amount / 2))
    return found


def eaten_outside(rules: Rules) -> list[dict]:
    """One today, two in the last days, and three in each month before."""
    safe = [(name, kcal, price) for name, kcal, price, inside, allergens in OUTSIDE if rules.allows(Food((name, *inside.split(", ")), "other", "veg", frozenset(allergens)))]
    now = datetime.now(INDIA)
    recent = [now - timedelta(days=ago) for ago in (0, 1, 3)]
    earlier = [datetime.combine(date.fromisoformat(f"{month}-{day}"), time(13), INDIA) for month, _ in earlier_months() for day in ("07", "14", "21")]
    return [{"source": "outside", "name": name, "taste": "neither", "kcal": kcal, "kcal_is_estimate": True, "price": price, "eaten_at": when.isoformat(), "is_sample": True}
            for i, when in enumerate(recent + earlier) if safe for name, kcal, price in [safe[:MOST_OUTSIDE][i % len(safe[:MOST_OUTSIDE])]]]
