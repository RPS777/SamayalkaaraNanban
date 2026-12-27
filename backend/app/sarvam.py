"""The only file that talks to Sarvam AI. The key, and what people say, never go in the log."""
import base64
import binascii
import logging
import os
from typing import TypeVar

import httpx
from pydantic import BaseModel, ValidationError

from .errors import ApiError

log = logging.getLogger("uvicorn.error")
connection = httpx.Client(base_url="https://api.sarvam.ai", timeout=httpx.Timeout(20, connect=5))
Answer = TypeVar("Answer", bound=BaseModel)

# Nanban's voice. Each v4 voice speaks one language. To change one, change it here
VOICES = {"en-IN": "shubh_en_narration_gentle", "ta-IN": "vijay_ta_narration"}

NOTHING_HEARD = ApiError(422, "nothing_heard", "I couldn't make that out. Try again, a little closer to the phone. Or type it.")


def busy() -> ApiError:
    return ApiError(503, "app_busy", "Nanban's ears are busy right now. Please try again in a minute, or type it.")


def failed() -> ApiError:
    return ApiError(502, "ai_failed", "Nanban got confused by that. Please try again, or type it.")


class Refused(Exception):
    """Sarvam says the request itself is wrong, such as a sound it can't read."""


def post(path: str, **request) -> dict:
    """One request. A hiccup on Sarvam's side gets one more try. Being slow, busy or out of credits doesn't."""
    key = os.getenv("SARVAM_API_KEY", "").strip()
    if not key:
        log.error("SARVAM_API_KEY is missing. Add it to backend/.env")
        raise busy()
    for last_try in (False, True):
        try:
            r = connection.post(path, headers={"api-subscription-key": key}, **request)
        except httpx.TransportError as e:
            log.error("Sarvam %s: %s", path, type(e).__name__)
            raise busy() from None
        if r.is_success:
            try:
                return r.json()
            except ValueError:
                raise failed() from None
        log.error("Sarvam %s: %s", path, r.status_code)  # not the message, which can repeat what was said
        if r.status_code in (400, 422):
            raise Refused
        if r.status_code not in (500, 502):
            raise busy()  # 402 no credits, 403 bad key, 429 too many, 503 overloaded
        if last_try:
            raise failed()
    raise failed()


def speech_to_text(audio: bytes, content_type: str) -> str:
    """The words in a recording of up to 30 seconds, in whatever language was spoken."""
    kind = content_type.split(";")[0]  # browsers add codec details, such as audio/webm;codecs=opus
    try:
        answer = post("/speech-to-text", files={"file": ("recording", audio, kind)}, data={"model": "saaras:v4", "mode": "transcribe", "language_code": "unknown"})
    except Refused:
        raise NOTHING_HEARD from None
    words = str(answer.get("transcript") or "").strip()
    if not any(letter.isalnum() for letter in words):
        raise NOTHING_HEARD
    return words


def translate(text: str, language: str) -> str:
    """English text of up to 1,000 characters, in everyday words of another language."""
    request = {"input": text, "source_language_code": "en-IN", "target_language_code": language, "model": "mayura:v1", "mode": "modern-colloquial"}
    try:
        return str(post("/translate", json=request).get("translated_text") or "").strip()
    except Refused:
        raise failed() from None


def text_to_speech(text: str, language: str) -> bytes:
    """Text of up to 2,500 characters read aloud, as MP3."""
    request = {"text": text, "language_code": language, "model": "bulbul:v4-flash", "speaker": VOICES[language], "output_audio_codec": "mp3"}
    try:
        sound = base64.b64decode(post("/text-to-speech", json=request)["audios"][0], validate=True)
    except (Refused, LookupError, TypeError, binascii.Error):
        raise failed() from None
    if not sound:
        raise failed()
    return sound


def decide(state: dict, questions: dict[str, str]) -> dict[str, float]:
    """How sure Prism is of a yes to each question, from 0 to 1. It gets 4 seconds, because nothing important waits for it."""
    request = {"model": "sarvam-prism", "state": state, "questions": {name: {"type": "noul", "instructions": question} for name, question in questions.items()}}
    try:
        answers = post("/v2/systemone", json=request, timeout=4)["answers"]
        sure = {name: float(answers[name]["noul"]) for name in questions}
    except (Refused, LookupError, TypeError, ValueError):
        raise failed() from None
    if not all(0 <= value <= 1 for value in sure.values()):
        raise failed()
    return sure


def ask(instructions: str, data: str, shape: type[Answer], max_tokens: int) -> Answer:
    """An answer in exactly this shape. One more try if it isn't, then ai_failed."""
    request = {
        "model": "sarvam-105b", "temperature": 0, "max_tokens": max_tokens, "reasoning_effort": "none",  # null can ramble until it is cut off
        "messages": [{"role": "system", "content": instructions}, {"role": "user", "content": data}],
        "response_format": {"type": "json_schema", "json_schema": {"name": shape.__name__, "strict": True, "schema": shape.model_json_schema()}},
    }
    for _ in range(2):
        try:
            return shape.model_validate_json(post("/v2/chat/completions", json=request)["choices"][0]["message"]["content"])
        except Refused:
            break
        except (ValidationError, LookupError, TypeError):
            log.error("Sarvam answered in the wrong shape")
    raise failed()
