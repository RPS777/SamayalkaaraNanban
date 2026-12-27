"""The database's own functions and defaults, in Python, for tests and the practice app. The real ones are in supabase/migrations/0006."""
from datetime import datetime
from uuid import uuid4

from app.dates import INDIA, india_today


class Refused(Exception):
    """The database said no, and changed nothing."""


def new_meal(row: dict) -> dict:
    if row.get("eaten_at"):
        row = {**row, "eaten_on": str(datetime.fromisoformat(row["eaten_at"]).astimezone(INDIA).date())}
    empty = dict.fromkeys(("dish_id", "kcal", "protein_g", "carbs_g", "fat_g", "fibre_g", "price"))
    return {**empty, "id": str(uuid4()), "servings": 1, "kcal_is_estimate": False, "eaten_at": datetime.now(INDIA).isoformat(), "eaten_on": str(india_today()), "used": {}, **row}


def daily_food(meals: dict, user: str) -> list[dict]:
    today = [m for m in meals.values() if m["user_id"] == user and m["eaten_on"] == str(india_today())]
    return [{"user_id": user, "eaten_on": str(india_today()), "kcal": sum(m["kcal"] or 0 for m in today),
             "sweet_count": sum(m["taste"] == "sweet" for m in today), "spicy_count": sum(m["taste"] == "spicy" for m in today)}] if today else []


def cook_meal(user: str, items: dict, meals: dict, dishes: list[dict], finished: dict, sent: dict) -> str:
    if not any(d["id"] == sent["p_dish_id"] and d["user_id"] == user for d in dishes):
        raise Refused("dish_not_found")
    if old := next((m for m in meals.values() if (m["user_id"], m["request_id"]) == (user, sent["p_request_id"])), None):
        return old["id"]
    today, changed, used = str(india_today()), {}, {}
    for line in sent["p_used"]:
        used[line["item_id"]] = used.get(line["item_id"], 0) + line["quantity"]
    for item_id, quantity in used.items():
        item = items.get(item_id)
        if not item or item["user_id"] != user or item["status"] != "in_stock":
            raise Refused("item_not_in_stock")
        if item["expires_on"] and item["expires_on"] < today:
            raise Refused("item_expired")
        if quantity > item["quantity_left"]:
            raise Refused("not_enough_stock")
        left = round(item["quantity_left"] - quantity, 2)
        changed[item_id] = {**item, "quantity_left": left, "status": "in_stock" if left else "used", "closed_on": None if left else today}
    for new in sent["p_bought"]:
        eaten = new["used"] or 0
        if eaten > new["quantity"]:
            raise Refused("not_enough_stock")
        if new["expires_on"] and new["expires_on"] < today:
            raise Refused("item_expired")
        left = round(new["quantity"] - eaten, 2)
        changed[new["id"]] = {
            **{k: v for k, v in new.items() if k not in ("used", "quantity")}, "user_id": user, "quantity_bought": new["quantity"], "quantity_left": left, "purchased_on": today,
            "added_by": "typed", "label_per_100g": None, "grams_per_unit": None, "status": "in_stock" if left else "used", "closed_on": None if left else today}
        if eaten:
            used[new["id"]] = eaten
        else:
            finished.pop(f"{user} {new['ingredient_id']}", None)
    meal = new_meal({**sent["p_meal"], "user_id": user, "request_id": sent["p_request_id"], "source": "cooked", "dish_id": sent["p_dish_id"], "used": used})
    items.update(changed)
    meals[meal["id"]] = meal
    return meal["id"]


def undo_meal(user: str, items: dict, meals: dict, meal_id: str) -> bool:
    meal = meals.get(meal_id)
    if not meal or meal["user_id"] != user:
        return False
    if meal["eaten_on"] != str(india_today()):
        raise Refused("meal_too_old")
    if any(items[i]["status"] == "thrown" for i in meal["used"]):
        raise Refused("item_thrown")
    for item_id, quantity in meal["used"].items():
        item = items[item_id]
        item.update(quantity_left=min(item["quantity_bought"], round(item["quantity_left"] + quantity, 2)), status="in_stock", closed_on=None)
    del meals[meal_id]
    return True


def clear_sample_kitchen(user: str, items: dict, meals: dict) -> None:
    samples = {i for i, item in items.items() if item["user_id"] == user and item.get("is_sample")}
    for meal_id in [m["id"] for m in meals.values() if m["user_id"] == user and (m.get("is_sample") or samples & m["used"].keys())]:
        del meals[meal_id]
    for item_id in samples:
        del items[item_id]


def delete_account(user: str, *tables: dict) -> None:
    for table in tables:
        for key in [key for key, row in table.items() if row["user_id"] == user]:
            del table[key]


# ---------- The views that add up each month ----------
def _add_up(user: str, rows: list[tuple[tuple, float, bool]], keys: tuple[str, ...], total: str, unknown: str | None) -> list[dict]:
    found: dict[tuple, dict] = {}
    for key, amount, has_price in rows:
        row = found.setdefault(key, {"user_id": user, **dict(zip(keys, key)), total: 0, **({unknown: 0} if unknown else {})})
        row[total] += amount
        if unknown and not has_price:
            row[unknown] += 1
    return list(found.values())


def monthly(view: str, user: str, items: dict, meals: dict) -> list[dict]:
    """monthly_spending, monthly_outside_spending or monthly_waste."""
    items = [i for i in items.values() if i["user_id"] == user]
    if view == "monthly_spending":
        rows = [((i["purchased_on"][:8] + "01", i["category"]), i.get("price") or 0, i.get("price") is not None) for i in items]
        return _add_up(user, rows, ("month", "category"), "spent", "items_without_price")
    if view == "monthly_waste":
        rows = [((i["closed_on"][:8] + "01",), round((i.get("price") or 0) * i["quantity_left"] / i["quantity_bought"], 2), True) for i in items if i["status"] == "thrown"]
        return _add_up(user, rows, ("month",), "wasted", None)
    rows = [((m["eaten_on"][:8] + "01",), m["price"] or 0, m["price"] is not None) for m in meals.values() if m["user_id"] == user and m["source"] == "outside"]
    return _add_up(user, rows, ("month",), "spent", "meals_without_price")
