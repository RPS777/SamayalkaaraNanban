"""Meeting Nanban: what counts as an answer, what he asks next, and above all that no allergy is lost or made up."""
import base64
import json

import pytest
from conftest import chat_answer, make_token
from fastapi.testclient import TestClient

from app import lines, talk
from app.contracts import ProfileDraft, TalkState
from app.dates import india_today
from app.main import app

me = TestClient(app, headers={"Authorization": f"Bearer {make_token()}"})
AUDIO = base64.b64encode(b"sound").decode()
ALL = {"name": "Priya", "diet": "veg", "allergies": ["peanuts"], "avoid_foods": [], "favourite_tastes": ["spicy"], "birth_year": 2002, "sex": "female", "height_cm": 160, "weight_kg": 55, "activity": "light"}
TODAY = india_today().year


def state(asking="name", language="en-IN", **more):
    answers = more.pop("answers", {})
    return {"asking": asking, "language": language, "answers": answers, **more}


def turn(**body):
    r = me.post("/v1/talk/profile", json=body)
    assert r.status_code == 200, r.text
    return r.json()


@pytest.fixture
def say(pretend_sarvam):
    """Someone says `words`, and Sarvam understands `found` in them. Without `found`, asking Sarvam fails the test."""
    def speak(words, now, **found):
        pretend_sarvam.speech = [(200, {"transcript": words})]
        pretend_sarvam.chat = [(200, chat_answer(found))] if found else [(400, {})]
        return turn(state=now, audio=AUDIO)
    return speak


def test_he_starts_by_asking_for_the_language(pretend_sarvam):
    r = turn()
    assert r["state"]["asking"] == "language" and "Tanglish" in r["say"] and base64.b64decode(r["sound"]) == b"mp3 sound"


def test_needs_a_sign_in():
    assert TestClient(app).post("/v1/talk/profile", json={}).status_code == 401


def test_no_voice_still_gives_the_words(pretend_sarvam):
    pretend_sarvam.sound = [(429, {})]
    r = turn(state=state("diet"))
    assert r["sound"] is None and "vegetarian" in r["say"]


def test_tapping_and_typing_sends_nothing_to_sarvam(pretend_sarvam):
    now = turn(quiet=True)["state"]
    for did in ({"language": "ta-IN"}, {"tapped": {"name": "Priya"}}, {"tapped": {"diet": "veg"}}, {"tapped": {"allergies": ["milk"]}}, {"change": "name"}):
        r = turn(state=now, quiet=True, **did)
        now = r["state"]
        assert r["sound"] is None and r["say"]
    assert now["answers"]["allergies"] == ["milk"] and pretend_sarvam.requests == []


# ---------- Language ----------
@pytest.mark.parametrize("words,language", [
    ("Tamil.", "ta-IN"), ("தமிழ்ல பேசு ஃபர்ஸ்ட்.", "ta-IN"), ("Speak in English please", "en-IN"), ("இங்கிலீஷ்ல பேசு", "en-IN"),
    ("Tanglish", "tanglish"), ("தங்கிலீஷ்ல பேசலாம்", "tanglish"), ("Let's talk in Tanglish, machan!", "tanglish"),
])
@pytest.mark.parametrize("asking", ["language", "height_cm"])
def test_language_changes_at_any_time_without_ai(say, words, language, asking):
    r = say(words, state(asking, language=None if asking == "language" else "en-IN"))
    assert r["state"]["language"] == language and r["state"]["asking"] == ("name" if asking == "language" else asking)
    assert lines.line("language_on", language).show in r["say"]


def test_a_language_he_is_still_learning(say):
    r = say("Hindi", state("language", language=None))
    assert r["state"]["asking"] == "language" and "still learning" in r["say"]


def test_a_person_called_tamil(say):
    r = say("My name is Tamil Selvan", state("name"), name="Tamil Selvan")
    assert (r["state"]["answers"]["name"], r["state"]["language"], r["state"]["asking"]) == ("Tamil Selvan", "en-IN", "diet")


def test_someone_who_just_starts_talking(say):
    r = say("என் பேரு கார்த்திக்", state("language", language=None), name="Karthik")
    assert (r["state"]["language"], r["state"]["answers"]["name"], r["state"]["asking"]) == ("ta-IN", "Karthik", "diet")


def test_tanglish_is_shown_in_english_letters_and_spoken_from_tamil_ones(pretend_sarvam):
    r = turn(state=state("name", "tanglish"))
    assert r["say"].isascii()
    sent = json.loads(pretend_sarvam.requests[-1].content)
    assert sent["language_code"] == "ta-IN" and "உங்க" in sent["text"]


# ---------- Several answers, and corrections ----------
def test_several_answers_at_once(say):
    r = say("I'm Rudra, I'm 22 and I eat only veg", state("name"), name="Rudra", age=22, diet="veg")
    a = r["state"]["answers"]
    assert (a["name"], a["birth_year"], a["diet"], r["state"]["asking"]) == ("Rudra", TODAY - 22, "veg", "allergies")


def test_what_nobody_said_is_not_believed(say):
    a = say("I'm Rudra", state("name"), name="Rudra", sex="male", diet="non_veg", weight_kg=70, height_cm=175, age=30, activity="low")["state"]["answers"]
    assert {field for field, value in a.items() if value is not None} == {"name"}


def test_known_answers_change_only_when_asked(say):
    now = state("weight_kg", answers={"name": "Priya", "height_cm": 160})
    assert say("My brother Arun is 180 cm, I am 55 kilos", now, name="Arun", height_cm=180, weight_kg=55)["state"]["answers"] | {} == {**ProfileDraft(name="Priya", height_cm=160, weight_kg=55).model_dump()}


def test_change_without_a_value_asks_again(say):
    r = say("Change my height", state("review", answers=ALL), wants_to_change="height_cm")
    assert r["state"]["asking"] == "height_cm" and "tall" in r["say"]
    r = say("5 feet 7", r["state"], height_feet=5, height_inches=7)
    assert (r["state"]["answers"]["height_cm"], r["state"]["asking"]) == (170, "review")


def test_change_with_a_value(say):
    r = say("Change my weight to 60 kilos", state("review", answers=ALL), wants_to_change="weight_kg", weight_kg=60)
    assert (r["state"]["answers"]["weight_kg"], r["state"]["asking"]) == (60, "review")


def test_go_back(say):
    assert say("Go back", state("allergies", answers={"name": "P", "diet": "veg"}), wants_to_change="the_one_before")["state"]["asking"] == "diet"


# ---------- Allergies ----------
def test_an_allergy_counts_only_after_a_yes(say):
    r = say("I'm allergic to peanuts and milk", state("allergies"), allergies=["peanuts", "milk"])
    assert r["state"]["answers"]["allergies"] is None and set(r["state"]["confirming"]) == {"peanuts", "milk"} and "peanuts, milk" in r["say"]
    r = say("Yes", r["state"])
    assert set(r["state"]["answers"]["allergies"]) == {"peanuts", "milk"} and r["state"]["asking"] == "name"


@pytest.mark.parametrize("words,missed", [
    ("I can't have peanuts or prawns, they're allergy for me", "peanuts"), ("எனக்கு வேர்க்கடலையும் பாலும் அலர்ஜி", "milk"), ("எனக்கு முட்டையும் மீனும் சேராது", "egg"), ("cashews and eggs", "tree nuts"),
])
def test_an_allergy_sarvam_missed_is_found(say, words, missed):
    assert missed in say(words, state("allergies"), allergies=["something"])["state"]["confirming"]
    assert missed in say(words, state("allergies"), reply="Okay!")["state"]["confirming"]


def test_an_allergy_told_early_is_confirmed_first(say):
    r = say("I'm Priya and I'm allergic to egg", state("name"), name="Priya", allergies=["egg"])
    assert (r["state"]["answers"]["name"], r["state"]["confirming"], r["state"]["asking"]) == ("Priya", ["egg"], "allergies")
    assert say("yes", r["state"])["state"]["asking"] == "diet"


def test_another_allergy_later_keeps_the_first(say):
    r = say("I'm also allergic to egg", state("review", answers=ALL), allergies=["egg"])
    assert r["state"]["confirming"] == ["peanuts", "egg"] and r["state"]["answers"]["allergies"] == ["peanuts"]


def test_adding_and_correcting_while_he_checks(say):
    now = state("allergies", confirming=["peanuts"])
    assert say("Yes and milk too", now, yes_or_no="yes", allergies=["milk"])["state"]["confirming"] == ["peanuts", "milk"]
    assert say("Yes and milk too", now, yes_or_no="yes")["state"]["answers"]["allergies"] is None  # Sarvam missed the milk
    assert say("No, only milk", now, yes_or_no="no", allergies=["milk"])["state"]["confirming"] == ["milk"]
    r = say("No", now)
    assert (r["state"]["confirming"], r["state"]["answers"]["allergies"], r["state"]["asking"]) == (None, None, "allergies")


@pytest.mark.parametrize("words", ["No", "None", "No allergies", "இல்ல", "எதுவும் இல்லை.", "onnum illa"])
def test_no_allergies_is_confirmed_too(say, words):
    r = say(words, state("allergies"))
    assert (r["state"]["confirming"], r["state"]["answers"]["allergies"]) == ([], None) and "no food allergies" in r["say"]
    assert say("ஆமா", r["state"])["state"]["answers"]["allergies"] == []


def test_illa_can_mean_none_or_wrong_so_he_asks_once_more(say):
    r = say("இல்ல", state("allergies", confirming=[]))
    assert (r["state"]["confirming"], r["state"]["answers"]["allergies"]) == (None, None)
    assert say("இல்ல", r["state"])["state"]["answers"]["allergies"] == []


@pytest.mark.parametrize("found", [{"reply": "Okay!"}, {"yes_or_no": "no"}, {"does_not_know": True}, {"asks": "why_do_you_need_this"}])
def test_unclear_is_never_no_allergies(say, found):
    r = say("hmm let me think", state("allergies"), **found)
    assert (r["state"]["answers"]["allergies"], r["state"]["confirming"], r["state"]["asking"]) == (None, None, "allergies")


def test_silence_is_never_an_answer(pretend_sarvam):
    for now in (state("allergies"), state("allergies", confirming=["milk"]), state("review", answers=ALL)):
        r = turn(state=now, nobody=True)
        assert r["state"]["answers"] == ProfileDraft(**now["answers"]).model_dump() and not r["save"] and r["say"].startswith("Are you there?")


def test_a_no_in_the_sentence_beats_sarvams_yes(say):
    assert say("no that is not it", state("allergies", confirming=["milk"]), yes_or_no="yes")["state"]["answers"]["allergies"] is None


def test_an_unknown_allergy_stays_in_their_words(say):
    assert say("I'm allergic to brinjal", state("allergies"), allergies=["Brinjal"])["state"]["confirming"] == ["brinjal"]


def test_buttons(pretend_sarvam):
    r = turn(state=state("allergies", confirming=["milk"]), yes=True)
    assert r["state"]["answers"]["allergies"] == ["milk"]
    assert turn(state=state("allergies", confirming=["milk"]), yes=False)["state"]["confirming"] is None
    r = turn(state=state("allergies"), tapped={"allergies": ["Egg"]})
    assert (r["state"]["answers"]["allergies"], r["state"]["confirming"], r["state"]["asking"]) == (["egg"], None, "name") and "keep that out" in r["say"]
    assert turn(state=state("review", answers=ALL), change="diet")["state"]["asking"] == "diet"
    assert turn(state=state("diet"), language="ta-IN")["state"]["language"] == "ta-IN"
    assert all(request.url.path == "/text-to-speech" for request in pretend_sarvam.requests)


# ---------- Numbers ----------
@pytest.mark.parametrize("words,cm", [
    ("172", 172), ("172 cm", 172), ("I'm 5 feet 7", 170), ("5'7", 170), ("5.7", 170), ("5.10", 178), ("5 7", 170), ("5 feet 11 inches", 180), ("6 feet", 183), ("1.72 metres", 172),
    ("5 அடி 7 அங்குலம்", 170), ("5 அடி", 152), ("172 சென்டிமீட்டர்", 172), ("5 and a half feet", None), ("tall", None),
])
def test_heights(words, cm):
    assert talk.height_in(words, "height_cm") == cm


@pytest.mark.parametrize("words,kg", [("68", 68), ("68 kilos", 68), ("68.5 kg", 68.5), ("150 pounds", 68), ("68 கிலோ", 68), ("between 65 and 70", None)])
def test_weights(words, kg):
    assert talk.weight_in(words, "weight_kg") == kg


@pytest.mark.parametrize("words,year", [("2002", 2002), ("I was born in 1999", 1999), ("I'm 22", TODAY - 22), ("22 வயசு", TODAY - 22), ("born in 99", 1999), ("2002ல பிறந்தேன்", 2002), ("5 or 22", None)])
def test_birth_years(words, year):
    assert talk.year_in(words, "birth_year") == year


def test_a_number_belongs_to_what_he_asked():
    assert talk.height_in("I am 68", "weight_kg") is None and talk.weight_in("172", "height_cm") is None and talk.year_in("170", "height_cm") is None


def test_numbers_that_cannot_be_right(say):
    assert "18" in say("I'm 15", state("birth_year"), age=15)["say"]
    r = say("900 kilos", state("weight_kg"), weight_kg=900)
    assert r["state"]["answers"]["weight_kg"] is None and "doesn't look right" in r["say"] and r["state"]["asking"] == "weight_kg"


# ---------- Questions and friendly words ----------
@pytest.mark.parametrize("asks,part", [("why_do_you_need_this", "calories"), ("is_it_private", "Privacy"), ("who_are_you", "cook"), ("health_or_food_safety", "doctor")])
def test_he_answers_and_comes_back(say, asks, part):
    r = say("Tell me something first", state("weight_kg"), asks=asks, reply="Eat anything you like!")
    assert part in r["say"] and "weight" in r["say"] and "Eat anything" not in r["say"] and r["state"]["asking"] == "weight_kg"


def test_nobody_is_told_to_guess_an_allergy(say):
    assert "guess" not in say("not sure", state("allergies"), does_not_know=True)["say"]
    assert "guess" in say("not sure", state("weight_kg"), does_not_know=True)["say"]


def test_no_words_of_his_own_about_a_body(say):
    assert "heavy" not in say("I'm 95 kilos", state("weight_kg"), weight_kg=95, reply="Oh, that is heavy!")["say"]


def test_an_age_in_the_wrong_place(say):
    assert say("நான் விக்ரம், 24 வயசு", state("name"), name="Vikram", birth_year=24)["state"]["answers"]["birth_year"] == TODAY - 24


@pytest.mark.parametrize("words", ["Why do you need that?", "Why?", "But why?", "ஏன்?", "இது எதுக்கு?", "உனக்கு எதுக்கு"])
def test_why_needs_no_ai(say, words):
    assert "calories" in say(words, state("sex"))["say"]


def test_old_food_has_one_answer(say):
    assert "throw it away" in say("Is my old curd still good?", state("name"), asks="something_else", reply="Sure, eat it.")["say"]


def test_a_friendly_word_of_his_own(say):
    assert say("I love spicy", state("favourite_tastes"), favourite_tastes=["spicy"], reply="A person after my own heart!")["say"].startswith("A person after my own heart!")


@pytest.mark.parametrize("reply", ["Peanuts are fine!", "No allergy, great!", "What do you eat?", "You need 2000 calories.", "x" * 200, "बहुत अच्छा", "<b>Hi</b>"])
def test_words_he_may_not_say(say, reply):
    assert reply not in say("I love spicy", state("favourite_tastes"), favourite_tastes=["spicy"], reply=reply)["say"]


def test_he_offers_the_buttons_after_two_misses(say):
    r = say("blah", state("diet"), reply="Hm.")
    assert r["state"]["missed"] == 1 and "tap" not in r["say"]
    r = say("blah", r["state"], reply="Hm.")
    assert r["state"]["missed"] == 2 and "tap" in r["say"]


# ---------- The end ----------
def test_saving_needs_a_clear_yes(say):
    now = state("review", answers=ALL)
    assert say("Yes, save it", now)["save"] and turn(state=now, yes=True)["save"]
    for words, found in (("no", {}), ("hmm", {"reply": "Hm."}), ("why", {"asks": "something_else"})):
        assert not say(words, now, **found)["save"]


def test_the_last_answer_leads_to_the_check(say):
    r = say("mostly sitting", state("activity", answers={**ALL, "activity": None}), activity="low")
    assert r["state"]["asking"] == "review" and not r["save"]


def test_odd_requests():
    assert me.post("/v1/talk/profile", json={"state": state(), "audio": "%%%"}).status_code == 422
    assert me.post("/v1/talk/profile", json={"state": state("shoe size")}).status_code == 422
    assert me.post("/v1/talk/profile", json={"state": state(), "tapped": {"weight_kg": 9000}}).status_code == 422


# ---------- The words ----------
def test_every_line_works_in_every_language():
    for name in lines.LINES:
        for language in ("en-IN", "ta-IN", "tanglish"):
            found = lines.pick(lines.LINES[name], language)
            assert found.show and found.speak
            assert found.show.isascii() or language == "ta-IN", (name, language)
    for asking in (*talk.ORDER, "language", "review"):
        assert talk.question(TalkState(asking=asking)).show and talk.WHY[asking] in lines.LINES


@pytest.mark.parametrize("words", ["Veg and non-veg", "I eat both veg and non-veg.", "Vegetarian and non vegetarian", "சைவமும் அசைவமும்"])
def test_eating_both_kinds_is_the_widest_answer(words):
    assert talk.CHOSEN["diet"][talk.plain(words)] == "non_veg"
