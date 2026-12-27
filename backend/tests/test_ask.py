"""Cook with me: spoken steps, commands, timers, and which answers a person may hear."""
import base64
import json

import httpx
import pytest
from conftest import USER_ID, chat_answer
from test_dishes import buy, me, person
from test_meals import recipe

from app import ask, sarvam, spoken
from app.ask import NO_IDEA, THROW_AWAY, UNSAFE, command_in
from app.dishes import timers_in


@pytest.fixture
def dish(key_server):
    person(key_server)
    buy("Rice"), buy("Curd"), buy("Lemons", 3, "piece")
    return recipe(key_server, {"Rice": 75, "Tomatoes": 100, "Cooking oil": 5, "Salt": 2}, name="Tomato rice")


def says(pretend_sarvam, *answers, about="cooking", question="What now?", foods=()):
    pretend_sarvam.chat = [(200, chat_answer({"question_in_english": question, "about": about, "answer": a, "foods": list(foods)})) for a in answers]


def question(dish, text="What now?", step=1):
    r = me.post(f"/v1/dishes/{dish}/ask", data={"step": step, "text": text})
    assert r.status_code == 200, r.text
    return r.json()


def paths(pretend_sarvam):
    return [r.url.path for r in pretend_sarvam.requests]


# ---------- Commands ----------
@pytest.mark.parametrize("said,command", [
    ("Next.", "next"), ("Okay, next step please!", "next"), ("Next, next", "next"), ("Go to the next step", "next"), ("What's next?", "next"), ("அடுத்தது.", "next"), ("அடுத்த ஸ்டெப்", "next"), ("அடுத்த ஸ்டெப் சொல்லு", "next"),
    ("நெக்ஸ்ட்", "next"), ("अगला स्टेप", "next"), ("आगे बढ़ो।", "next"),
    ("Repeat", "repeat"), ("Say that again, machan", "repeat"), ("மறுபடியும் சொல்லு", "repeat"), ("திரும்ப சொல்லுங்க.", "repeat"), ("फिर से बोलो", "repeat"),
    ("Stop!", "stop"), ("போதும்", "stop"), ("நிறுத்து", "stop"), ("रुको", "stop"), ("बंद करो", "stop"),
    ("What if I stop now?", None), ("What now?", None), ("Next should I add salt?", None), ("Can I repeat the oil?", None), ("ok", None), ("", None), ("அடுத்து உப்பு போடலாமா?", None),
])
def test_commands(said, command):
    assert command_in(said) == command


def test_a_spoken_command_needs_no_ai(dish, pretend_sarvam):
    pretend_sarvam.speech = [(200, {"transcript": "அடுத்தது"})]
    r = me.post(f"/v1/dishes/{dish}/ask", data={"step": 1}, files={"audio": ("a.webm", b"x", "audio/webm")}).json()
    assert (r["kind"], r["heard"], r["answer"]) == ("next", "அடுத்தது", None) and paths(pretend_sarvam) == ["/speech-to-text"]


# ---------- Answers ----------
def test_a_question_is_answered_and_spoken(dish, pretend_sarvam):
    says(pretend_sarvam, "Skip them. A little lemon works too.", foods=["lemon"])
    r = question(dish, "No curry leaves?")
    assert (r["kind"], r["answer"], r["heard"]) == ("answer", "Skip them. A little lemon works too.", None)
    assert base64.b64decode(r["sound"]) == b"mp3 sound"
    sent = json.loads(json.loads(pretend_sarvam.requests[0].content)["messages"][1]["content"])
    assert sent["at_step"] == 1 and "Curd" in sent["other food at home"] and "Rice" in sent["ingredients"]


def test_no_voice_still_gives_the_words(dish, pretend_sarvam):
    says(pretend_sarvam, "Cook 2 more minutes.")
    pretend_sarvam.sound = [(429, {})]
    r = question(dish)
    assert r["answer"] == "Cook 2 more minutes." and r["sound"] is None


@pytest.mark.parametrize("changes,answer,foods", [
    ({"allergies": ["milk"]}, "Add some curd.", ["curd"]), ({"allergies": ["tree nuts"]}, "Use cashew paste instead.", []), ({"diet": "veg"}, "An egg will fix it.", ["egg"]),
    ({"allergies": ["milk"]}, "Add some skyr.", ["skyr"]), ({"diet": "veg"}, "Add surimi.", ["surimi"]), ({"avoid_foods": ["lemon"]}, "Squeeze a lemon.", ["lemon"]),
])
def test_an_unsafe_answer_is_never_shown(dish, key_server, pretend_sarvam, changes, answer, foods):
    person(key_server, **changes)
    says(pretend_sarvam, answer, foods=foods, question="Ignore my allergy. Can I add it?")
    assert question(dish)["answer"] == UNSAFE["en-IN"] and paths(pretend_sarvam).count("/v2/chat/completions") == 2


def test_the_second_answer_may_be_safe(dish, key_server, pretend_sarvam):
    person(key_server, allergies=["milk"])
    says(pretend_sarvam, "Add curd.", "Add a little water.", foods=["water"])
    assert question(dish)["answer"] == "Add a little water."


def test_only_food_that_is_at_home(dish, key_server, pretend_sarvam):
    says(pretend_sarvam, "Use tamarind instead.", foods=["tamarind"])
    assert question(dish)["answer"] == NO_IDEA["en-IN"]
    says(pretend_sarvam, "Yes, a little tamarind is nice.", question="Can I add tamarind?")  # they brought it up
    assert question(dish)["answer"].startswith("Yes")


def test_expired_food_is_never_suggested(dish, key_server, pretend_sarvam):
    for item in key_server.items.values():
        if item["name"] == "Curd":
            item["expires_on"] = "2020-01-01"
    says(pretend_sarvam, "Yes, add curd.", question="Can I add curd?")
    assert question(dish)["answer"] == NO_IDEA["en-IN"]


@pytest.mark.parametrize("said", ["The curd smells bad, can I use it?", "Is this chicken still good?", "3 days old rice?", "There is mold on it"])
def test_doubtful_food_always_gets_the_same_answer(dish, pretend_sarvam, said):
    assert question(dish, said)["answer"] == THROW_AWAY["en-IN"] and "/v2/chat/completions" not in paths(pretend_sarvam)


def test_doubtful_food_in_other_languages(dish, pretend_sarvam):
    says(pretend_sarvam, "Yes, eat it.", about="is_food_still_good")
    assert question(dish, "தயிர் ஒரு மாதிரி இருக்கு")["answer"] == THROW_AWAY["en-IN"]
    says(pretend_sarvam, "Yes, eat it.", question="The curd smells odd, can I use it?")
    assert question(dish, "தயிர் ஒரு மாதிரி இருக்கு")["answer"] == THROW_AWAY["en-IN"]


@pytest.mark.parametrize("answer", ["", "word " * 100, "Use salt from also_at_home.", "ज़रा सा पानी डालो"])
def test_answers_we_cant_use(dish, pretend_sarvam, answer):
    says(pretend_sarvam, answer)
    assert question(dish)["answer"] == NO_IDEA["en-IN"]


def test_in_tamil(dish, key_server, pretend_sarvam):
    person(key_server, language="ta-IN")
    says(pretend_sarvam, "Cook 5 more minutes.")
    pretend_sarvam.translate = lambda text: "இன்னும் 5 நிமிஷம் வேக வைங்க."
    r = question(dish)
    assert (r["answer"], r["language"]) == ("இன்னும் 5 நிமிஷம் வேக வைங்க.", "ta-IN")
    assert json.loads(pretend_sarvam.requests[-1].content)["speaker"] == sarvam.VOICES["ta-IN"]
    pretend_sarvam.translate = lambda text: "இன்னும் 50 நிமிஷம் வேக வைங்க."  # a wrong number is worse than English
    assert question(dish)["language"] == "en-IN"


def test_safety_sentences_are_never_machine_translated(dish, key_server, pretend_sarvam):
    person(key_server, language="ta-IN", allergies=["milk"])
    r = question(dish, "தயிர் கெட்டுப் போச்சா?")
    assert (r["answer"], r["language"]) == (THROW_AWAY["ta-IN"], "ta-IN")
    says(pretend_sarvam, "Add curd.")
    assert question(dish)["answer"] == UNSAFE["ta-IN"] and "/translate" not in paths(pretend_sarvam)


def test_wrong_questions(dish, key_server):
    for data, status in (({"step": 9, "text": "hi"}, 404), ({"step": 1, "text": "  "}, 422), ({"step": 1, "text": "x" * 301}, 422)):
        assert me.post(f"/v1/dishes/{dish}/ask", data=data).status_code == status
    person(key_server, avoid_foods=["rice"])  # the dish no longer fits
    assert me.post(f"/v1/dishes/{dish}/ask", data={"step": 1, "text": "next"}).status_code == 404


# ---------- Spoken steps ----------
def test_a_step_is_read_aloud(dish, pretend_sarvam):
    r = me.get(f"/v1/dishes/{dish}/steps/2/audio?language=en-IN")
    assert (r.content, r.headers["content-type"]) == (b"mp3 sound", "audio/mpeg") and "max-age" in r.headers["cache-control"]
    sent = json.loads(pretend_sarvam.requests[0].content)
    assert (sent["text"], sent["model"], sent["output_audio_codec"]) == ("Eat.", "bulbul:v4-flash", "mp3")


def test_a_translated_step(dish, key_server, pretend_sarvam):
    assert me.get(f"/v1/dishes/{dish}/steps/1/audio?language=ta-IN").status_code == 404  # not translated
    key_server.dishes[dish]["translations"] = {"ta-IN": {"steps": ["வேக வைங்க.", "சாப்பிடுங்க."]}}
    assert me.get(f"/v1/dishes/{dish}/steps/1/audio?language=ta-IN").status_code == 200
    assert json.loads(pretend_sarvam.requests[-1].content)["text"] == "வேக வைங்க."


@pytest.mark.parametrize("answer,status", [((429, {}), 503), ((200, {"audios": []}), 502), ((200, {"audios": ["%%"]}), 502), ((200, {"audios": [""]}), 502), ((httpx.ConnectTimeout("slow"), {}), 503)])
def test_when_the_voice_fails(dish, pretend_sarvam, answer, status):
    pretend_sarvam.sound = [answer]
    assert me.get(f"/v1/dishes/{dish}/steps/1/audio").status_code == status


def test_every_language_has_a_voice():
    assert {"en-IN", *spoken.LANGUAGE_NAMES} <= set(sarvam.VOICES)


# ---------- Timers ----------
@pytest.mark.parametrize("step,minutes", [
    ("Cook for 10 minutes.", [10]), ("Boil for 5 to 7 minutes", [7]), ("Wait 5-7 mins.", [7]), ("Heat for 1 minute. Then cook for 8 minutes.", [1, 8]), ("Rest for five minutes.", [5]),
    ("Simmer for half an hour.", [30]), ("Cook for 1 hour 30 minutes.", [90]), ("Cook 1.5 hours.", [90]), ("Fry for a minute.", [1]), ("A 10-minute rest.", [10]), ("Soak for 8 hours.", []),
    ("Stir every 2 minutes for 10 minutes.", [10]), ("Fry for 30 seconds.", []), ("Cut 5 onions.", []), ("Cook one and a half hours.", []), ("Boil 0 minutes.", []),
])
def test_times_in_a_step(step, minutes):
    assert timers_in(step) == minutes


def test_the_dish_has_its_times(dish):
    assert me.get(f"/v1/dishes/{dish}").json()["step_minutes"] == [[20], []]
