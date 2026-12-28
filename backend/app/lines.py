"""Everything Nanban says while he gets to know someone, in each language he speaks.

Tanglish has two forms: English letters for the screen, and Tamil letters for the voice, which reads those better.
A Tamil reader still has to check the Tamil and the Tanglish, above all the lines about allergies.
"""
from typing import NamedTuple

from .contracts import TalkLanguage


class Line(NamedTuple):
    show: str
    speak: str


VOICE = {"en-IN": "en-IN", "ta-IN": "ta-IN", "tanglish": "ta-IN"}  # the Sarvam voice for each

# name: English, Tamil, Tanglish on the screen, Tanglish for the voice
LINES: dict[str, tuple[str, str, str, str]] = {
    # ---------- The questions ----------
    "ask_language": (
        "Which language shall we talk in: English, Tamil or Tanglish?",
        "எந்த மொழியில பேசலாம்: English, தமிழ், இல்ல Tanglish?",
        "Endha language-la pesalaam: English, Tamil, illa Tanglish?",
        "எந்த language-ல பேசலாம்: English, Tamil, இல்ல Tanglish?"),
    "ask_name": (
        "What should I call you?",
        "உங்களை எப்படிக் கூப்பிடணும்?",
        "Unga peru enna?",
        "உங்க பேரு என்ன?"),
    "ask_diet": (
        "What do you eat: vegetarian, vegetarian with egg, or non-veg?",
        "நீங்க என்ன சாப்பிடுவீங்க: சைவமா, சைவமும் முட்டையுமா, இல்ல அசைவமா?",
        "Neenga enna saapduveenga: veg-a, veg with egg-a, illa non-veg-a?",
        "நீங்க என்ன சாப்பிடுவீங்க: veg-ஆ, veg with egg-ஆ, இல்ல non-veg-ஆ?"),
    "ask_allergies": (
        "Are you allergic to any food?",
        "உங்களுக்கு ஏதாவது சாப்பாட்டுல அலர்ஜி இருக்கா?",
        "Ungalukku edhavadhu food allergy irukka?",
        "உங்களுக்கு ஏதாவது food allergy இருக்கா?"),
    "ask_avoid_foods": (
        "Is there any food you just don't like?",
        "உங்களுக்குப் பிடிக்காத சாப்பாடு ஏதாவது இருக்கா?",
        "Ungalukku pidikkaadha food edhavadhu irukka?",
        "உங்களுக்கு பிடிக்காத food ஏதாவது இருக்கா?"),
    "ask_favourite_tastes": (
        "And which tastes make you happy: spicy, sweet, tangy, savoury or mild?",
        "உங்களுக்கு என்ன சுவை பிடிக்கும்: காரம், இனிப்பு, புளிப்பு, உப்பு, இல்ல காரம் கம்மியா?",
        "Ungalukku enna taste pidikkum: spicy, sweet, tangy, savoury, illa mild-a?",
        "உங்களுக்கு என்ன taste பிடிக்கும்: spicy, sweet, tangy, savoury, இல்ல mild-ஆ?"),
    "ask_birth_year": (
        "Now a little maths, for your calories. Which year were you born?",
        "இப்ப கொஞ்சம் கணக்கு, உங்க கலோரிக்காக. நீங்க எந்த வருஷம் பிறந்தீங்க?",
        "Ippo konjam maths, unga calories-kaaga. Neenga endha year pirandheenga?",
        "இப்போ கொஞ்சம் maths, உங்க calories-க்காக. நீங்க எந்த year பிறந்தீங்க?"),
    "ask_sex": (
        "For the calorie formula, should I use male or female?",
        "கலோரி கணக்குக்கு, ஆண்னு போடவா, பெண்னு போடவா?",
        "Calorie formula-kku, male-nu podava, female-nu podava?",
        "Calorie formula-க்கு, male-னு போடவா, female-னு போடவா?"),
    "ask_height_cm": (
        "How tall are you? Feet or centimetres, both are fine.",
        "உங்க உயரம் எவ்வளவு? அடியிலயும் சொல்லலாம், சென்டிமீட்டர்லயும் சொல்லலாம்.",
        "Unga height evlo? Feet-layum sollalaam, centimetre-layum sollalaam.",
        "உங்க height எவ்ளோ? Feet-லயும் சொல்லலாம், centimetre-லயும் சொல்லலாம்."),
    "ask_weight_kg": (
        "And your weight, in kilos? A rough number is fine.",
        "உங்க எடை எத்தனை கிலோ? தோராயமா சொன்னா போதும்.",
        "Unga weight ethana kilo? Rough-a sonna podhum.",
        "உங்க weight எத்தனை kilo? Rough-ஆ சொன்னா போதும்."),
    "ask_activity": (
        "How active is a normal day for you: mostly sitting, some walking, exercise a few days a week, or hard work most days?",
        "சாதாரணமா ஒரு நாள் எப்படிப் போகும்: பெரும்பாலும் உட்கார்ந்தே இருப்பீங்களா, கொஞ்சம் நடப்பீங்களா, வாரத்துல சில நாள் உடற்பயிற்சி பண்ணுவீங்களா, இல்ல தினமும் கடுமையான வேலையா?",
        "Normal-a oru naal eppadi pogum: mostly ukkaandhe iruppeengala, konjam nadappeengala, week-la sila naal exercise pannuveengala, illa daily hard work-a?",
        "Normal-ஆ ஒரு நாள் எப்படி போகும்: mostly உக்காந்தே இருப்பீங்களா, கொஞ்சம் நடப்பீங்களா, week-ல சில நாள் exercise பண்ணுவீங்களா, இல்ல daily hard work-ஆ?"),
    "ask_review": (
        "That's everything! Have a look at what I noted. Shall I save it?",
        "அவ்வளவுதான்! நான் குறிச்சுக்கிட்டதை ஒரு தடவை பாருங்க. சேவ் பண்ணட்டுமா?",
        "Avlo dhaan! Naan note pannadha oru thadava paarunga. Save pannattuma?",
        "அவ்ளோ தான்! நான் note பண்ணதை ஒரு தடவை பாருங்க. Save பண்ணட்டுமா?"),
    # ---------- Allergies: always said back before they count ----------
    "confirm_allergies": (
        "Let me make sure. You are allergic to {foods}. Is that right?",
        "ஒரு தடவை உறுதி பண்ணிக்கிறேன். உங்களுக்கு அலர்ஜி இருக்கிறது: {foods}. சரியா?",
        "Oru thadava confirm pannikkaren. Ungalukku allergy irukkaradhu: {foods}. Correct-a?",
        "ஒரு தடவை confirm பண்ணிக்கறேன். உங்களுக்கு allergy இருக்கறது: {foods}. Correct-ஆ?"),
    "confirm_no_allergies": (
        "Let me make sure. You have no food allergies at all. Is that right?",
        "ஒரு தடவை உறுதி பண்ணிக்கிறேன். உங்களுக்கு எந்த சாப்பாட்டுலயும் அலர்ஜி இல்ல. சரியா?",
        "Oru thadava confirm pannikkaren. Ungalukku endha food allergy-um illa. Correct-a?",
        "ஒரு தடவை confirm பண்ணிக்கறேன். உங்களுக்கு எந்த food allergy-யும் இல்ல. Correct-ஆ?"),
    "allergies_noted": (
        "Noted. I'll keep that out of your dishes. Do check packet labels too.",
        "குறிச்சுக்கிட்டேன். உங்க டிஷ்ல அதை சேர்க்க மாட்டேன். பாக்கெட்ல இருக்கிறதையும் படிச்சுப் பாருங்க.",
        "Note pannitten. Unga dish-la adha serkka maatten. Packet label-ayum check pannunga.",
        "Note பண்ணிட்டேன். உங்க dish-ல அதை சேர்க்க மாட்டேன். Packet label-யும் check பண்ணுங்க."),
    "allergies_wrong": (
        "Sorry, I got that wrong. Tell me once more.",
        "மன்னிச்சிடுங்க, தப்பா புரிஞ்சுக்கிட்டேன். இன்னொரு தடவை சொல்லுங்க.",
        "Sorry, thappa purinjikitten. Innoru thadava sollunga.",
        "Sorry, தப்பா புரிஞ்சிக்கிட்டேன். இன்னொரு தடவை சொல்லுங்க."),
    "allergies_unsure": (
        "Think of any food that made you itch, swell or feel ill. If there is one, tell me. If there is none, say no allergies.",
        "ஏதாவது சாப்பிட்டு அரிப்பு, வீக்கம், இல்ல உடம்பு சரியில்லாம போயிருக்கானு யோசிங்க. இருந்தா சொல்லுங்க. இல்லன்னா, அலர்ஜி இல்லன்னு சொல்லுங்க.",
        "Edhavadhu saaptu arippu, veekkam, illa udambu seri illaama poyirukka-nu yosinga. Irundha sollunga. Illana, allergy illa-nu sollunga.",
        "ஏதாவது சாப்பிட்டு அரிப்பு, வீக்கம், இல்ல உடம்பு சரி இல்லாம போயிருக்கா-னு யோசிங்க. இருந்தா சொல்லுங்க. இல்லனா, allergy இல்ல-னு சொல்லுங்க."),
    # ---------- Replies ----------
    "hello": (
        "Vanakkam! I'm Nanban, your cooking friend.",
        "வணக்கம்! நான் நண்பன், உங்க சமையல் தோழன்.",
        "Vanakkam! Naan Nanban, unga cooking friend.",
        "வணக்கம்! நான் நண்பன், உங்க cooking friend."),
    "language_on": (
        "Sure, English it is!",
        "சரி, தமிழ்லயே பேசலாம்!",
        "Seri, Tanglish-laye pesalaam!",
        "சரி, Tanglish-லயே பேசலாம்!"),
    "language_not_yet": (
        "I'm still learning that language, sorry! For now I speak English, Tamil and Tanglish.",
        "அந்த மொழியை இன்னும் கத்துக்கிட்டு இருக்கேன், மன்னிச்சிடுங்க! இப்போதைக்கு English, தமிழ், Tanglish பேசுவேன்.",
        "Andha language innum kathukkittu irukken, sorry! Ippodhaikku English, Tamil, Tanglish pesuven.",
        "அந்த language இன்னும் கத்துக்கிட்டு இருக்கேன், sorry! இப்போதைக்கு English, Tamil, Tanglish பேசுவேன்."),
    "nice_name": (
        "Nice to meet you, {name}!",
        "உங்களைப் பார்த்ததுல சந்தோஷம், {name}!",
        "Super, {name}! Ungala meet pannadhula romba happy!",
        "Super, {name}! உங்களை meet பண்ணதுல ரொம்ப happy!"),
    "got_it": ("Got it.", "சரி.", "Okay, seri.", "Okay, சரி."),
    "got_all": (
        "Lovely, I noted all of that.",
        "அருமை, எல்லாத்தையும் குறிச்சுக்கிட்டேன்.",
        "Super, ellathayum note pannitten.",
        "Super, எல்லாத்தையும் note பண்ணிட்டேன்."),
    "change": ("Sure, let's change that.", "சரி, அதை மாத்திடலாம்.", "Seri, adha maathidalaam.", "சரி, அதை மாத்திடலாம்."),
    "what_change": (
        "No problem. What should I change?",
        "பரவாயில்ல. எதை மாத்தணும்?",
        "Paravaalla. Edha change pannanum?",
        "பரவால்ல. எதை change பண்ணனும்?"),
    "saving": ("Super! I'll note it all down.", "அருமை! எல்லாத்தையும் எழுதி வச்சுக்கறேன்.", "Super! Ellathayum ezhudhi vechikkaren.", "Super! எல்லாத்தையும் எழுதி வச்சிக்கறேன்."),
    "again": (
        "Sorry, I didn't catch that.",
        "மன்னிச்சிடுங்க, எனக்குப் புரியல.",
        "Sorry, enakku puriyala.",
        "Sorry, எனக்கு புரியல."),
    "tap": (
        "You can also tap the answer below.",
        "கீழ இருக்கிற பதிலைத் தட்டவும் செய்யலாம்.",
        "Keezha irukkara answer-a tap-um pannalaam.",
        "கீழ இருக்கற answer-ஐ tap-உம் பண்ணலாம்."),
    "nobody": ("Are you there?", "இருக்கீங்களா?", "Irukkeengala?", "இருக்கீங்களா?"),
    "too_young": (
        "Nanban is only for people who are 18 or older.",
        "Nanban 18 வயசும் அதுக்கு மேலயும் இருக்கிறவங்களுக்கு மட்டும்தான்.",
        "Nanban 18 vayasum adhukku melayum irukkaravangalukku mattum dhaan.",
        "Nanban 18 வயசும் அதுக்கு மேலயும் இருக்கறவங்களுக்கு மட்டும் தான்."),
    "odd_number": (
        "That number doesn't look right to me.",
        "அந்த எண் சரியாத் தெரியல.",
        "Andha number correct-a theriyala.",
        "அந்த number correct-ஆ தெரியல."),
    # ---------- When they ask something ----------
    "why_name": ("Just so I can call you by it.", "உங்களைப் பேர் சொல்லிக் கூப்பிடத்தான்.", "Ungala peru solli kooppida dhaan.", "உங்களை பேரு சொல்லி கூப்பிட தான்."),
    "why_food": (
        "So that I only suggest dishes you can eat and will enjoy.",
        "நீங்க சாப்பிடக்கூடிய, உங்களுக்குப் பிடிச்ச டிஷ் மட்டும் சொல்றதுக்குத்தான்.",
        "Neenga saapda koodiya, ungalukku pidicha dish mattum solla dhaan.",
        "நீங்க சாப்பிட கூடிய, உங்களுக்கு பிடிச்ச dish மட்டும் சொல்ல தான்."),
    "why_body": (
        "I need it to work out how many calories you need in a day. It's an estimate, not medical advice.",
        "ஒரு நாளைக்கு உங்களுக்கு எவ்வளவு கலோரி வேணும்னு கணக்கிடத்தான். இது ஒரு மதிப்பீடுதான், மருத்துவ ஆலோசனை இல்ல.",
        "Oru naalaikku ungalukku evlo calories venumnu calculate panna dhaan. Idhu oru estimate dhaan, medical advice illa.",
        "ஒரு நாளைக்கு உங்களுக்கு எவ்ளோ calories வேணும்னு calculate பண்ண தான். இது ஒரு estimate தான், medical advice இல்ல."),
    "why_language": ("So that we understand each other well.", "நாம நல்லாப் புரிஞ்சுக்கிறதுக்குத்தான்.", "Naama nalla purinjikka dhaan.", "நாம நல்லா புரிஞ்சிக்க தான்."),
    "privacy": (
        "Other people using Nanban can't see your answers, and I don't keep your voice. Sarvam AI turns it into words. The Privacy page has the rest.",
        "Nanban பயன்படுத்துற மத்தவங்க உங்க பதிலைப் பார்க்க முடியாது. உங்க குரலை நான் வச்சுக்கிறதில்ல. Sarvam AI அதை எழுத்தா மாத்துது. மீதி எல்லாம் Privacy பக்கத்துல இருக்கு.",
        "Nanban use pannra mathavanga unga answers-a paakka mudiyadhu. Unga voice-a naan vechikka maatten. Sarvam AI adha words-a maathudhu. Meedhi ellam Privacy page-la irukku.",
        "Nanban use பண்ற மத்தவங்க உங்க answers-ஐ பாக்க முடியாது. உங்க voice-ஐ நான் வச்சிக்க மாட்டேன். Sarvam AI அதை words-ஆ மாத்துது. மீதி எல்லாம் Privacy page-ல இருக்கு."),
    "about_nanban": (
        "I help you cook what you already have, so that you waste less food and money.",
        "வீட்ல இருக்கிறதை வச்சே சமைக்க உதவுவேன். சாப்பாடும் வீணாகாது, காசும் மிச்சம்.",
        "Veetla irukkaradha vechu samaikka help pannuven. Food-um waste aagadhu, kaasum micham.",
        "வீட்ல இருக்கறதை வச்சு சமைக்க help பண்ணுவேன். Food-உம் waste ஆகாது, காசும் மிச்சம்."),
    "health": (
        "That one is for a doctor. I'm only good at cooking.",
        "அதை டாக்டர்கிட்டதான் கேக்கணும். எனக்கு சமையல் மட்டும்தான் தெரியும்.",
        "Adha doctor kitta dhaan kekkanum. Enakku cooking mattum dhaan theriyum.",
        "அதை doctor கிட்ட தான் கேக்கணும். எனக்கு cooking மட்டும் தான் தெரியும்."),
    "rough_is_fine": (
        "No worries. Your best guess is fine, and you can change it later.",
        "பரவாயில்ல. தோராயமா சொன்னா போதும், அப்புறம் மாத்திக்கலாம்.",
        "Paravaalla. Rough-a sonna podhum, appuram maathikkalaam.",
        "பரவால்ல. Rough-ஆ சொன்னா போதும், அப்பறம் மாத்திக்கலாம்."),
    "later": (
        "Good one! Let's talk about that once we're cooking.",
        "நல்ல கேள்வி! சமைக்கும்போது அதைப் பத்திப் பேசலாம்.",
        "Nalla kelvi! Samaikkum bodhu adha pathi pesalaam.",
        "நல்ல கேள்வி! சமைக்கும்போது அதை பத்தி பேசலாம்."),
}

WHY = {
    "language": "why_language", "name": "why_name", "diet": "why_food", "allergies": "why_food", "avoid_foods": "why_food", "favourite_tastes": "why_food",
    "birth_year": "why_body", "sex": "why_body", "height_cm": "why_body", "weight_kg": "why_body", "activity": "why_body", "review": "about_nanban",
}

# The profile's own words for allergies. Any other word is said just as it was understood
ALLERGENS: dict[str, tuple[str, str, str, str]] = {
    "peanuts": ("peanuts", "வேர்க்கடலை", "verkadalai (peanuts)", "வேர்க்கடலை"),
    "tree nuts": ("cashew, almond and other nuts", "முந்திரி, பாதாம் மாதிரி நட்ஸ்", "mundhiri, badam maadhiri nuts", "முந்திரி, பாதாம் மாதிரி nuts"),
    "milk": ("milk", "பால்", "paal (milk)", "பால்"),
    "egg": ("egg", "முட்டை", "muttai (egg)", "முட்டை"),
    "gluten": ("wheat", "கோதுமை", "godhumai (wheat)", "கோதுமை"),
    "soy": ("soy", "சோயா", "soya", "சோயா"),
    "fish": ("fish", "மீன்", "meen (fish)", "மீன்"),
    "shellfish": ("prawns and shellfish", "இறால், நண்டு வகை", "eraal, nandu (shellfish)", "இறால், நண்டு வகை"),
    "sesame": ("sesame", "எள்", "ellu (sesame)", "எள்ளு"),
    "mustard": ("mustard", "கடுகு", "kadugu (mustard)", "கடுகு"),
}


def pick(four: tuple[str, str, str, str], language: TalkLanguage) -> Line:
    english, tamil, shown, spoken = four
    return {"en-IN": Line(english, english), "ta-IN": Line(tamil, tamil), "tanglish": Line(shown, spoken)}[language]


def line(key: str, language: TalkLanguage, /, **words: str) -> Line:
    found = pick(LINES[key], language)
    return Line(found.show.format(**words), found.speak.format(**words))


def confirm_allergies(allergies: list[str], language: TalkLanguage) -> Line:
    """What he heard, said back, so that a wrong word is noticed."""
    if not allergies:
        return line("confirm_no_allergies", language)
    foods = [pick(ALLERGENS.get(word, (word,) * 4), language) for word in allergies]
    template = pick(LINES["confirm_allergies"], language)
    return Line(template.show.format(foods=", ".join(f.show for f in foods)), template.speak.format(foods=", ".join(f.speak for f in foods)))
