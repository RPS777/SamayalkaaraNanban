"""Sweet or spicy, and when it is enough for today. Sarvam Prism only gives the label. Counting and limits are fixed rules."""
from concurrent.futures import ThreadPoolExecutor

from . import sarvam
from .contracts import Taste, TasteCheck, TasteChecks
from .errors import ApiError

QUESTIONS = {"sweet": "Is it sweet?", "spicy": "Is it really spicy?"}
SURE = 0.5  # the higher answer wins from here. Below it, the dish is neither


def label(name: str, backup: Taste) -> Taste:
    """What Prism says about a dish or a meal. The backup is the chat model's own word, so that taste never holds up a dish."""
    try:
        sure = sarvam.decide({"dish": name}, QUESTIONS)
    except ApiError:
        return backup
    top = max(sure, key=lambda taste: sure[taste])
    return top if sure[top] >= SURE else "neither"


def labels(dishes: list[tuple[str, Taste]]) -> list[Taste]:
    with ThreadPoolExecutor(3) as pool:
        return list(pool.map(lambda dish: label(*dish), dishes))


def check(profile: dict, eaten: dict[str, int], taste: Taste) -> TasteCheck:
    """What Nanban does if they have one more of these today. A limit of 3 acts on the third, not after it."""
    if taste not in profile["counted_tastes"]:
        return TasteCheck(result="ok", number=None)
    number = eaten[taste] + 1
    return TasteCheck(result=profile["taste_mode"] if number >= profile["taste_limit"] else "ok", number=number)


def checks(profile: dict, eaten: dict[str, int]) -> TasteChecks:
    return TasteChecks(sweet=check(profile, eaten, "sweet"), spicy=check(profile, eaten, "spicy"))
