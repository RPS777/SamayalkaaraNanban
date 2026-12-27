"""What a person may eat, decided by fixed rules and never by AI. If unsure, the answer is no.

Every check here runs twice: before Sarvam sees the kitchen, and again on every ingredient and word it sends back.
"""
import re
from dataclasses import dataclass

from .ingredients import ALLERGY_WORDS, all_names

ALLERGENS = ("peanuts", "tree nuts", "milk", "egg", "gluten", "soy", "fish", "shellfish", "sesame", "mustard")  # the profile's own words
DIETS = {"veg": 0, "egg": 1, "non_veg": 2}  # each one may eat everything before it
PLANTS = ("vegetables", "fruits", "grains_dal")
NO_ALLERGY = {"no", "none", "nil", "nothing", "na", "no allergies", "no allergy"}

# Foods a recipe may mention that aren't on our grocery list: words, diet, allergens
OTHER_FOODS = (
    ("beef, pork, bacon, ham, sausage, lamb, turkey, duck, keema, salami, pepperoni, meat, lard, gelatin", "non_veg"),
    ("tuna, salmon, sardine, mackerel, anchovy, fish sauce", "non_veg", "fish"),
    ("oyster, oyster sauce", "non_veg", "shellfish"),
    ("mayonnaise, mayo", "egg", "egg", "soy", "mustard"),
    ("soy sauce", "veg", "soy", "gluten"),
    ("asafoetida, hing, perungayam, pasta, macaroni, bun, pav, breadcrumbs, couscous", "veg", "gluten"),  # asafoetida is often mixed with wheat
    ("peanut butter", "veg", "peanuts"),
    ("condensed milk, chocolate, margarine", "veg", "milk"),
    ("chilli, red chilli, dried red chilli, dry red chilli, rice flour, corn flour, cornflour, cornstarch, besan, gram flour, vinegar, honey, yeast, garam masala, chaat masala, "
     "curry powder, baking soda, baking powder, ketchup, tomato sauce, coconut milk, coconut oil, olive oil, palm oil, cardamom, elaichi, cinnamon, clove, bay leaf, fennel, "
     "fenugreek, methi, nutmeg, spring onion, raisin, kidney beans, rajma, broccoli, zucchini, lettuce, avocado, paprika, oregano, basil, thyme, cocoa", "veg"),
)
# "Greens" is a name for keerai, but in a recipe it can be any leaf, or just the colour
LOOSE_WORDS = {("green",)}

Words = tuple[str, ...]


def stem(word: str) -> str:
    """One form for 'chillies', 'chilli' and 'chili', so that a plural never hides a food."""
    word = {"leaves": "leaf", "loaves": "loaf"}.get(word, word)
    if word.endswith(("oes", "ches", "shes", "xes")):
        word = word[:-2]
    elif word.endswith("ies"):
        word = word[:-2]
    elif word.endswith("s") and not word.endswith("ss"):
        word = word[:-1]
    word = word[:-1] if word.endswith("ie") else word[:-1] + "i" if word.endswith("y") else word
    return {"chili": "chilli", "chile": "chilli"}.get(word, word)


def split(text: str) -> Words:
    text = text.lower().replace("'", "").replace("’", "")
    return tuple(stem(word) for word in re.findall(r"[^\s.,;:!?()\[\]{}/\\\"“”‘|&+*°–—-]+", text))


def places(words: Words, text: Words) -> list[int]:
    return [i for i in range(len(text) - len(words) + 1) if words and text[i:i + len(words)] == words]


@dataclass(frozen=True)
class Food:
    """Something that could go in a dish."""
    names: tuple[str, ...]
    category: str
    diet: str | None  # None: not on our list
    allergens: frozenset[str] | None  # empty: none. None: unknown


def food_from_row(row: dict) -> Food:
    return Food(tuple(all_names(row)), row["category"], row["diet"], None if row["allergens"] is None else frozenset(row["allergens"]))


def food_words(rows: list[dict]) -> dict[Words, list[Food]]:
    """Every food word we know, in every language, and what it can mean."""
    found: dict[Words, list[Food]] = {}

    def add(name: str, food: Food) -> None:
        found.setdefault(split(name), []).append(food)

    for row in rows:
        food = food_from_row(row)
        for name in food.names:
            add(name, food)
    for word, allergens in ALLERGY_WORDS.items():
        add(word, Food((word,), "other", "veg", frozenset(allergens)))
    for allergen in ALLERGENS:
        add(allergen, Food((allergen,), "other", {"egg": "egg", "fish": "non_veg", "shellfish": "non_veg"}.get(allergen, "veg"), frozenset([allergen])))
    for names, diet, *allergens in OTHER_FOODS:
        for name in names.split(", "):
            add(name, Food((name,), "other", diet, frozenset(allergens)))
    return found


def longest_matches(text: Words, known: dict[Words, list[Food]]) -> list[Words]:
    """The food words in a text. 'Soy sauce' is one food, not soy and then sauce."""
    longest = max(map(len, known))
    found, i = [], 0
    while i < len(text):
        size = next((n for n in range(min(longest, len(text) - i), 0, -1) if text[i:i + n] in known), 0)
        if size:
            found.append(text[i:i + size])
        i += size or 1
    return found


class Rules:
    """One person's diet, allergies and foods to avoid."""

    def __init__(self, rows: list[dict], diet: str, allergies: list[str], avoid: list[str]):
        self.diet = DIETS[diet]
        self.known = food_words(rows)
        self.allergens: set[str] = set()
        self.avoid_allergens: set[str] = set()  # the same, for a dislike that names a whole group of foods
        self.words: set[Words] = set()  # never in a name or a step
        self.unchecked: list[str] = []  # allergies we can only search for as a word
        allergies = [typed for typed in allergies if typed.strip().lower() not in NO_ALLERGY]
        self.has_allergy = bool(allergies)
        for typed in allergies:
            parts = [part for part in re.split(r"[,/&+;]|\band\b|\bor\b", typed.lower()) if split(part)]
            for part in parts:
                foods = self.find(part)
                self.allergens |= {allergen for food in foods for allergen in food.allergens or ()}
                if not foods and not any(places(split(part), name) for name in self.known):
                    self.unchecked.append(part.strip())
        for typed in avoid:
            for part in filter(split, re.split(r"[,/&+;]|\band\b|\bor\b", typed.lower())):
                self.find(part)
                self.avoid_allergens |= set(ALLERGY_WORDS.get(part.strip(), ()))  # "seafood" means fish and prawns

    def find(self, part: str) -> list[Food]:
        """The foods a typed word means. All their other names are watched for too: thakkali is also tomato."""
        text = split(part)
        self.words.add(text)
        foods = [food for words in longest_matches(text, self.known) for food in self.known[words]]
        self.words |= {split(name) for food in foods for name in food.names} - LOOSE_WORDS
        return foods

    def allows(self, food: Food) -> bool:
        names = [split(name) for name in food.names]
        allergens = food.allergens
        if food.diet is None:
            inside = [other for name in names for words in self.known if places(words, name) for other in self.known[words]]
            if self.diet < DIETS["non_veg"] and (food.category not in PLANTS or any(DIETS[other.diet or "veg"] > self.diet for other in inside)):
                return False
            if allergens is not None:
                allergens = allergens.union(*(other.allergens or () for other in inside))
        elif DIETS[food.diet] > self.diet:
            return False
        if self.has_allergy and (allergens is None or allergens & self.allergens):
            return False
        if (allergens or frozenset()) & self.avoid_allergens:
            return False
        return not any(places(words, name) for words in self.words for name in names)

    def unsafe_words(self, text: str) -> bool:
        """Does this English text name anything this person can't have, listed as an ingredient or not?"""
        said = split(text)
        if any(places(words, said) for words in self.words):
            return True
        for words, foods in self.known.items():
            if words in LOOSE_WORDS or not places(words, said):
                continue
            for food in foods:
                if DIETS[food.diet] > self.diet or (self.has_allergy and (food.allergens is None or food.allergens & self.allergens)):
                    return True
                if (food.allergens or frozenset()) & self.avoid_allergens:
                    return True
        return False


def named_foods(text: str, rows: list[dict], ingredients: list[Food]) -> list[str]:
    """Foods this English text names that aren't among the dish's ingredients."""
    known = {words: foods for words, foods in food_words(rows).items() if words not in LOOSE_WORDS}
    names = [split(name) for food in ingredients for name in food.names]
    if ("garlic",) in names:
        names.append(("clove",))  # a clove of garlic, not the spice
    return [" ".join(words) for words in longest_matches(split(text), known) if not any(places(words, name) for name in names)]


def usable_date(expires_on: str | None, category: str, today: str) -> bool:
    """The last day counts. Without a date most food is fine to check by eye, but never meat or fish."""
    return category != "meat_fish" if expires_on is None else expires_on >= today
