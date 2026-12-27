"""The ingredient list from the database: which grocery a name means, and what we know about it."""
import time

from postgrest import SyncPostgrestClient

from .contracts import KnownGrocery

KEEP_SECONDS = 600  # the list is the same for everyone and rarely changes
_rows: list[dict] = []
_loaded_at = 0.0

# What people may type as an allergy, and the profile's own word for it. Dishes (feature 7) use this together with
# the grocery names. A word found in neither place is unknown, and unknown is never treated as safe.
ALLERGY_WORDS = {
    word: allergens
    for words, *allergens in (
        ("peanut, groundnut", "peanuts"),
        ("nuts", "peanuts", "tree nuts"),
        ("nut, tree nut, dry fruits, cashew, cashews, cashew nut, mundhiri, munthiri, kaju, almond, almonds, badam, pista, pistachio, pistachios, walnut, walnuts, akhrot, hazelnut, hazelnuts", "tree nuts"),
        ("dairy, lactose, milk products, cream, malai, khoya, milk powder, whey", "milk"),
        ("wheat, maida, godhumai, gehu, barley", "gluten"),
        ("soya, soybean, soybeans, soya chunks, meal maker, tofu", "soy"),
        ("seafood", "fish", "shellfish"),
        ("crab, crabs, nandu, lobster, squid, kanava, mussels, clams", "shellfish"),
        ("til, ellu, sesame seeds, tahini", "sesame"),
        ("mustard oil", "mustard"),
    )
    for word in words.split(", ")
}


def load(database: SyncPostgrestClient) -> list[dict]:
    """Every row, remembered for a while. An empty list isn't remembered, so a new one shows up at once."""
    global _rows, _loaded_at
    if not _rows or time.monotonic() - _loaded_at > KEEP_SECONDS:
        _rows = database.from_("ingredients").select("*").order("id").execute().data
        _loaded_at = time.monotonic()
    return _rows


def forget() -> None:
    _rows.clear()


def find(database: SyncPostgrestClient, name: str) -> dict | None:
    """The grocery with this name in any language. Only a full match counts, so "milk powder" is never milk."""
    wanted = name.strip().lower()
    return next((row for row in load(database) if wanted in (n.lower() for n in all_names(row))), None)


def all_names(row: dict) -> list[str]:
    return [row["name"], *row["aliases"], *row["names"].values()]


def link(database: SyncPostgrestClient, name: str, allergens: list[str] | None) -> dict:
    """What to store with an item of this name. Never fewer allergens than our list says, and unknown stays unknown."""
    found = find(database, name)
    if found and found["allergens"] is not None:
        allergens = sorted({*found["allergens"], *(allergens or [])})
    return {"ingredient_id": found["id"] if found else None, "allergens": allergens}


def known_groceries(database: SyncPostgrestClient) -> list[KnownGrocery]:
    return [
        KnownGrocery(id=row["id"], name=row["name"], names=row["names"], other_names=row["aliases"], category=row["category"],
                     unit=row["unit"], unit_label=row["unit_label"], is_basic=row["is_staple"], shelf_life_days=row["shelf_life_days"])
        for row in load(database) if row["shelf_life_days"]
    ]
