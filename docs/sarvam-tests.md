# Sarvam test results

What we measured with the real key. Add a section for each feature that uses Sarvam.

## Voice groceries (Dec 27, 2026)

**The first tests used recordings made by Sarvam's own text to speech.** Then a person tried it in Tamil: every word was heard right, but an expiry went to the wrong grocery and tomatoes were listed twice. Both are fixed.

| What | Result |
|---|---|
| Speech to text, `saaras:v4`, 8 to 12 second clips | About 0.5 seconds |
| Splitting into items, `sarvam-105b` | Usually under 1 second, slowest 3.6 |
| From "Done talking" to the list, in the browser | 1.3 to 1.9 seconds |
| English, Tamil, Hindi and mixed Tamil and English | All understood. The spoken language is detected |
| Browser recordings | WebM and MP4 (made by Chrome) both accepted. A real iPhone is not tried |
| Silence | Gives an empty answer, shown as "I couldn't catch any groceries" |

**Accuracy of the items,** from text, in English, Tamil, Hindi and mixed speech:

| Sentences | Items checked | Wrong | Wrong and not highlighted |
|---|---|---|---|
| 11 used while building, 4 times each | 148 | 9 | 4: "a dozen eggs" in Tamil became 1 egg. Now fixed by a rule of our own, tested without Sarvam |
| 7 new ones, 3 times each | 60 | 4 | 0 |

### What we learned
- **It makes up prices and dates, and gives them to the wrong grocery,** whatever the instructions say. So Sarvam only lists what it heard, and our code finds each price and date in the words. It belongs to the grocery in the same phrase, or else to the one before it.
- **Let it leave out empty fields.** When the strict shape made it write every empty field, it sometimes printed blank space until it was cut off. With optional fields: none in over 200 requests.
- **`reasoning_effort`: use `"none"`.** `null` had the same blank space trouble.
- **The chat limit of 60 requests a minute is for the whole app,** not per person. We hit it while testing. People then see "My ears are busy".
- **Known weak spot:** it often misses "एक्सपायरी डेट 30 दिसंबर है". The date is then left empty and highlighted.
- **It sometimes answers a Tamil name in Hindi letters.** Our code then shows the English name.
- `keyterms` isn't used yet. Try it if real people's grocery names are misheard.

### Still to try, with real people
- [ ] 5 items each in English, Tamil, Hindi and mixed speech
- [ ] A noisy kitchen, and the phone at arm's length
- [ ] Android Chrome and iPhone Safari, once the app is online
