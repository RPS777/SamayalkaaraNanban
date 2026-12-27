"""Made-up sample data that matches the wireframes. Delete this file when the real logic is done."""
from .contracts import DraftItem, DraftList

PHOTO_DRAFT = DraftList(heard=None, items=[
    DraftItem(name="Curd", category="dairy_eggs", unit="g", quantity=400, price=40, expires_on="2026-12-27", allergens=["milk"], check_fields=["expires_on"],
              label_per_100g={"kcal": 62, "protein_g": 3.1, "carbs_g": 4.7, "fat_g": 3.4, "fibre_g": 0}),
])
