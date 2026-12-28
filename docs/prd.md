# Samayalkaara Nanban: Product Plan (PRD)

*Your cooking friend who knows your kitchen, your budget and your body.*

| | |
|---|---|
| **Event** | Sarvam AI Year-End Hackathon |
| **Building ends** | 12 AM IST, Dec 30, 2026 (Dec 29 is the last full day) |
| **Track** | Save More Money, Resolution 03 |
| **Team** | 2 people |
| **Platform** | Mobile-friendly web app |
| **Version** | Draft 3, Dec 26, 2026 |

Items marked **(proposed)** are suggestions the team has not yet confirmed.

---

## 1. Overview and objectives

### The problem
Bachelors living away from home face three linked problems:

- **What do I cook?** There is food in the kitchen, but no idea what to make from it.
- **Where did my money go?** Half-used packets expire, and nobody tracks grocery spending.
- **Am I eating well?** Nobody is watching calories, balance, or the third sweet of the day.

### The solution
One connected loop, not three separate tools:

> **Add groceries** by voice or photo → **track** expiry and spending → **get a dish** that uses what expires soon and fits today's calories → **cook it** with a voice friend → **stock, calories and taste count update**

### Objectives
1. Adding a full grocery trip takes about a minute.
2. Every suggested dish respects stock, expiry, allergies, taste and calories.
3. A beginner can cook a dish by listening, in their own language.
4. A judge can understand the whole product in a two-minute demo.

---

## 2. Target audience

**Primary user:** working or studying bachelors in India who live away from home, cook for one, and have a small kitchen and a limited budget.

**Example user: Karthik, 24, software engineer in Bengaluru (fictional)**
- Gets home at 8 PM, tired, and orders in because he can't decide what to cook.
- Has rice, dal, two tomatoes and curd that expires tomorrow.
- Is comfortable in English but relaxes in Tamil.
- Wants to eat better in the new year.

**What this means for the design**
- Speaking beats typing.
- Suggest dishes that need one stove and few vessels.
- Default to one serving.
- Explain cooking terms simply.

---

## 3. Core features

### 3.1 Sign-up and profile
- Age, sex, height, weight and activity level, used to estimate **maintenance calories** with a standard formula. The user can edit the result.
- Diet type: veg, egg or non-veg. **(proposed)**
- Allergies and foods to avoid. **(proposed)**
- Favourite tastes and cuisines.
- Language: English by default, changeable at any time.

### 3.2 Adding groceries
**Voice, all in one go (main method).** The user says something like: "I bought 1 kg rice for 60 rupees and half a litre of milk for 30, expiring Tuesday." The app turns it into a list.

**Photo (equal alternative).** The user takes the front and back of a packet. The app reads the name, quantity, price, expiry date and nutrition label.

**Rules for both**
- The user always sees a **check-and-save list** before anything is stored.
- Missing or unclear details are highlighted, never silently guessed.
- If there is no printed date, the app suggests one marked **"approx."**, which the user can edit.
- Items can be typed or edited by hand if voice or photo fails.

### 3.3 Expiry tracking
- The list refreshes daily in three groups: **Expired**, **Use soon**, **Fresh**.
- Expired items are never used in suggestions.
- When an "approx." date passes, the item is also left out until the user updates the date.
- The user can mark an item as thrown away, which counts as waste.

### 3.4 Dish suggestions
The app suggests about three dishes, looking at:
1. Unexpired stock, with "use soon" items first
2. Allergies and diet type, which are strict rules
3. Calories left today
4. Taste preferences and today's taste count
5. What the user asks for, such as "something spicy and quick"

**When something is missing,** Nanban asks: "This needs curd, about ₹30. Will you buy it, or shall I suggest something else?"
- **Yes:** continue with that dish.
- **No:** show dishes that use only what is in stock.
- **A dish asked for by name, such as biryani:** say openly that it can't be made yet, with what is at home and everything that is missing. Never swap in another dish. "Show what I can make now" gives other ideas.
- **Something sweet or spicy:** only dishes of that taste.
- **Nothing possible:** say so kindly and offer a very short shopping list.

> Example: "Sorry, I can't make a proper dish with what's here today. Pick up two eggs and an onion, and we'll have egg bhurji in 10 minutes!"

### 3.5 Nutrition on every dish
- **Up front:** calories, protein, carbs, fat and fibre per serving.
- **Behind "See more":** vitamins and minerals, when available.
- **Source tag:** every dish shows how reliable its numbers are.

**The Nanban Nutrition Checker** is the team's own system. The AI proposes, and fixed rules calculate and check.

1. **Break down:** Sarvam-105B lists the dish's ingredients in grams and the number of servings.
2. **Look up:** each ingredient's values per 100 g come from the packet label, or from the team's own **starter list** of about 60 common ingredients. If it is in neither, the AI estimates it.
3. **Calculate:** the app does the arithmetic, never the AI.
4. **Check:** the result must pass the rules below.
5. **Save:** the same recipe always shows the same numbers.

| Rule | What it catches |
|---|---|
| Calories should roughly equal 4 × protein + 4 × carbs + 9 × fat, with fibre counted as 2 instead of 4 (allow about 20%, and a small gap for foods with very few calories) | Numbers that don't add up |
| Protein, carbs and fat can't total more than 100 g per 100 g of food, and fibre, which is part of carbs, can't be more than carbs | Impossible values |
| Each ingredient stays within a sensible amount per serving | 200 g of oil in one plate |
| Cooking oil, ghee and sugar must be listed | Hidden calories |
| Raw and cooked weights are never mixed | Rice counted at about three times its real calories |

If a check fails, the AI tries once more. If it fails again, the app shows "Nutrition not available" instead of a bad number.

| Tag | Meaning |
|---|---|
| **From label** | Read from the packet and confirmed by the user |
| **Calculated** | Every ingredient came from a label or the starter list |
| **AI estimate** | At least one ingredient was estimated by the AI |

**Limit to remember:** rules catch impossible numbers, not believable wrong ones. That is why the starter list matters. One teammate fills it once from packet labels or a public source such as USDA FoodData Central, and notes the source.

**Checking the day's diet:** fixed rules compare the day's total with maintenance calories, show whether protein and fibre look low, and count sweet and spicy dishes. Nanban then explains the result in friendly words.

### 3.6 Cooking a dish
- The **recipe card stays on screen** with ingredients, quantities, time and steps.
- **"Cook with me"** is an optional voice mode that reads one step at a time.
- First commands: **next** and **repeat**. Free questions, such as "I don't have curry leaves, what now?", come after.
- A large tap-to-talk button is the starting point, because always-on listening is harder in a noisy kitchen.
- **"I cooked this"** updates stock, calories and taste count together. The user can adjust the quantities used. **(proposed)**

### 3.7 Daily calories and taste control
- Shows calories eaten and calories left, and suggests meals to fit.
- Counts sweet and spicy dishes each day.
- The user chooses **Nudge** or **Block** and sets the limit.
- **Default:** a nudge when a third sweet or spicy dish is chosen in one day.
- Food eaten outside can be added by voice, so the count stays honest. **(proposed)**

> Nudge example: "Machan, that's your third sweet today! How about sundal instead?"

### 3.8 Budget tracker
- Total spending this month: groceries, and outside food when its price is added.
- Month-by-month comparison.
- Spending by category, such as vegetables, dairy and snacks.
- **Money wasted:** the value of items thrown away.
- Optional monthly budget for groceries and outside food together, with a gentle line at 80% and when over.
- Money saved was dropped on Dec 27.

### 3.9 Languages
- Start with **the 11 languages that can be both understood and spoken** by Sarvam (English plus 10 Indian languages). Confirm the list in Sarvam's documentation.
- Polish **English and Tamil** first for the demo. **Hindi** is ready but hidden until someone who reads it has checked it.
- Each Indian language that works earns 2 points, up to 10 languages.

---

## 4. How Sarvam products are used

| Sarvam product | Job in the app |
|---|---|
| **Saaras** (speech to text) | Understands groceries, requests and cooking commands |
| **Sarvam Vision** (document reading) | Reads packet labels, dates, prices and nutrition tables |
| **Sarvam-105B** (chat model) | Structures grocery lists, suggests dishes, answers cooking questions |
| **Bulbul** (text to speech) | Nanban's voice for steps and nudges |
| **Sarvam Translate or Mayura** | Shows recipes and screens in the chosen language |
| **Sarvam Prism** (decisions with a probability) | Judges whether a dish is sweet or spicy for the taste count **(proposed, if time allows)** |

**Who decides what:** the AI handles language and ideas. Fixed app rules handle anything that must be exact: expiry, allergies, totals, calorie sums and taste limits.

---

## 5. User interface and flows

### Main screens

| Screen | What it shows |
|---|---|
| **Home** | Greeting, large mic button, "use soon" items, calories left, tonight's suggestion |
| **Kitchen** | Stock grouped by Expired, Use soon and Fresh |
| **Cook** | Dish suggestions, recipe card, "Cook with me" |
| **Budget** | Monthly total, comparison, categories, money wasted |
| **Profile** | Body details, diet, allergies, taste limits, language |

### Flow A: Add groceries
Tap mic or camera → speak or snap → check the list → fix highlighted items → Save

### Flow B: Decide and cook
Open Home → see suggestion or ask for one → confirm missing items → recipe card → optional "Cook with me" → "I cooked this" → everything updates

### Flow C: Taste limit reached
Pick a third sweet → **Nudge:** friendly message with an alternative, and the user may continue. **Block:** option is unavailable until tomorrow, with alternatives shown.

### Design principles
- One main action per screen, reachable with one thumb.
- Large text and buttons for wet hands and quick glances.
- Everything spoken is also shown as text.
- Warm, slightly funny tone. Never shame anyone about food, weight or money.

---

## 6. What to build first

### Must have: the demo depends on these
- Profile with maintenance calories, diet type and allergies
- Add groceries by voice, with check-and-save
- Add a packaged item by photo
- Expiry list
- Dish suggestions with missing-item check
- Macros and calories with a source tag
- Recipe card with "Cook with me" (next and repeat)
- "I cooked this" updates everything
- Nudge or Block taste control
- Monthly budget total, month-wise chart and money wasted
- English and Tamil. Hindi once it has been checked

### Should have
- Free questions while cooking
- Vitamins and minerals
- Category breakdown
- Sarvam Prism for taste labels
- More languages

### Later
- Telegram reminder bot
- Web search for prices or unusual foods
- Always-on listening

### Suggested schedule for two people

| Day | Person 1: Kitchen and AI | Person 2: App and experience | End-of-day goal |
|---|---|---|---|
| **Dec 26** | Test voice, label reading and dish suggestions with real groceries | Screens, profile, data storage, first live link | Risky parts tested, app opens online |
| **Dec 27** | Grocery adding by voice and photo, dish suggestions | Kitchen, expiry and budget screens | Groceries in, dish out |
| **Dec 28** | "Cook with me", nutrition, taste control | Calories, language switch, stock updates | **Full loop works. No new features after this.** |
| **Dec 29** | Fix bugs, test with 2 or 3 bachelors | Demo video, README, final submission | Submit by evening, not midnight |

---

## 7. Hackathon checklist

Judges' review is **90%** of the final score and the leaderboard is **10%**, so polish comes before points.

### Track: Save More Money
The track asks for a tool that helps people spend smarter and save more. Pitch:

> *"Bachelors lose money twice: on groceries that expire and on food they order instead. Nanban helps them cook what they already have."*

Health stays as the supporting benefit.

### The five project-score questions (0 to 10 each)

| Question | Our answer |
|---|---|
| Does it work? | The full loop runs from groceries to a cooked dish |
| Sarvam depth | Voice in, label reading, dish reasoning and voice out |
| Usefulness | Less waste, less ordering in, visible spending |
| Originality | Live kitchen stock, money and nutrition decide the dish together |
| Polish | Simple screens, clear README, short demo |

### Leaderboard points
- Progress: 10 at Started, 30 at Building, 50 at Shipped (latest stage counts)
- Sarvam products really used in code: 10 each for the first three, 5 each after that
- Commits: 5 per day, plus a 15-point bonus for all 5 days
- Live link 10, demo video 10, README with setup steps 5

### Checklist

- [ ] Public GitHub repo, with commits every day
- [ ] Live link that works on a phone
- [ ] Demo video
- [ ] README listing Sarvam products used, languages and data credits
- [ ] Regular progress updates through the hackathon form
- [ ] Social posts tagging @SarvamAI and @SarvamForDevs with #SarvamYearEndHackathon (4 points each, up to 5 a day)
- [ ] Product feedback form (+10 points, once)
- [ ] Same team name used in every update
- [ ] Both members registered on Luma
- [ ] Final submission steps checked on Discord (the website form is **not** the final submission)

### Two-minute demo story
1. Open on the problem: food in the bin and another delivery order. Karthik speaks his grocery list, and it appears neatly sorted.
2. He snaps a packet, and its expiry date fills in.
3. Nanban says: "Your curd expires tomorrow. Curd rice tonight?"
4. He sees the calories and macros, then taps "Cook with me" and follows it in Tamil.
5. He taps "I cooked this". Stock and calories change.
6. He reaches for a third sweet, and Nanban teases him.
7. End on the budget screen: what he spent this month, and how little he wasted.

Every new customer can try a clearly labelled sample kitchen with several months of spending, so the budget chart isn't empty. Judges use the same one.

---

## 8. Security, privacy and safety

- **Protect the Sarvam key.** The repo is public, so the key must never appear in it or in the web page.
- **Collect only what is needed.** Body details, allergies and spending are personal.
- **Keep accounts separate.** Each user sees only their own data.
- **Be open about voice and photos.** Ask before using the mic or camera, explain they are sent to Sarvam, and don't keep recordings or photos ourselves after processing. Say plainly that Sarvam may keep photos for some days, with the real number.
- **Allow deletion** of the account and its data.
- **Allergies:** check every recipe against the user's list with a fixed rule as well as the AI. Remind users to read packet labels too.
- **Food safety:** app dates are a guide. Remind users not to eat food that looks or smells bad, whatever the app says.
- **Health:** calories are estimates, not medical advice. The app is for adults, suggests meals around maintenance level, and points anyone with a medical condition to a doctor or dietitian.

---

## 9. Challenges and solutions

| Challenge | Solution |
|---|---|
| Misheard names or prices | Check-and-save step on every entry |
| Dates on shiny or curved packets are hard to read | Test on day 1, ask for a clear close-up, let users speak the date |
| Label photos don't work well enough | Rely on voice and demo with packets that read reliably |
| AI suggests something not in stock | App checks each ingredient against stock before showing the dish |
| Nutrition numbers are uncertain | Nanban Nutrition Checker: starter list, fixed rules, clear tags, saved results |
| Users stop logging groceries | Very fast voice entry and visible benefits on Home |
| Noisy kitchen | Tap-to-talk, with steps always on screen |
| Slow replies | Show friendly progress messages and keep spoken replies short |
| Credits run out (1,000 per participant) | Use saved results while testing and watch usage daily |
| Too much to finish | Protect the must-have loop and stop adding features on Dec 28 |

---

## 10. How we'll know it works

- Adding 5 items by voice takes under 60 seconds, including checking.
- At least 4 of 5 spoken items are captured correctly.
- No suggestion ever includes an expired item or a listed allergen in testing.
- For 10 common dishes, calories land within about 20% of a trusted published value.
- A first-time user completes the full loop without help.
- 2 or 3 real bachelors try it, with one honest quote in the README.

These are starting targets to adjust after the first tests.

---

## 11. Future possibilities

- Daily reminders on Telegram or WhatsApp
- Shared kitchens for roommates, with split costs
- Scanning a full grocery bill at once
- Weekly meal plans with an automatic shopping list
- Links to grocery delivery apps
- Fitness goals such as weight loss or muscle gain, with expert guidance
- Android and iPhone apps

---

## 12. Decisions and open questions

**Decided**
- Track: Save More Money.
- Demo languages: English and Tamil, and Hindi if someone can check it in time.
- Nutrition: the team's own Nanban Nutrition Checker replaces INDB.

**Still open**
- **Proposed items:** keep or cut each one marked (proposed).

**Useful links**
- USDA FoodData Central (public domain): https://fdc.nal.usda.gov
- Hackathon page: https://www.sarvam.ai/year-end-hackathon
- Hackathon FAQ: https://www.sarvam.ai/year-end-hackathon/faq
- Sarvam documentation: https://docs.sarvam.ai
