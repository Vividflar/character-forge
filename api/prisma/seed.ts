// Demo data for screenshots and the live demo: one account with three heroes.
// Safe to run more than once: it does nothing if the demo user already has characters.
//
//   npx prisma db seed
//
// Demo login: demo@example.com / Password123!  (change or remove before real use)
import { PrismaClient } from '@prisma/client'
import * as bcrypt from 'bcrypt'
import { buildDerived, validateBuild, type CharacterBuild } from '../src/rules/character-rules.js'

const prisma = new PrismaClient()

interface DemoCharacter extends CharacterBuild {
  name: string
  background: string
  notes: string
  damageTaken: number
}

const heroes: DemoCharacter[] = [
  {
    name: 'Elowen Moonshadow',
    race: 'elf',
    characterClass: 'wizard',
    level: 3,
    alignment: 'neutral-good',
    background: 'Sage',
    abilityMethod: 'STANDARD_ARRAY',
    abilities: { strength: 8, dexterity: 13, constitution: 14, intelligence: 15, wisdom: 12, charisma: 10 },
    skills: ['arcana', 'history'],
    notes: 'Carries a battered spellbook that once belonged to her mentor. Terrified of geese.',
    damageTaken: 0,
  },
  {
    name: 'Brynn Ironbloom',
    race: 'dwarf',
    characterClass: 'fighter',
    level: 1,
    alignment: 'lawful-good',
    background: 'Soldier',
    abilityMethod: 'POINT_BUY',
    abilities: { strength: 15, dexterity: 12, constitution: 14, intelligence: 8, wisdom: 10, charisma: 8 },
    skills: ['athletics', 'perception'],
    notes: 'Shield first, questions later.',
    damageTaken: 4,
  },
  {
    name: 'Fenna Thistledown',
    race: 'halfling',
    characterClass: 'rogue',
    level: 5,
    alignment: 'chaotic-neutral',
    background: 'Wanderer',
    abilityMethod: 'ROLLED',
    abilities: { strength: 8, dexterity: 16, constitution: 12, intelligence: 13, wisdom: 10, charisma: 14 },
    skills: ['stealth', 'sleight-of-hand', 'perception', 'deception'],
    notes: 'Owes money to three different guilds.',
    damageTaken: 0,
  },
]

async function main() {
  const email = 'demo@example.com'

  let demo = await prisma.user.findUnique({ where: { email } })
  if (!demo) {
    demo = await prisma.user.create({
      data: { email, name: 'Demo Adventurer', passwordHash: await bcrypt.hash('Password123!', 10) },
    })
  }

  if ((await prisma.character.count({ where: { userId: demo.id } })) > 0) {
    console.log('Demo characters already exist; nothing to do.')
    return
  }

  for (const hero of heroes) {
    const problems = validateBuild(hero)
    if (problems.length > 0) throw new Error(`${hero.name} is not a legal build: ${problems.join('; ')}`)

    const { maxHp } = buildDerived(hero)
    await prisma.character.create({
      data: {
        userId: demo.id,
        name: hero.name,
        race: hero.race,
        characterClass: hero.characterClass,
        level: hero.level,
        alignment: hero.alignment ?? null,
        background: hero.background,
        abilityMethod: hero.abilityMethod,
        ...hero.abilities,
        skills: hero.skills,
        notes: hero.notes,
        currentHp: Math.max(maxHp - hero.damageTaken, 0),
      },
    })
  }

  console.log(`Seeded the demo user and ${heroes.length} characters.`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
