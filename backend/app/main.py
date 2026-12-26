"""Samayalkaara Nanban API: sample version.

Every endpoint returns sample data, so the screens can be built before the real logic exists.
Replace one function body at a time. Keep the request and response models as they are.

This version only checks that a token was sent. It does NOT check who the user is.
Do not put real user data behind it until current_user verifies the Supabase token.
"""
import os
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, FastAPI, File, Form, Path, Query, Request, Response, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from starlette.exceptions import HTTPException as StarletteHTTPException

from . import samples as s
from .contracts import (
    Answer, Budget, CookRequest, Dish, DraftList, ErrorResponse, Item, ItemChanges, ItemList, Kitchen, MealSaved,
    OutsideFoodRequest, Profile, ProfileInput, SaveItems, SuggestRequest, Suggestions, ThrownItem, Today, Transcript,
)

MAX_AUDIO = 2_000_000   # bytes. About 25 seconds of phone audio is far smaller
MAX_PHOTO = 2_000_000   # bytes per photo. Two photos stay under Vercel's 4.5 MB request limit


class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str, field: str | None = None):
        self.status, self.code, self.message, self.field = status, code, message, field


def error_body(code: str, message: str, field: str | None = None) -> dict:
    return {"error": {"code": code, "message": message, "field": field}}


bearer = HTTPBearer(auto_error=False, description="The Supabase login token")


def current_user(token: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]) -> str:
    if token is None:
        raise ApiError(401, "not_signed_in", "Please sign in again.")
    return token.credentials  # TODO: verify with Supabase, then use this same token for database calls


async def read_upload(file: UploadFile, limit: int, field: str) -> bytes:
    data = await file.read(limit + 1)
    if len(data) > limit:
        raise ApiError(413, "file_too_large", "That file is too big. Try a shorter clip or a smaller photo.", field)
    if not data:
        raise ApiError(422, "bad_request", "That file is empty. Please try again.", field)
    return data


def errors(*codes: int) -> dict:
    text = {404: "Not found", 409: "Not possible right now", 413: "File too large",
            502: "The AI failed after one retry", 503: "Sarvam is busy or out of credits"}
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


@app.exception_handler(Exception)
async def on_crash(_: Request, __: Exception):
    return JSONResponse(error_body("server_error", "Something went wrong on our side. Please try again."), 500)


@app.get("/health", tags=["App"], operation_id="health")
def health() -> dict[str, str]:
    """Is the server up? Needs no sign-in."""
    return {"status": "ok"}


# ---------- Profile ----------
@api.get("/profile", tags=["Profile"], operation_id="getProfile", responses=errors(404))
def get_profile() -> Profile:
    """404 with profile_missing means: show the sign-up questions."""
    return s.PROFILE


@api.put("/profile", tags=["Profile"], operation_id="saveProfile")
def save_profile(body: ProfileInput) -> Profile:
    """Create or replace the profile. An empty maintenance_kcal uses the app's estimate."""
    return Profile(**{**body.model_dump(), "maintenance_kcal": body.maintenance_kcal or 2250, "estimated_kcal": 2250})


@api.delete("/account", tags=["Profile"], operation_id="deleteAccount", status_code=204)
def delete_account() -> None:
    """Delete the account and everything in it. Cannot be undone, so ask the user first."""


# ---------- Groceries ----------
@api.post("/groceries/voice", tags=["Groceries"], operation_id="readGroceryVoice", responses=errors(413, *AI))
async def read_grocery_voice(audio: Audio) -> DraftList:
    """Turn speech into a list to check. Stores nothing."""
    await read_upload(audio, MAX_AUDIO, "audio")
    return s.VOICE_DRAFT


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


@api.get("/items", tags=["Kitchen"], operation_id="getKitchen")
def get_kitchen() -> Kitchen:
    """Everything in stock, in three groups."""
    return s.KITCHEN


@api.post("/items", tags=["Kitchen"], operation_id="saveItems", status_code=201)
def save_items(body: SaveItems) -> ItemList:
    """Save the checked list. Sending the same item id again changes nothing."""
    return ItemList(items=[s.item_from_input(i) for i in body.items])


@api.patch("/items/{item_id}", tags=["Kitchen"], operation_id="editItem", responses=errors(404))
def edit_item(item_id: ItemId, body: ItemChanges) -> Item:
    return s.CURD.model_copy(update={"id": item_id, **body.model_dump(exclude_unset=True)})


@api.post("/items/{item_id}/throw", tags=["Kitchen"], operation_id="throwItem", responses=errors(404, 409))
def throw_item(item_id: ItemId) -> ThrownItem:
    """Mark what is left as thrown away. It stays in the spending history."""
    return ThrownItem(item=s.BREAD.model_copy(update={"id": item_id, "status": "thrown", "group": None}), wasted=35)


@api.delete("/items/{item_id}", tags=["Kitchen"], operation_id="deleteItem", status_code=204, responses=errors(404, 409))
def delete_item(item_id: ItemId) -> None:
    """Only for items added by mistake. 409 item_in_use if a meal has used it."""


# ---------- Dishes ----------
@api.post("/dishes/suggest", tags=["Cook"], operation_id="suggestDishes", responses=errors(404, *AI))
def suggest_dishes(body: SuggestRequest) -> Suggestions:
    """Up to three dishes that pass the expiry, allergy, diet and stock checks."""
    if body.only_in_stock:
        return s.SUGGESTIONS.model_copy(update={"dishes": [d for d in s.SUGGESTIONS.dishes if all(i.status != "to_buy" for i in d.ingredients)]})
    return s.SUGGESTIONS


@api.get("/dishes/{dish_id}", tags=["Cook"], operation_id="getDish", responses=errors(404))
def get_dish(dish_id: DishId) -> Dish:
    """A saved dish, with stock and taste checked again for now."""
    for d in s.SUGGESTIONS.dishes:
        if d.id == dish_id:
            return d
    raise ApiError(404, "not_found", "We couldn't find that dish.")


@api.get("/dishes/{dish_id}/steps/{step}/audio", tags=["Cook"], operation_id="getStepAudio", response_class=Response,
         responses={200: {"content": {"audio/wav": {"schema": {"type": "string", "format": "binary"}}}, "description": "The step, spoken"},
                    **errors(404, *AI)})
def get_step_audio(dish_id: DishId, step: Annotated[int, Path(ge=1, le=30)]):
    """One step read aloud in the dish's language. Keep it on the phone, so Repeat is free."""
    if step > len(get_dish(dish_id).steps):
        raise ApiError(404, "not_found", "That step doesn't exist.")
    return Response(s.beep(), media_type="audio/wav", headers={"Cache-Control": "private, max-age=86400"})


@api.post("/dishes/{dish_id}/ask", tags=["Cook"], operation_id="askWhileCooking", responses=errors(404, 413, *AI))
async def ask_while_cooking(
    dish_id: DishId, step: Annotated[int, Form(ge=1, le=30)],
    audio: Annotated[UploadFile | None, File(description="A spoken question, up to 25 seconds")] = None,
    text: Annotated[str | None, Form(max_length=300, description="Or a typed one")] = None,
) -> Answer:
    """A free question, such as 'I don't have curry leaves'. Send audio or text, not both."""
    if (audio is None) == (text is None):
        raise ApiError(422, "bad_request", "Send either a recording or a typed question.", "audio")
    if audio:
        await read_upload(audio, MAX_AUDIO, "audio")
    return Answer(heard=None if text else "I don't have coriander. What now?", answer="No problem, machan. Skip it, or add a little chopped onion on top.")


@api.post("/voice/text", tags=["App"], operation_id="voiceToText", responses=errors(413, *AI))
async def voice_to_text(audio: Audio) -> Transcript:
    """Speech to plain text, for a dish wish or outside food. Stores nothing."""
    await read_upload(audio, MAX_AUDIO, "audio")
    return Transcript(text="Something spicy and quick")


# ---------- Meals ----------
@api.post("/meals/cook", tags=["Meals"], operation_id="cookDish", status_code=201, responses=errors(404, 409))
def cook_dish(body: CookRequest) -> MealSaved:
    """'I cooked this'. Stock and the meal change together, or not at all.
    409 codes: item_not_in_stock, item_expired, not_enough_stock, taste_blocked."""
    return s.cooked(body)


@api.post("/meals/outside", tags=["Meals"], operation_id="addOutsideFood", status_code=201, responses=errors(*AI))
def add_outside_food(body: OutsideFoodRequest) -> MealSaved:
    """Food eaten outside. If kcal or taste is empty, the AI estimates it."""
    return s.outside(body)


@api.get("/today", tags=["Meals"], operation_id="getToday", responses=errors(404))
def get_today() -> Today:
    return s.TODAY


# ---------- Budget ----------
@api.get("/budget", tags=["Budget"], operation_id="getBudget")
def get_budget(month: Annotated[str | None, Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$", description="Such as 2026-12. Empty means this month")] = None) -> Budget:
    return s.BUDGET.model_copy(update={"month": month or s.BUDGET.month})


app.include_router(api)
