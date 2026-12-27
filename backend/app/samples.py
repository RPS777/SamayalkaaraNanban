"""Made-up sample data that matches the wireframes. Delete this file when the real logic is done."""
import io
import math
import struct
import wave

from .contracts import Budget, DraftItem, DraftList

PHOTO_DRAFT = DraftList(heard=None, items=[
    DraftItem(name="Curd", category="dairy_eggs", unit="g", quantity=400, price=40, expires_on="2026-12-27", allergens=["milk"], check_fields=["expires_on"],
              label_per_100g={"kcal": 62, "protein_g": 3.1, "carbs_g": 4.7, "fat_g": 3.4, "fibre_g": 0}),
])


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
