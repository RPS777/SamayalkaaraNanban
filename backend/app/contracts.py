"""Samayalkaara Nanban API contracts: the shape of every request and response.

FastAPI turns these models into the OpenAPI file, so change the contract here and nowhere else.
Quantities are in g, ml or piece. Money is in rupees. Dates follow India time.
A value of null means "unknown", never zero.
"""
from datetime import date, datetime
from typing import Annotated, Literal
from uuid import UUID

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints

Unit = Literal["g", "ml", "piece"]
Category = Literal["vegetables", "fruits", "dairy_eggs", "grains_dal", "meat_fish", "snacks", "spices_oils", "other"]
Taste = Literal["sweet", "spicy", "neither"]
Diet = Literal["veg", "egg", "non_veg"]
AddedBy = Literal["voice", "photo", "typed"]
NutritionTag = Literal["from_label", "calculated", "ai_estimate", "not_available"]
# The 11 languages Sarvam can both understand and speak
Language = Literal["en-IN", "ta-IN", "hi-IN", "bn-IN", "gu-IN", "kn-IN", "ml-IN", "mr-IN", "od-IN", "pa-IN", "te-IN"]
# What Nanban, the character, speaks. Tanglish is Tamil mixed with English, shown in English letters. Add Hindi once a reader has checked it
TalkLanguage = Literal["en-IN", "ta-IN", "tanglish"]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]


def tidy(words: list[str]) -> list[str]:
    """Small letters and no repeats, so 'Peanuts' and 'peanuts' always match."""
    return list(dict.fromkeys(w.lower() for w in words))


Words = Annotated[list[Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]], Field(max_length=30), AfterValidator(tidy)]
CountedTastes = Annotated[list[Literal["sweet", "spicy"]], Field(min_length=1, max_length=2), AfterValidator(tidy)]
# The limits match what the database can hold
Positive = Annotated[float, Field(ge=0.01, le=999_999)]
NotNegative = Annotated[float, Field(ge=0, le=999_999)]


class Model(BaseModel):
    model_config = ConfigDict(extra="forbid")


# ---------- Errors ----------
class ErrorDetail(Model):
    code: Literal[
        "not_signed_in", "not_found", "bad_request", "profile_missing",
        "item_not_in_stock", "item_expired", "not_enough_stock", "item_in_use", "item_thrown", "meal_too_old", "taste_blocked", "kitchen_not_empty",
        "file_too_large", "nothing_heard", "photo_unclear",
        "app_busy", "ai_failed", "server_error",
    ]
    message: str = Field(description="Friendly text, safe to show to the user")
    field: str | None = Field(None, description="The input that caused it, if there is one")


class ErrorResponse(Model):
    error: ErrorDetail


# ---------- Nutrition ----------
class Nutrition(Model):
    """Either every number is present, or the tag is not_available and all are null."""
    kcal: NotNegative | None
    protein_g: NotNegative | None
    carbs_g: NotNegative | None
    fat_g: NotNegative | None
    fibre_g: NotNegative | None
    tag: NutritionTag


class LabelNutrition(Model):
    kcal: NotNegative
    protein_g: NotNegative
    carbs_g: NotNegative
    fat_g: NotNegative
    fibre_g: NotNegative | None = None


# ---------- Profile ----------
PersonName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=60)]
BirthYear = Annotated[int, Field(ge=1920, le=2008, description="The app is for adults, 18 and over")]
Sex = Annotated[Literal["male", "female"], Field(description="Used only by the calorie formula")]
Height = Annotated[float, Field(ge=100, le=250)]
Weight = Annotated[float, Field(ge=30, le=300)]
Activity = Literal["low", "light", "moderate", "high"]


class ProfileInput(Model):
    name: PersonName
    birth_year: BirthYear
    sex: Sex
    height_cm: Height
    weight_kg: Weight
    activity: Activity
    maintenance_kcal: int | None = Field(None, ge=1000, le=6000, description="Leave empty to use the app's estimate")
    diet: Diet
    allergies: Words = []
    avoid_foods: Words = []
    favourite_tastes: Words = []
    language: Language = Field("en-IN", description="The words on the screens")
    nanban_language: TalkLanguage = Field("en-IN", description="What Nanban speaks")
    nanban_on: bool = Field(True, description="Show Nanban on every screen. Meeting him and Cook with me always have him")
    counted_tastes: CountedTastes = ["sweet", "spicy"]
    taste_mode: Literal["nudge", "block"] = "nudge"
    taste_limit: int = Field(3, ge=1, le=10, description="3 means Nanban acts on the third dish. Sweet and spicy are counted apart")
    usual_meal_price: NotNegative | None = Field(None, description="Not used. Money saved was dropped")
    monthly_budget: Positive | None = Field(None, description="Optional. Turns on the budget warning")
    analytics_opt_out: bool = False


class Profile(ProfileInput):
    maintenance_kcal: int
    estimated_kcal: int = Field(description="What the formula gives, so the user can go back to it")


# ---------- Meeting Nanban ----------
TalkField = Literal["name", "diet", "allergies", "avoid_foods", "favourite_tastes", "birth_year", "sex", "height_cm", "weight_kg", "activity"]


class ProfileDraft(Model):
    """The answers so far. Null means not answered yet. An empty list means none."""
    name: PersonName | None = None
    diet: Diet | None = None
    allergies: Words | None = None
    avoid_foods: Words | None = None
    favourite_tastes: Words | None = None
    birth_year: BirthYear | None = None
    sex: Sex | None = None
    height_cm: Height | None = None
    weight_kg: Weight | None = None
    activity: Activity | None = None


class TalkState(Model):
    """Where the conversation is. The phone keeps it and sends it back each time. The server stores nothing."""
    language: TalkLanguage | None = Field(None, description="Null until they have chosen one")
    answers: ProfileDraft = ProfileDraft()
    asking: Literal["language", "review"] | TalkField = Field("language", description="Review means that everything is answered, and he asks whether to save")
    confirming: Words | None = Field(None, description="The allergies he heard, until the person says yes. An empty list means none")
    said_none: bool = Field(False, description="They said they have no allergies, but not yes to it. Saying it again is enough")
    missed: int = Field(0, ge=0, le=99, description="How many times in a row he didn't understand")


class TalkTurn(Model):
    """What the person did. Only one of the fields after state. None of them: say the question again."""
    state: TalkState | None = Field(None, description="Leave empty to start")
    audio: str | None = Field(None, max_length=2_700_000, description="One recording, up to 25 seconds, as base64")
    audio_type: str = Field("audio/webm", max_length=100)
    tapped: ProfileDraft | None = Field(None, description="An answer given with a button or typed. Needs no AI")
    language: TalkLanguage | None = None
    yes: bool | None = Field(None, description="The buttons under his question about allergies")
    change: TalkField | None = Field(None, description="Ask this one again")
    nobody: bool = Field(False, description="He listened, and nobody spoke")
    quiet: bool = Field(False, description="They tap and type, so nothing is read aloud and nothing goes to Sarvam")


class TalkReply(Model):
    state: TalkState
    heard: str | None = Field(None, description="What the person said")
    say: str = Field(description="What Nanban says, to show")
    sound: str | None = Field(None, description="The same, read aloud: MP3 as base64. Null if the voice failed")
    save: bool = Field(False, description="They agreed to everything, so save the profile now")


# ---------- Groceries ----------
class DraftItem(Model):
    """One line of the check-and-save list. Nothing is stored yet."""
    name: Name | None
    category: Category = "other"
    unit: Unit | None
    unit_label: str | None = Field(None, description="What to show, such as bunch or loaf")
    quantity: Positive | None
    price: NotNegative | None
    expires_on: date | None
    expiry_is_approx: bool = False
    allergens: list[str] | None = Field(None, description="Empty list means none. Null means unknown")
    label_per_100g: LabelNutrition | None = None
    check_fields: list[Literal["name", "quantity", "unit", "price", "expires_on", "allergens", "label_per_100g"]] = Field(
        [], description="Missing or unclear fields to highlight. Never guessed silently")


class DraftList(Model):
    heard: str | None = Field(description="What the user said. Null for photos. Shown once, never stored")
    items: list[DraftItem]


class ItemInput(Model):
    id: UUID = Field(description="Made by the app, so tapping Save twice stores the item once")
    name: Name
    category: Category = "other"
    unit: Unit
    unit_label: str | None = None
    quantity: Positive
    price: NotNegative | None = None
    purchased_on: date | None = Field(None, description="Leave empty for today")
    expires_on: date | None = None
    expiry_is_approx: bool = False
    allergens: list[str] | None = None
    label_per_100g: LabelNutrition | None = None
    added_by: AddedBy


class SaveItems(Model):
    items: list[ItemInput] = Field(min_length=1, max_length=50)


class ItemChanges(Model):
    """Send only what changed."""
    name: Name | None = None
    category: Category | None = None
    quantity_left: Positive | None = None
    price: NotNegative | None = None
    expires_on: date | None = None
    expiry_is_approx: bool | None = None
    allergens: list[str] | None = None


class Item(Model):
    id: UUID
    ingredient_id: int | None = Field(description="The known grocery it is, or null. The app shows that grocery's name in the user's language")
    name: str = Field(description="As it was saved")
    category: Category
    unit: Unit
    unit_label: str | None
    quantity_bought: float
    quantity_left: float
    price: float | None
    purchased_on: date
    expires_on: date | None
    expiry_is_approx: bool
    allergens: list[str] | None
    status: Literal["in_stock", "used", "thrown"]
    group: Literal["expired", "use_soon", "fresh"] | None = Field(description="Null once used or thrown")


class Basic(Model):
    """A kitchen basic, such as salt. It is never measured: it is at home, or it isn't."""
    ingredient_id: int
    name: str = Field(description="In English. The app shows the grocery's name in the user's language")
    at_home: bool = Field(description="Assumed, until the user says it is finished or its date passes")
    expired: bool = Field(description="Not at home because its date has passed")
    item: Item | None = Field(description="The last one bought, if the user added one. Its price counts in the budget")


class Kitchen(Model):
    expired: list[Item]
    use_soon: list[Item] = Field(description="Today to 3 days ahead, and items with no date")
    fresh: list[Item]
    basics: list[Basic] = Field(description="Kept apart from the main groceries")


class SampleKitchen(Model):
    is_on: bool = Field(description="True while any sample is left. Every screen then says so")


class ItemList(Model):
    items: list[Item]


class KnownGrocery(Model):
    """A common grocery, so the app can fill in its details."""
    id: int = Field(description="Never changes. A saved item's ingredient_id points to it")
    name: str = Field(description="In English")
    names: dict[Language, str] = Field(description="Its name in other languages. Show a language only once its screens are offered")
    other_names: list[str] = Field(description="Tamil, Hindi and other names, in English letters")
    category: Category
    unit: Unit
    unit_label: str | None = Field(None, description="Such as bunch or loaf")
    is_basic: bool = Field(description="A kitchen basic. Saved with the basics, not the main groceries")
    shelf_life_days: int = Field(description="About how long it keeps. Always shown as approximate")


class KnownGroceries(Model):
    groceries: list[KnownGrocery]


class ThrownItem(Model):
    item: Item
    wasted: float | None = Field(description="Value of what was left, in rupees. Null if the price is unknown")


# ---------- Dishes ----------
class SuggestRequest(Model):
    wish: Annotated[str, Field(max_length=300)] | None = Field(None, description="Such as 'something spicy and quick'")
    only_in_stock: bool = Field(False, description="True after the user says no to buying something")
    must_use_item_ids: list[UUID] = Field([], max_length=5, description="Such as the dabba cup the user tapped")
    skip_taste: Literal["sweet", "spicy"] | None = Field(None, description="When there was enough of it today")
    skip_dish_ids: list[UUID] = Field([], max_length=30, description="Dishes already shown, for 'Something else'")


class DishIngredient(Model):
    name: str = Field(description="In the user's language, if it is a known grocery")
    ingredient_id: int | None = Field(None, description="The known grocery it is, or null")
    grams: Positive = Field(description="Raw or dry")
    pieces: float | None = Field(None, description="About how many, such as 2 tomatoes. Null when it isn't counted")
    ml: float | None = Field(None, description="About how much, for something that is poured")
    teaspoons: float | None = Field(None, description="About how many, for spices and oils. 0 means a pinch")
    status: Literal["in_stock", "staple", "to_buy"]
    item_id: UUID | None = Field(None, description="The stock item to use. Null for staples and things to buy")
    quantity: Positive | None = Field(None, description="How much to take from that item, in the item's own unit")
    unit: Unit | None = Field(None, description="The item's own unit")
    unit_label: str | None = None
    quantity_left: float | None = Field(None, description="All there is of that item")
    about_price: float | None = Field(None, description="Rough price in rupees, only for to_buy. From what the user paid last time, or null")
    why_buy: Literal["not_at_home", "not_enough", "expired", "no_date", "unknown_amount"] | None = Field(None, description="Only for to_buy. no_date: meat or fish without a date is never used")
    grams_at_home: float | None = Field(None, description="Only when why_buy is not_enough")


class TasteCheck(Model):
    """What Nanban does if this is eaten now. The app has the words."""
    result: Literal["ok", "nudge", "block"]
    number: int | None = Field(description="It would be this many of its taste today. Null if that taste isn't counted")


class TasteChecks(Model):
    """For the next sweet dish, and for the next spicy one."""
    sweet: TasteCheck
    spicy: TasteCheck


class DishChanges(Model):
    taste: Taste = Field(description="The person's own word for it. Kept for this dish, and only for them")


class DishNote(Model):
    """Something to say with a dish. The app has the words for each kind."""
    kind: Literal["check_first", "over_calories", "oil_allergy", "unchecked_allergy", "check_labels"]
    about: list[str] = Field([], description="The foods or allergies it is about")


class Dish(Model):
    id: UUID
    name: str
    language: Language
    servings: int
    minutes: int
    taste: Taste
    ingredients: list[DishIngredient]
    steps: list[str]
    per_serving: Nutrition
    taste_check: TasteCheck
    step_minutes: list[list[int]] = Field([], description="For each step, the times it names, for the timer. Read by our code from the English text")
    notes: list[DishNote] = []


class LeftOut(Model):
    """Something in the kitchen that can't be weighed, such as a packet of milk."""
    name: str
    add_as: Literal["g", "ml"] = Field(description="The unit to add it again in")


class WishResult(Model):
    """What we understood from the wish, and what came of it. The app explains it in words."""
    dish: str | None = Field(None, description="The dish they named, in their own words. Null if they only named a taste")
    taste: Taste = Field("neither", description="The taste every dish has, because they asked for it")
    result: Literal["ready", "needs_shopping", "not_for_you", "not_found"] = Field(description="not_for_you: it goes against their diet, allergies or foods to avoid")


class Suggestions(Model):
    outcome: Literal["dishes", "empty_kitchen", "nothing_possible"] = Field(description="The app has the words for each")
    dishes: list[Dish] = Field(max_length=3, description="Empty when nothing is possible")
    shopping_list: list[str] = Field(description="A very short list, only when dishes is empty")
    basics: list[Basic] = Field(description="The kitchen basics this person can have. 'Missing something?' opens this list")
    left_out: list[LeftOut] = Field([], description="Not used, because we don't know how much there is")
    wish: WishResult | None = Field(None, description="Only when they asked for a dish by name, or for something sweet or spicy")


class Answer(Model):
    heard: str | None = Field(None, description="What the user said. Null if it was typed")
    kind: Literal["next", "repeat", "stop", "answer"] = Field(description="The first three are commands, with no answer. Stop means stop talking")
    answer: str | None = None
    language: Language = Field("en-IN", description="The answer's language")
    sound: str | None = Field(None, description="The answer read aloud: MP3 as base64. Null if the voice failed")


class Transcript(Model):
    text: str


# ---------- Meals ----------
class UsedItem(Model):
    item_id: UUID
    quantity: Positive = Field(description="In the item's own unit")


class BoughtItem(Model):
    """Something bought for the dish. It joins the kitchen and the budget in the same save."""
    id: UUID = Field(description="Made by the app, for the new item")
    ingredient_id: int
    unit: Unit = "piece"
    quantity: Positive = Field(1, description="How much was bought. Ignored for a kitchen basic")
    used_grams: Positive | None = Field(None, description="How much went into the dish. Empty for the recipe's amount")
    price: NotNegative | None = None
    expires_on: date | None = None
    expiry_is_approx: bool = False


class CookRequest(Model):
    request_id: UUID = Field(description="Made by the app once per 'I cooked this', so a double tap saves one meal")
    dish_id: UUID
    servings: float = Field(1, gt=0, le=10, description="How much was eaten. 0.5 is half: half the calories, but all the food leaves the kitchen")
    used: list[UsedItem] = Field([], max_length=40, description="Filled in from the dish. The user can adjust it. Kitchen basics are never listed")
    bought: list[BoughtItem] = Field([], max_length=5, description="Things to_buy that the user did buy. What isn't here wasn't cooked")


FoodName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]


class OutsideFood(Model):
    name: FoodName = Field(description="What was eaten and how much, such as '2 samosas and tea'")


class OutsideGuess(Model):
    """The AI's guess, for the user to check. Nothing is saved."""
    kcal: float | None = Field(description="For all of it. Null if there is no believable guess")
    taste: Taste


class OutsideFoodRequest(Model):
    request_id: UUID
    name: FoodName
    kcal: Annotated[float, Field(ge=0, le=10_000)] | None = Field(None, description="For all of it. Null if unknown, never zero")
    kcal_is_estimate: bool = Field(False, description="True if it is the AI's guess, unchanged")
    taste: Taste = "neither"
    price: NotNegative | None = None


class Meal(Model):
    id: UUID
    source: Literal["cooked", "outside"]
    dish_id: UUID | None
    name: str
    taste: Taste
    servings: float
    kcal: float | None = Field(description="For the whole meal. Null if unknown")
    kcal_is_estimate: bool
    price: float | None
    eaten_at: datetime


class Today(Model):
    date: date
    kcal_eaten: float
    kcal_target: int
    kcal_left: float = Field(description="Negative when over the target")
    meals_without_kcal: int
    protein_g: float
    fibre_g: float
    sweet_count: int
    spicy_count: int
    taste_limit: int
    counted_tastes: list[Literal["sweet", "spicy"]]
    taste_checks: TasteChecks = Field(description="So that dishes already on the screen stay right after a meal")
    meals: list[Meal]


class MealSaved(Model):
    meal: Meal
    today: Today


# ---------- Budget ----------
class MonthSpend(Model):
    month: Annotated[str, Field(pattern=r"^\d{4}-\d{2}$")]
    groceries: float
    outside: float


class CategorySpend(Model):
    category: Category
    spent: float


class Budget(Model):
    """Groceries count in the month they were bought, outside food when it was eaten, and waste when it was thrown away."""
    month: str
    spent: float = Field(description="Groceries and outside food together")
    groceries: float
    outside: float
    without_price: int = Field(description="Groceries and outside meals with no price, so the real total is higher")
    wasted: float = Field(description="The part that was left of what was thrown away")
    months: list[MonthSpend] = Field(description="Up to 6, oldest first, ending with this month. Months before the first use are left out")
    categories: list[CategorySpend] = Field(description="Groceries only, largest first")
    is_new: bool = Field(description="Nothing was ever recorded")
    monthly_budget: float | None = Field(description="For groceries and outside food together. Null when the user hasn't set one")
    days_left: int | None = Field(description="In this month, counting today. Null for a past month")
    warning: Literal["near", "over"] | None = Field(description="Near is from 80%. Never for a past month")
