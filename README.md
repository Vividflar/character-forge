# Character Forge

A full-stack **Dungeons & Dragons 5e character sheet generator**. Build a hero step by step (or roll one up in a click), save it to your account, track hit points through a fight, roll checks right from the sheet, and print it for the table.

> **Live app:** _add your Vercel URL here_ · **API:** _add your Render URL here_ · **Demo login:** `demo@example.com` / `Password123!` (after running the demo seed, see below)

![Home page](docs/screenshots/home.png)

> **Project vision, scope and roadmap:** see [docs/VISION_AND_SCOPE.md](docs/VISION_AND_SCOPE.md).

## Features

- **Character builder** with the three standard ways to set ability scores: **standard array**, **point buy** (27-point budget enforced) and **rolled** (4d6, drop the lowest, rolled on the server)
- **Rules enforced on the server**: race and class must exist, skills must come from the class's list (and be the right number), point-buy spending and the standard array are verified, level is 1 to 20
- **A sheet that does the maths**: modifiers, racial bonuses, proficiency bonus, saving throws, all 18 skills, armour class, initiative, speed, passive Perception and hit points at any level
- **Random hero generator** (advanced feature): one click produces a complete, legal character, with the standard array dealt out to suit the class. Use it on the home page without an account, in the builder, or "Quick random hero" to roll and save in one go
- **Play tools**: roll any ability check, saving throw or skill from the sheet (with natural 1 / natural 20 callouts), a dice tray for any notation like `2d6+3`, and a hit point tracker with damage and healing
- **Print / save as PDF**: a print stylesheet hides the navigation and buttons for a clean paper sheet ([example](docs/screenshots/character-sheet-print-example.pdf))
- **Accounts**: register and log in with a JWT; every character belongs to its owner and nobody else can read, edit or delete it
- **Responsive** on phones, tablets and desktops

| Builder | Character sheet |
|---|---|
| ![Builder](docs/screenshots/builder.png) | ![Character sheet](docs/screenshots/character-sheet.png) |

| My characters | On a phone |
|---|---|
| ![My characters](docs/screenshots/my-characters.png) | ![Sheet on a phone](docs/screenshots/character-sheet-phone.png) |

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Tailwind CSS 4, axios |
| Backend | NestJS 12 (TypeScript), class-validator, Passport JWT, bcrypt, @nestjs/throttler |
| Database | PostgreSQL (Neon) with Prisma ORM |
| Testing | Vitest, @nestjs/testing, supertest, React Testing Library |
| Deployment | Render (API), Vercel (client), Neon (database), GitHub Actions (CI) |

## How it fits together

```
React app (client/)  ──HTTP + JWT──▶  NestJS API (api/)  ──Prisma──▶  PostgreSQL
  pages, forms, sheet                  auth, characters, rules          users, characters
        ▲                                   │
        └──── reads race/class/skill data ──┘   (GET /rules/reference: the rules live in one place)
```

```
api/
  prisma/schema.prisma          User and Character models, AbilityMethod enum
  prisma/seed.ts                optional demo user with three heroes
  src/rules/                    the game rules as pure functions (data, calculations, dice, random generator)
  src/characters/               CRUD routes, owner-only
  src/auth/  src/users/         register, login, JWT strategy, profile
  test/                         end-to-end tests
client/
  src/context/                  AuthContext (JWT + user), ReferenceContext (game data)
  src/components/               ability score editor, skill picker, character form, navbar...
  src/pages/                    home, login, register, my characters, builder, sheet
```

## Getting started

You need **Node.js 22 or newer** and a PostgreSQL database. The easiest is a free [Neon](https://neon.tech) project. Use a **new** database for this app.

```bash
# 1. API
cd api
npm install                      # also generates the Prisma client
cp .env.example .env             # then fill in DATABASE_URL and JWT_SECRET
npx prisma migrate dev           # creates the tables (first run: name it "init")
npx prisma db seed               # optional: demo user + 3 characters
npm run start:dev                # http://localhost:3000

# 2. Client (in a second terminal)
cd client
npm install
cp .env.example .env             # VITE_API_URL=http://localhost:3000
npm run dev                      # http://localhost:5173
```

Generate a strong `JWT_SECRET` with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`.
Demo account after seeding: `demo@example.com` / `Password123!`.

## Testing

```bash
cd api
npm test                         # unit tests: rules, dice, random generator, characters service (mocked Prisma)
npm run test:e2e                 # end-to-end: real HTTP requests through routing, guards and validation

cd client
npm test                         # the app's main flows with a fake API: auth, builder, sheet, dice
```

The tests go after the riskiest logic:

- **The rules** (`api/src/rules/*.spec.ts`): modifiers, proficiency by level, point-buy costs, hit points, every validation rule, the calculated sheet, and 500 randomly generated characters that must all be legal.
- **Access control** (`api/test/characters.e2e-spec.ts`): every character route returns 401 without a token; another user's character returns 404 for read, edit and delete; a `userId` sent in the body is ignored.
- **Business rules through HTTP**: illegal builds are rejected with every problem listed, hit points can never go above the maximum or below zero, and a change that makes a build illegal (changing class but not skills) is refused.
- The e2e tests swap the database for an in-memory fake (`api/test/helpers/fake-prisma.ts`), so they run anywhere with no setup. They test the HTTP layer; they do not test Prisma or Postgres themselves.

GitHub Actions runs all three suites and both builds on every push (`.github/workflows/ci.yml`).

## API reference

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | - | Liveness check for the host |
| POST | `/auth/register` | - | `{ email, name, password }`; password hashed with bcrypt |
| POST | `/auth/login` | - | Returns `{ access_token }`; limited to 5 attempts a minute |
| GET | `/users/profile` | JWT | The logged-in user |
| GET | `/rules/reference` | - | Races, classes, skills, alignments, point-buy costs, standard array |
| GET | `/rules/random-character` | - | A complete legal level 1 character (not saved) |
| POST | `/rules/roll-abilities` | - | Six rolls of 4d6, lowest die dropped |
| POST | `/rules/roll` | - | `{ notation: "2d6+3" }`; up to 20 dice, 100 sides |
| GET | `/characters` | JWT | The user's own characters, with their calculated sheets |
| POST | `/characters` | JWT | Create a character (validated against the 5e rules) |
| GET | `/characters/:id` | JWT | One of the user's characters |
| PATCH | `/characters/:id` | JWT | Edit; also how current HP is tracked (clamped to 0..max) |
| DELETE | `/characters/:id` | JWT | Delete one of the user's characters |

## Design decisions

- **The rules are pure functions** (`api/src/rules/`). They depend only on their inputs, touch no database and have no side effects, so they are easy to test exhaustively and safe to reuse in the generator, the validation and the sheet.
- **Store the choices, calculate the rest.** The database holds race, class, level, base scores and chosen skills. Modifiers, hit points, saving throws and so on are calculated from those every time they are read, so they can never drift out of date (changing a level or a score is always consistent).
- **The rules data lives in code, not in the database.** Races and classes are fixed, read-only game data. In code it ships with every deploy, needs no migrations and can be unit tested. The trade-off is that adding a class means a deploy rather than a data change. The React app reads it from `GET /rules/reference`, so the rules are defined in exactly one place.
- **Validation in two layers.** DTOs with class-validator check the *shape* of a request (types, lengths); `validateBuild` checks whether it is *legal D&D*, and always judges the character as it would be *after* an edit, not just the changed fields.
- **Someone else's character looks like a missing one.** The API answers 404, not 403, so it never confirms which ids exist.
- **The server never trusts the client for ownership or health.** The owner comes from the JWT, never from the body, and a new character always starts at full hit points.

### Known limits

- Rolled ability scores are checked to be *possible* (3 to 18) but the server cannot prove the dice were really rolled.
- Armour, weapons, spells, racial traits and levelling choices (ability score improvements, subclasses) are not modelled yet, and armour class assumes no armour.
- The JWT is kept in `localStorage`, which is simple but readable by any script on the page; a production app would prefer an httpOnly cookie.

## Roadmap

Equipment and armour class from armour, spell lists and slots, ability score improvements on levelling up, sharing a read-only character link, a campaign/party view, and PDF export of the official-style sheet.

## Attribution

This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.

Character Forge is an independent project and is not affiliated with or endorsed by Wizards of the Coast.
