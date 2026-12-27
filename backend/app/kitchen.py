"""Everything that happens to groceries: saving, sorting, editing and leaving the kitchen."""
from datetime import timedelta
from uuid import UUID

from postgrest import APIError, SyncPostgrestClient

from . import ingredients
from .contracts import Item, ItemChanges, ItemInput, Kitchen, ThrownItem
from .dates import india_today
from .errors import ApiError

USE_SOON_DAYS = 3
MISSING = ApiError(404, "not_found", "That item isn't in your kitchen any more.")


def group_of(row: dict) -> str | None:
    """The last day counts as usable. No date means use it soon, because we can't be sure."""
    if row["status"] != "in_stock":
        return None
    if row["expires_on"] is None:
        return "use_soon"
    today = india_today()
    if row["expires_on"] < str(today):
        return "expired"
    return "use_soon" if row["expires_on"] <= str(today + timedelta(days=USE_SOON_DAYS)) else "fresh"


def item_from_row(row: dict) -> Item:
    return Item(**{name: row[name] for name in Item.model_fields if name != "group"}, group=group_of(row))


def load_kitchen(database: SyncPostgrestClient) -> Kitchen:
    rows = database.from_("items").select("*").eq("status", "in_stock").execute().data
    rows.sort(key=lambda row: (row["expires_on"] or "9999", row["name"].lower()))
    kitchen = Kitchen(expired=[], use_soon=[], fresh=[])
    for item in map(item_from_row, rows):
        getattr(kitchen, item.group).append(item)
    return kitchen


def save(database: SyncPostgrestClient, user_id: UUID, items: list[ItemInput]) -> list[Item]:
    rows = [{
        **item.model_dump(mode="json", exclude={"quantity"}), "user_id": str(user_id), "quantity_bought": item.quantity, "quantity_left": item.quantity,
        "purchased_on": str(item.purchased_on or india_today()), "expiry_is_approx": item.expiry_is_approx and item.expires_on is not None, "status": "in_stock",
        **ingredients.link(database, item.name, item.allergens),
    } for item in items]
    # An ID that is already saved is left alone, so a double tap changes nothing
    database.from_("items").upsert(rows, on_conflict="id", ignore_duplicates=True).execute()
    ids = [row["id"] for row in rows]
    saved = {row["id"]: row for row in database.from_("items").select("*").in_("id", ids).execute().data}
    return [item_from_row(saved[i]) for i in ids if i in saved]


def edit(database: SyncPostgrestClient, item_id: UUID, changes: ItemChanges) -> Item:
    new = changes.model_dump(mode="json", exclude_unset=True)
    for name in ("name", "category", "quantity_left", "expiry_is_approx"):
        if name in new and new[name] is None:
            raise ApiError(422, "bad_request", "That can't be empty.", name)
    if not new:
        raise ApiError(422, "bad_request", "Nothing to change.")
    if "expires_on" in new and new["expires_on"] is None:
        new["expiry_is_approx"] = False
    if "name" in new:  # what we knew was about the old name
        new = {"label_per_100g": None, **new, **ingredients.link(database, new["name"], new.get("allergens"))}
    try:
        row = change(database, item_id, new)
    except APIError as e:
        if e.code == "23514":  # the database's own check
            raise ApiError(422, "bad_request", "You can't have more left than you bought.", "quantity_left") from None
        raise
    if row is None:
        find(database, item_id)
        raise ApiError(409, "item_not_in_stock", "That item has already left your kitchen.")
    return item_from_row(row)


def finish(database: SyncPostgrestClient, item_id: UUID) -> Item:
    return item_from_row(close(database, item_id, "used", {"quantity_left": 0}))


def throw(database: SyncPostgrestClient, item_id: UUID) -> ThrownItem:
    row = close(database, item_id, "thrown", {})
    price = row["price"]
    wasted = None if price is None else round(price * row["quantity_left"] / row["quantity_bought"], 2)
    return ThrownItem(item=item_from_row(row), wasted=wasted)


def delete(database: SyncPostgrestClient, item_id: UUID) -> None:
    try:
        gone = database.from_("items").delete().eq("id", str(item_id)).execute().data
    except APIError as e:
        if e.code == "23503":  # a meal points to it
            raise ApiError(409, "item_in_use", "You cooked with this, so it stays in your history.") from None
        raise
    if not gone:
        raise MISSING


def close(database: SyncPostgrestClient, item_id: UUID, status: str, also: dict) -> dict:
    """The item leaves the kitchen but stays in the spending history."""
    row = change(database, item_id, {"status": status, "closed_on": str(india_today()), **also}) or find(database, item_id)
    if row["status"] != status:  # the same tap twice is fine, two different answers are not
        raise ApiError(409, "item_not_in_stock", "That item has already left your kitchen.")
    return row


def change(database: SyncPostgrestClient, item_id: UUID, new: dict) -> dict | None:
    """The changed row, or None if the item isn't in stock."""
    rows = database.from_("items").update(new).eq("id", str(item_id)).eq("status", "in_stock").execute().data
    return rows[0] if rows else None


def find(database: SyncPostgrestClient, item_id: UUID) -> dict:
    rows = database.from_("items").select("*").eq("id", str(item_id)).execute().data
    if not rows:
        raise MISSING
    return rows[0]
