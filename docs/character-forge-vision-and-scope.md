# Character Forge: Vision & Scope

*A solo capstone project. This document states what the project is for, who it serves, what is built, what is deliberately left out, and why.*

---

## 1. Vision

Make creating a legal Dungeons & Dragons 5e character take minutes instead of an evening, and keep that character playable at the table.

Character Forge removes the two things that make a new character painful: the interlinked rules arithmetic, and the fear of getting it wrong. You make the choices; it enforces the rules, does the maths, and gives you a sheet you can roll from, track hit points on and print.

---

## 2. The problem

Building a 5e character means making a chain of decisions where each one changes the numbers elsewhere:

* Ability scores can be set three different ways (standard array, point buy with a 27-point budget, or rolling 4d6 and dropping the lowest), each with its own rules.
* The chosen race adds bonuses to some scores, and every score becomes a modifier (`floor((score - 10) / 2)`).
* The chosen class decides the hit die, which saving throws are proficient, and a fixed number of skills drawn from a class-specific list.
* Level changes the proficiency bonus and hit points, which depend on the Constitution modifier at every level.

On paper nothing checks any of this. One wrong modifier silently corrupts a saving throw, a skill and the hit point total, and the mistake is usually found mid-game. New players face the whole rulebook at once; experienced players still lose time to repeating the same arithmetic.

---

## 3. Who it is for

| User | Situation | What they need |
| :--- | :--- | :--- |
| **The first-time player** | Joining a game, has never built a character | Guidance that makes an illegal character impossible; a fast start |
| **The returning player or game master** | Needs a character in a hurry: a one-shot, a replacement hero, an NPC | One click to a complete legal character they can adjust |
| **The player at the table** | Mid-session, often on a phone | A sheet that shows the numbers, rolls checks, tracks hit points and prints cleanly |

---

## 4. Goals and how success is judged

| Goal | How it is judged |
| :--- | :--- |
| **A legal character is always the only kind that can be saved** | Server-side validation; 500 randomly generated characters all pass the validator (automated test) |
| **The numbers on the sheet are always right** | Unit tests of every calculation against hand-worked examples |
| **A new user can create a character quickly** | Target: under 5 minutes for a first-time user. Measure this by timing 3 to 5 classmates or friends and recording the result here. |
| **One person's characters stay private** | End-to-end tests: another user gets 404 on read, edit and delete |
| **Usable at the table** | Works on a phone with no sideways scrolling; prints without navigation (checked in a real browser) |

---

## 5. Scope

### In scope: version 1 (built and tested)

| Area | What exists |
| :--- | :--- |
| **Accounts** | Register, log in (JWT), stay logged in across refreshes, log out; passwords hashed with bcrypt; login rate-limited |
| **Character creation** | Name, race, class, level 1 to 20, alignment, background, notes; the three ability score methods; class skill selection |
| **Rules enforcement** | Server rejects unknown races or classes, overspent point buy, a wrong standard array, impossible rolls, the wrong number of skills, skills not on the class list |
| **The calculated sheet** | Final scores with racial bonuses, modifiers, proficiency bonus, six saving throws, all 18 skills, armour class (unarmoured), initiative, speed, passive Perception, maximum hit points |
| **Generator** | One click produces a complete, legal level 1 hero, with the best scores dealt to the class's main abilities; works without an account |
| **Play tools** | Roll any check, save or skill (with natural 1 and 20 callouts); a dice tray for notation like `2d6+3`; a hit point tracker (damage, healing, full heal) |
| **Output** | Print / save as PDF with a print stylesheet |
| **Management** | List, view, edit and delete your own characters |
| **Quality** | Unit tests, end-to-end tests, frontend flow tests, CI, responsive design |

### Planned: version 2 (designed for, not built)

Equipment and armour (armour class from what is worn), spell lists and spell slots, racial traits, ability score improvements when levelling up, and the missing SRD race (Half-Elf, whose flexible bonuses need an extra choice step).

### Planned: version 3

A read-only share link, a campaign or party view, and an official-style PDF export.

### Out of scope (a deliberate choice)

| Not doing | Why |
| :--- | :--- |
| **Content from books beyond the free SRD 5.1** | The SRD is licensed for reuse (CC BY 4.0); other books are not |
| **Running a game (maps, combat tracking, chat)** | A different product; this one stays a character tool |
| **Native mobile apps** | A responsive web app already works on a phone |
| **Verifying that rolled dice were really rolled** | Cannot be proven by a server; documented as a known limit |

---

## 6. Key user journeys

* **Quick start (logged out):** open the home page → click "Roll a random hero" → see a complete hero → register to save it.
* **Build by hand:** new character → choose race and class → pick an ability score method → pick skills → create → land on the sheet.
* **At the table:** open the sheet → roll a check → take 5 damage → heal → print.
* **Revise:** edit → change level → the sheet and hit points recalculate.

---

## 7. Requirements and acceptance criteria

| # | As a... | I want to... | Accepted when |
| :--- | :--- | :--- | :--- |
| 1 | player | build a character with point buy | The page shows points remaining, stops me exceeding 27, and the server rejects an overspend |
| 2 | player | pick skills for my class | I can choose exactly the number my class gets, only from its list |
| 3 | player | see the calculated sheet | Modifiers, saves, skills and hit points match hand-worked values |
| 4 | player | roll a check from the sheet | The d20 plus the right modifier appears in a history, with a natural 20 or 1 flagged |
| 5 | player | track hit points | Damage and healing persist, and hit points never exceed the maximum or fall below zero |
| 6 | visitor | try the generator without signing up | A random hero appears with no account |
| 7 | account holder | keep my characters private | A different account gets "not found" on my character |
| 8 | player | print my sheet | The printout has no navigation or buttons |
| 9 | any user | use it on my phone | No sideways scrolling on the main pages |

**Non-functional requirements:** passwords hashed (bcrypt); tokens verified on every protected request; ownership checked on every character query; login rate limited (5 a minute); CORS restricted to the deployed frontend in production; form fields labelled and keyboard operable.

---

## 8. How it is built, and why

```text
React app ──HTTP + JWT──▶ NestJS API ──Prisma──▶ PostgreSQL
 (pages, forms)            (auth, characters, rules)
        ▲                        │
        └─ GET /rules/reference ─┘   the rules live in one place
```

| Decision | Reasoning | Trade-off |
| :--- | :--- | :--- |
| **Rules as pure functions** | Depend only on inputs, so they can be tested exhaustively and reused by validation, the sheet and the generator | None worth noting |
| **Store the choices, calculate the rest** | Modifiers, hit points and so on can never drift out of date | A little computation on every read |
| **Rules data in code, not the database** | Fixed, read-only game data; ships with each deploy, needs no migrations | Adding a class means a deploy |
| **React reads the rules from the API** | One source of truth | One extra request on load |
| **Two layers of validation** | DTOs check the request's shape; `validateBuild` checks it is legal D&D, judging the character after an edit | More code than shape-checking alone |
| **404, not 403, for someone else's character** | Never confirms that an id exists | Slightly less specific error |
| **Owner and starting hit points come from the server** | A client can't claim another account or start wounded | None |

**Data model:** `User` (email, name, password hash) has many `Character` (race, class, level, alignment, background, ability method, six base scores, skill list, current hit points, notes). Only choices are stored.

---

## 9. Rules coverage (honest)

| Rule | Status |
| :--- | :--- |
| **Ability modifiers, proficiency bonus by level** | Implemented and tested |
| **Standard array, point buy, rolled scores** | Implemented and tested |
| **Racial ability bonuses** | Implemented for 8 SRD races (Half-Elf excluded, see above) |
| **Class hit die, saving throw proficiencies, skill lists and counts** | Implemented for all 12 SRD classes |
| **Hit points at any level** | Implemented (maximum at level 1, average thereafter) |
| **Armour class** | Unarmoured only (10 + Dexterity) |
| **Racial traits, class features, spells, equipment, levelling choices** | Not yet |

---

## 10. Risks and how they are handled

| Risk | Handling |
| :--- | :--- |
| **Rules data entered wrongly** | The reference data was typed from the SRD 5.1 and should be spot-checked against the SRD document before you claim it is exact. Check each class's skill list and count, and each race's bonuses, speed and each class's hit die. A mistake is one line in `api/src/rules/data.ts` |
| **Licensing** | Only SRD 5.1 content is used, with the required attribution in the README |
| **Scope creep** | The in-scope, planned and out-of-scope lists above; new ideas go to the roadmap, not into this version |
| **Security** | Hashed passwords, token checks, ownership checks, rate limiting, CORS; token kept in localStorage is a known trade-off |
| **Free hosting sleeps** | Documented; open the API before a demo |
| **Deployed version differs from the repository** | CI runs the tests and builds on every push |

---

## 11. Roadmap

| Phase | Contents | Outcome |
| :--- | :--- | :--- |
| **1 (done)** | Everything in section 5, "In scope" | A complete, tested character builder and sheet |
| **2** | Equipment and armour class, spells, ability score improvements, Half-Elf | A character you can play at higher levels |
| **3** | Share link, party view, official-style PDF | Use by a whole table |

---

## Presenting the project

### The 30-second version

> "Character Forge is a D&D character sheet generator. Creating a 5e character means a chain of linked rules, so mistakes are easy and silent. You make the choices; the app enforces the rules on the server, does all the maths, and gives you a sheet you can roll from, track hit points on and print. It has a one-click generator, accounts so your heroes are private, and tests that check the rules and the access control."

### A 5 to 7 minute demo

| Time | Show | Say |
| :--- | :--- | :--- |
| **0:00** | Home page → Roll a random hero | The problem in one line, and that it works without an account |
| **1:00** | Log in as the demo user → My characters | Accounts; each person sees only their own heroes |
| **1:45** | New character → point buy | The budget counter; the server enforces it too, so the UI is a convenience, not the security |
| **3:00** | Open the sheet | Everything here is calculated, not stored; roll a check, take damage |
| **4:00** | Edit the level | The sheet and hit points recalculate: that is why only choices are stored |
| **4:45** | Print preview | The print stylesheet |
| **5:15** | The test results and the green CI run | The riskiest logic is tested: the rules, and who can see whose character |
| **6:00** | The roadmap | What is built, what is next, and what was left out on purpose |

### Questions to be ready for

| Question | A good answer |
| :--- | :--- |
| **Why not store modifiers and hit points?** | They are derived from the choices. Stored copies could disagree after an edit, so they are calculated on every read. |
| **Why is the rules data in code, not the database?** | It is fixed game data. In code it deploys with the app, needs no migrations and is unit tested. The cost is that adding a class is a deploy. |
| **How do you stop someone editing another person's character?** | The owner comes from the JWT, never the request body, and every query checks ownership. Another user gets a 404, tested end to end. |
| **Why 404 instead of 403?** | A 403 would confirm the id exists. |
| **What does the server check that the UI already checks?** | Everything. The UI is for convenience; the server is the authority, because anyone can call the API directly. |
| **What is the hardest part?** | Getting validation right when an edit changes only part of a character: a class change must also re-check the skills, so the server validates the character as it would be after the edit. |
| **What can't it verify?** | Rolled scores can only be checked to be possible (3 to 18), not that the dice were really rolled. |
| **Why did you choose this project?** | Your own answer here: why D&D, and what you wanted to learn or show. |
| **What would you do with another week?** | Equipment and armour class, then spells, then levelling choices. |
| **How do you know the rules are right?** | Hand-worked unit tests, a 500-character generator test, and a spot-check of the data against the SRD. |
