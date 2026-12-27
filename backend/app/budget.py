"""Where the money went. The database adds up each month, and this file puts the months together. Nothing is stored."""
from datetime import date

from postgrest import SyncPostgrestClient

from .contracts import Budget, CategorySpend, MonthSpend
from .dates import india_today
from .errors import ApiError

MONTHS_SHOWN = 6


def months_before(month: str, count: int) -> str:
    year, number = map(int, month.split("-"))
    total = year * 12 + number - 1 - count
    return f"{total // 12:04d}-{total % 12 + 1:02d}"


def days_left(today: date) -> int:
    """In this month, counting today."""
    year, month = map(int, months_before(f"{today:%Y-%m}", -1).split("-"))
    return (date(year, month, 1) - today).days


def warning(spent: float, budget: float | None) -> str | None:
    """In whole paise, so that exactly 80% is 80%."""
    if budget is None:
        return None
    spent, budget = round(spent * 100), round(budget * 100)
    return "over" if spent > budget else "near" if spent * 100 >= budget * 80 else None


def load(database: SyncPostgrestClient, month: str | None) -> Budget:
    today = india_today()
    this_month = f"{today:%Y-%m}"
    month = month or this_month
    if month > this_month:
        raise ApiError(422, "bad_request", "That month hasn't come yet.", "month")

    def rows(view: str) -> list[dict]:
        return [{**row, "month": row["month"][:7]} for row in database.from_(view).select("*").execute().data]

    bought, outside, waste = rows("monthly_spending"), rows("monthly_outside_spending"), rows("monthly_waste")
    profiles = database.from_("profiles").select("monthly_budget").execute().data

    def total(found: list[dict], name: str, of: str = month) -> float:
        return round(sum(row[name] for row in found if row["month"] == of), 2)

    used = [row["month"] for row in (*bought, *outside, *waste)]
    shown = [months_before(this_month, back) for back in range(MONTHS_SHOWN - 1, -1, -1)]
    first = min(used, default=this_month)
    groceries, meals = total(bought, "spent"), total(outside, "spent")
    monthly_budget = profiles[0]["monthly_budget"] if profiles else None
    is_now = month == this_month
    kinds = [CategorySpend(category=row["category"], spent=round(row["spent"], 2)) for row in bought if row["month"] == month and row["spent"] > 0]
    return Budget(
        month=month, groceries=groceries, outside=meals, spent=round(groceries + meals, 2),
        without_price=int(total(bought, "items_without_price") + total(outside, "meals_without_price")), wasted=total(waste, "wasted"),
        months=[MonthSpend(month=m, groceries=total(bought, "spent", m), outside=total(outside, "spent", m)) for m in shown if m >= first or m == this_month],
        categories=sorted(kinds, key=lambda kind: -kind.spent), is_new=not used, monthly_budget=monthly_budget,
        days_left=days_left(today) if is_now else None, warning=warning(groceries + meals, monthly_budget) if is_now else None,
    )
