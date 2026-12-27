"""Samayalkaara Nanban API: sample version.

Every endpoint returns sample data, so the screens can be built before the real logic exists.
Replace one function body at a time. Keep the request and response models as they are.

Every /v1 address needs a genuine Supabase login. See auth.py.
"""
import logging
import os
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, FastAPI, File, Form, Path, Query, Request, Response, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from httpx import TransportError
from postgrest import APIError
from starlette.concurrency import run_in_threadpool
from starlette.exceptions import HTTPException as StarletteHTTPException

from . import ask, budget, dishes, ingredients, kitchen, meals, sample_kitchen, samples as s, sarvam, spoken
from .auth import current_user
from .calories import estimate_kcal
from .contracts import (
    Answer, Basic, Budget, CookRequest, Dish, DishChanges, DraftList, ErrorResponse, Item, ItemChanges, ItemList, Kitchen,
    KnownGroceries, Language, MealSaved, OutsideFood, OutsideFoodRequest, OutsideGuess, Profile, ProfileInput, SampleKitchen, SaveItems, SuggestRequest, Suggestions, ThrownItem,
    Today, Transcript,
)
from .database import Database, SignedIn
from .errors import ApiError

log = logging.getLogger("uvicorn.error")

MAX_AUDIO = 2_000_000   # bytes. About 25 seconds of phone audio is far smaller
MAX_PHOTO = 2_000_000   # bytes per photo. Two photos stay under Vercel's 4.5 MB request limit


def error_body(code: str, message: str, field: str | None = None) -> dict:
    return {"error": {"code": code, "message": message, "field": field}}


async def read_upload(file: UploadFile, limit: int, field: str) -> bytes:
    data = await file.read(limit + 1)
    if len(data) > limit:
        raise ApiError(413, "file_too_large", "That file is too big. Try a shorter clip or a smaller photo.", field)
    if not data:
        raise ApiError(422, "bad_request", "That file is empty. Please try again.", field)
    return data


def errors(*codes: int) -> dict:
    text = {404: "Not found", 409: "Not possible right now", 413: "File too large",
            502: "The AI failed after one retry", 503: "Sarvam is busy or out of credits, or the sign-in can't be checked"}
    return {c: {"model": ErrorResponse, "description": text[c]} for c in codes}


AI = (502, 503)
ItemId = Annotated[UUID, Path(description="The item's ID")]
DishId = Annotated[UUID, Path(description="The dish's ID")]
Audio = Annotated[UploadFile, File(description="One recording, up to 25 seconds")]

app = FastAPI(
    title="Samayalkaara Nanban API", version="0.1.0",
    description="Quantities are in g, ml or piece. Money is in rupees. Dates follow India time. Null means unknown, never zero.",
)
app.add_middleware(
    CORSMiddleware, allow_origins=os.getenv("FRONTEND_ORIGINS", "http://localhost:5173").split(","),
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"], allow_headers=["Authorization", "Content-Type"],
)
api = APIRouter(prefix="/v1", dependencies=[Depends(current_user)], responses={
    401: {"model": ErrorResponse, "description": "Not signed in"},
    422: {"model": ErrorResponse, "description": "Something in the request is wrong"},
    503: {"model": ErrorResponse, "description": "The sign-in can't be checked right now"},
})


@app.exception_handler(ApiError)
async def on_api_error(_: Request, e: ApiError):
    return JSONResponse(error_body(e.code, e.message, e.field), e.status)


@app.exception_handler(RequestValidationError)
async def on_bad_input(_: Request, e: RequestValidationError):
    where = ".".join(str(p) for p in e.errors()[0]["loc"][1:]) or None
    return JSONResponse(error_body("bad_request", "Something is missing or not right. Please check it.", where), 422)


@app.exception_handler(StarletteHTTPException)
async def on_http_error(_: Request, e: StarletteHTTPException):
    code = "not_found" if e.status_code == 404 else "bad_request"
    return JSONResponse(error_body(code, "We couldn't find that." if e.status_code == 404 else "That didn't work."), e.status_code)


@app.exception_handler(TransportError)
@app.exception_handler(APIError)
async def on_database_error(_: Request, e: TransportError | APIError):
    # Only the code: the full message can hold a person's details
    log.error("Database problem: %s %s", type(e).__name__, getattr(e, "code", ""))
    return JSONResponse(error_body("app_busy", "Nanban can't reach the kitchen shelf right now. Please try again in a minute."), 503)


@app.exception_handler(Exception)
async def on_crash(_: Request, __: Exception):
    return JSONResponse(error_body("server_error", "Something went wrong on our side. Please try again."), 500)


@app.get("/health", tags=["App"], operation_id="health")
def health() -> dict[str, str]:
    """Is the server up? Needs no sign-in."""
    return {"status": "ok"}


# ---------- Profile ----------
@api.get("/profile", tags=["Profile"], operation_id="getProfile", responses=errors(404))
def get_profile(database: Database) -> Profile:
    """404 with profile_missing means: show the sign-up questions."""
    rows = database.from_("profiles").select("*").execute().data
    if not rows:
        raise ApiError(404, "profile_missing", "Tell Nanban about yourself first.")
    return profile_from_row(rows[0])


@api.put("/profile", tags=["Profile"], operation_id="saveProfile")
def save_profile(body: ProfileInput, database: Database, user: SignedIn) -> Profile:
    """Create or replace the profile. An empty maintenance_kcal uses the app's estimate."""
    row = {**body.model_dump(), "user_id": str(user.id), "maintenance_kcal": body.maintenance_kcal or estimate_kcal(body)}
    return profile_from_row(database.from_("profiles").upsert(row).execute().data[0])


def profile_from_row(row: dict) -> Profile:
    answers = ProfileInput(**{name: row[name] for name in ProfileInput.model_fields})
    return Profile(**answers.model_dump(), estimated_kcal=estimate_kcal(answers))


@api.delete("/account", tags=["Profile"], operation_id="deleteAccount", status_code=204)
def delete_account(database: Database) -> None:
    """Delete the account and everything in it. Cannot be undone, so ask the user first."""
    database.rpc("delete_my_account", {}).execute()  # takes no ID, so nobody can name another account


@api.get("/sample-kitchen", tags=["Kitchen"], operation_id="getSampleKitchen")
def get_sample_kitchen(database: Database) -> SampleKitchen:
    return sample_kitchen.is_on(database)


@api.post("/sample-kitchen", tags=["Kitchen"], operation_id="startSampleKitchen", responses=errors(404, 409))
def start_sample_kitchen(user: SignedIn, database: Database) -> SampleKitchen:
    """Fills an empty kitchen with samples that fit the person. 409 code: kitchen_not_empty. Tapping twice is safe."""
    return sample_kitchen.start(database, user.id)


@api.delete("/sample-kitchen", tags=["Kitchen"], operation_id="clearSampleKitchen", status_code=204)
def clear_sample_kitchen(database: Database) -> None:
    """Removes the samples, and meals cooked with them. Everything the person added stays."""
    sample_kitchen.clear(database)


# ---------- Groceries ----------
@api.post("/groceries/voice", tags=["Groceries"], operation_id="readGroceryVoice", responses=errors(413, *AI))
async def read_grocery_voice(audio: Audio, database: Database) -> DraftList:
    """Turn speech into a list to check. Stores nothing. 422 with nothing_heard means: ask them to say it again."""
    sound = await read_upload(audio, MAX_AUDIO, "audio")
    return await run_in_threadpool(spoken.read_groceries, database, sound, audio.content_type or "audio/webm")


@api.post("/groceries/photo", tags=["Groceries"], operation_id="readGroceryPhoto", responses=errors(413, *AI))
async def read_grocery_photo(
    front: Annotated[UploadFile, File(description="Front of the packet, up to 2 MB")],
    back: Annotated[UploadFile | None, File(description="Back of the packet, up to 2 MB")] = None,
) -> DraftList:
    """Read one packet into a list to check. Stores nothing."""
    await read_upload(front, MAX_PHOTO, "front")
    if back:
        await read_upload(back, MAX_PHOTO, "back")
    return s.PHOTO_DRAFT


@api.get("/ingredients", tags=["Groceries"], operation_id="getKnownGroceries")
def get_known_groceries(database: Database) -> KnownGroceries:
    """Common groceries with their names, category, unit and approximate shelf life."""
    return KnownGroceries(groceries=ingredients.known_groceries(database))


@api.get("/items", tags=["Kitchen"], operation_id="getKitchen")
def get_kitchen(database: Database) -> Kitchen:
    """Everything in stock, in three groups."""
    return kitchen.load_kitchen(database)


@api.post("/items", tags=["Kitchen"], operation_id="saveItems", status_code=201)
def save_items(body: SaveItems, database: Database, user: SignedIn) -> ItemList:
    """Save the checked list. Sending the same item id again changes nothing."""
    return ItemList(items=kitchen.save(database, user.id, body.items))


@api.patch("/items/{item_id}", tags=["Kitchen"], operation_id="editItem", responses=errors(404, 409))
def edit_item(item_id: ItemId, body: ItemChanges, database: Database) -> Item:
    return kitchen.edit(database, item_id, body)


@api.post("/items/{item_id}/finish", tags=["Kitchen"], operation_id="finishItem", responses=errors(404, 409))
def finish_item(item_id: ItemId, database: Database) -> Item:
    """Used up without cooking a dish in the app. It stays in the spending history and isn't waste."""
    return kitchen.finish(database, item_id)


@api.post("/items/{item_id}/throw", tags=["Kitchen"], operation_id="throwItem", responses=errors(404, 409))
def throw_item(item_id: ItemId, database: Database) -> ThrownItem:
    """Mark what is left as thrown away. It stays in the spending history."""
    return kitchen.throw(database, item_id)


@api.delete("/items/{item_id}", tags=["Kitchen"], operation_id="deleteItem", status_code=204, responses=errors(404, 409))
def delete_item(item_id: ItemId, database: Database) -> None:
    """Only for items added by mistake. 409 item_in_use if a meal has used it."""
    kitchen.delete(database, item_id)


@api.post("/basics/{ingredient_id}/finish", tags=["Kitchen"], operation_id="finishBasic", responses=errors(404))
def finish_basic(ingredient_id: int, database: Database, user: SignedIn) -> Basic:
    """A kitchen basic ran out. Dishes stop assuming it, until it is bought again."""
    return kitchen.set_basic(database, user.id, ingredient_id, at_home=False)


@api.post("/basics/{ingredient_id}/have", tags=["Kitchen"], operation_id="haveBasic", responses=errors(404))
def have_basic(ingredient_id: int, database: Database, user: SignedIn) -> Basic:
    """It is at home after all. To buy one, save it as an item, so its price counts."""
    return kitchen.set_basic(database, user.id, ingredient_id, at_home=True)


# ---------- Dishes ----------
@api.post("/dishes/suggest", tags=["Cook"], operation_id="suggestDishes", responses=errors(404, *AI))
def suggest_dishes(body: SuggestRequest, database: Database, user: SignedIn) -> Suggestions:
    """Up to three dishes that pass the expiry, allergy, diet and stock checks."""
    return dishes.suggest(database, user.id, body)


@api.get("/dishes/{dish_id}", tags=["Cook"], operation_id="getDish", responses=errors(404))
def get_dish(dish_id: DishId, database: Database) -> Dish:
    """A saved dish, with stock, diet and allergies checked again for now. Its steps are translated the first time."""
    return dishes.get(database, dish_id)


@api.patch("/dishes/{dish_id}", tags=["Cook"], operation_id="correctDish", responses=errors(404))
def correct_dish(dish_id: DishId, body: DishChanges, database: Database) -> Dish:
    """The person says whether it is sweet, spicy or neither."""
    return dishes.correct_taste(database, dish_id, body.taste)


@api.get("/dishes/{dish_id}/steps/{step}/audio", tags=["Cook"], operation_id="getStepAudio", response_class=Response,
         responses={200: {"content": {"audio/mpeg": {"schema": {"type": "string", "format": "binary"}}}, "description": "The step, spoken"},
                    **errors(404, *AI)})
def get_step_audio(
    dish_id: DishId, step: Annotated[int, Path(ge=1, le=30)], database: Database,
    language: Annotated[Language, Query(description="The dish's language, as the screen shows it")] = "en-IN",
):
    """One step read aloud. Kept on the phone for a day, so Repeat is free."""
    return Response(ask.step_sound(database, dish_id, step, language), media_type="audio/mpeg", headers={"Cache-Control": "private, max-age=86400"})


@api.post("/dishes/{dish_id}/ask", tags=["Cook"], operation_id="askWhileCooking", responses=errors(404, 413, *AI))
async def ask_while_cooking(
    dish_id: DishId, database: Database, step: Annotated[int, Form(ge=1, le=30)],
    audio: Annotated[UploadFile | None, File(description="A command or a question, up to 25 seconds")] = None,
    text: Annotated[str | None, Form(max_length=300, description="Or a typed one")] = None,
) -> Answer:
    """'Next', 'repeat', 'stop', or a free question, such as 'I don't have curry leaves'. Send audio or text, not both. Stores nothing."""
    if (audio is None) == (text is None):
        raise ApiError(422, "bad_request", "Send either a recording or a typed question.", "audio")
    sound = (await read_upload(audio, MAX_AUDIO, "audio"), audio.content_type or "audio/webm") if audio else None
    return await run_in_threadpool(ask.ask, database, dish_id, step, sound, text)


@api.post("/voice/text", tags=["App"], operation_id="voiceToText", responses=errors(413, *AI))
async def voice_to_text(audio: Audio) -> Transcript:
    """Speech to plain text, for a dish wish or outside food. Stores nothing."""
    sound = await read_upload(audio, MAX_AUDIO, "audio")
    return Transcript(text=await run_in_threadpool(sarvam.speech_to_text, sound, audio.content_type or "audio/webm"))


# ---------- Meals ----------
@api.post("/meals/cook", tags=["Meals"], operation_id="cookDish", status_code=201, responses=errors(404, 409))
def cook_dish(body: CookRequest, database: Database) -> MealSaved:
    """'I cooked this'. The meal, the stock and the things bought change together, or not at all.
    409 codes: item_not_in_stock, item_expired, not_enough_stock, taste_blocked."""
    return meals.cook(database, body)


@api.post("/meals/outside/guess", tags=["Meals"], operation_id="guessOutsideFood", responses=errors(*AI))
def guess_outside_food(body: OutsideFood) -> OutsideGuess:
    """The AI's guess for food eaten outside, for the user to check. Stores nothing."""
    return meals.guess(body.name)


@api.post("/meals/outside", tags=["Meals"], operation_id="addOutsideFood", status_code=201, responses=errors(404))
def add_outside_food(body: OutsideFoodRequest, database: Database, user: SignedIn) -> MealSaved:
    """Food eaten outside, after the user has checked it."""
    return meals.add_outside(database, user.id, body)


@api.delete("/meals/{meal_id}", tags=["Meals"], operation_id="undoMeal", responses=errors(404, 409))
def undo_meal(meal_id: Annotated[UUID, Path(description="The meal's ID")], database: Database) -> Today:
    """Undo one of today's meals and put its food back. 409 codes: meal_too_old, item_thrown. Tapping twice is safe."""
    return meals.undo(database, meal_id)


@api.get("/today", tags=["Meals"], operation_id="getToday", responses=errors(404))
def get_today(database: Database) -> Today:
    return meals.today(database)


# ---------- Budget ----------
@api.get("/budget", tags=["Budget"], operation_id="getBudget")
def get_budget(database: Database, month: Annotated[str | None, Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$", description="Such as 2026-12. Empty means this month")] = None) -> Budget:
    """All sums come from what was saved. 422 for a month that hasn't come yet."""
    return budget.load(database, month)


app.include_router(api)
