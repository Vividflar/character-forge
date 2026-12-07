import {
  ABILITIES,
  ALIGNMENTS,
  MAX_LEVEL,
  POINT_BUY_BUDGET,
  POINT_BUY_COSTS,
  SKILLS,
  STANDARD_ARRAY,
  findClass,
  findRace,
  type Ability,
  type AbilityScores,
} from './data.js';

// All the game maths lives here as pure functions: they depend only on their
// arguments, touch no database and have no side effects, so they are easy to test.

export type AbilityMethodName = 'POINT_BUY' | 'STANDARD_ARRAY' | 'ROLLED';

export interface CharacterBuild {
  race: string;
  characterClass: string;
  level: number;
  alignment?: string | null;
  abilityMethod: AbilityMethodName;
  abilities: AbilityScores; // base scores, before racial bonuses
  skills: string[];
}

/** 10 -> 0, 12 -> +1, 8 -> -1 (rounds down, so 9 is -1 and 11 is 0) */
export function abilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

/** +2 at levels 1-4, +3 at 5-8, ... +6 at 17-20 */
export function proficiencyBonus(level: number): number {
  return 2 + Math.floor((level - 1) / 4);
}

/** Total points a set of base scores costs, or null if any score isn't buyable (outside 8-15) */
export function pointBuyTotal(scores: number[]): number | null {
  let total = 0;
  for (const score of scores) {
    const cost = POINT_BUY_COSTS[score];
    if (cost === undefined) return null;
    total += cost;
  }
  return total;
}

export function applyRacialBonuses(
  base: AbilityScores,
  raceKey: string,
): AbilityScores {
  const race = findRace(raceKey);
  const result = { ...base };
  if (race) {
    for (const ability of ABILITIES)
      result[ability] += race.bonuses[ability] ?? 0;
  }
  return result;
}

/**
 * Hit points: level 1 gets the maximum of the hit die; every later level adds
 * the die's average (rounded up). Constitution applies to every level, and
 * a level never gives less than 1 hit point.
 */
export function maxHitPoints(
  hitDie: number,
  level: number,
  constitutionModifier: number,
): number {
  const first = Math.max(1, hitDie + constitutionModifier);
  const perLevel = Math.max(
    1,
    Math.floor(hitDie / 2) + 1 + constitutionModifier,
  );
  return first + (level - 1) * perLevel;
}

/** Everything wrong with a proposed character, as readable messages. Empty means valid. */
export function validateBuild(build: CharacterBuild): string[] {
  const errors: string[] = [];

  const race = findRace(build.race);
  if (!race) errors.push(`Unknown race "${build.race}"`);

  const characterClass = findClass(build.characterClass);
  if (!characterClass) errors.push(`Unknown class "${build.characterClass}"`);

  if (
    !Number.isInteger(build.level) ||
    build.level < 1 ||
    build.level > MAX_LEVEL
  ) {
    errors.push(`Level must be a whole number from 1 to ${MAX_LEVEL}`);
  }

  if (build.alignment && !ALIGNMENTS.some((a) => a.key === build.alignment)) {
    errors.push(`Unknown alignment "${build.alignment}"`);
  }

  const scores = ABILITIES.map((a) => build.abilities[a]);
  switch (build.abilityMethod) {
    case 'POINT_BUY': {
      const total = pointBuyTotal(scores);
      if (total === null) {
        errors.push('Point buy scores must each be between 8 and 15');
      } else if (total > POINT_BUY_BUDGET) {
        errors.push(
          `Point buy costs ${total} points, but the limit is ${POINT_BUY_BUDGET}`,
        );
      }
      break;
    }
    case 'STANDARD_ARRAY': {
      const sortedScores = [...scores].sort((a, b) => b - a);
      const sortedArray = [...STANDARD_ARRAY].sort((a, b) => b - a);
      if (sortedScores.join(',') !== sortedArray.join(',')) {
        errors.push(
          `Standard array scores must be exactly ${STANDARD_ARRAY.join(', ')}, one per ability`,
        );
      }
      break;
    }
    case 'ROLLED': {
      // 4d6-drop-lowest can only produce 3 to 18. (The server can't verify the dice were
      // really rolled, only that the numbers are possible.)
      if (scores.some((s) => !Number.isInteger(s) || s < 3 || s > 18)) {
        errors.push('Rolled scores must each be between 3 and 18');
      }
      break;
    }
    default:
      errors.push(`Unknown ability score method "${build.abilityMethod}"`);
  }

  if (characterClass) {
    const { count, options } = characterClass.skillChoices;
    const unique = new Set(build.skills);
    if (unique.size !== build.skills.length) {
      errors.push('Skills must not be repeated');
    }
    const notAllowed = build.skills.filter((s) => !options.includes(s));
    if (notAllowed.length > 0) {
      errors.push(
        `${characterClass.name}s can't choose these skills: ${notAllowed.join(', ')}`,
      );
    } else if (build.skills.length !== count) {
      errors.push(`${characterClass.name}s choose exactly ${count} skills`);
    }
  }

  return errors;
}

export interface DerivedStats {
  finalScores: AbilityScores;
  modifiers: Record<Ability, number>;
  proficiencyBonus: number;
  hitDie: number;
  maxHp: number;
  armorClass: number;
  initiative: number;
  speed: number;
  passivePerception: number;
  savingThrows: { ability: Ability; modifier: number; proficient: boolean }[];
  skills: {
    key: string;
    name: string;
    ability: Ability;
    modifier: number;
    proficient: boolean;
  }[];
}

/** All the numbers on the sheet, worked out from the stored choices (never stored themselves). */
export function buildDerived(build: CharacterBuild): DerivedStats {
  const race = findRace(build.race);
  const characterClass = findClass(build.characterClass);
  if (!race || !characterClass) {
    throw new Error(
      'buildDerived needs a valid race and class; run validateBuild first',
    );
  }

  const finalScores = applyRacialBonuses(build.abilities, build.race);
  const modifiers = Object.fromEntries(
    ABILITIES.map((a) => [a, abilityModifier(finalScores[a])]),
  ) as Record<Ability, number>;
  const bonus = proficiencyBonus(build.level);

  const skills = SKILLS.map((skill) => {
    const proficient = build.skills.includes(skill.key);
    return {
      key: skill.key,
      name: skill.name,
      ability: skill.ability,
      proficient,
      modifier: modifiers[skill.ability] + (proficient ? bonus : 0),
    };
  });

  return {
    finalScores,
    modifiers,
    proficiencyBonus: bonus,
    hitDie: characterClass.hitDie,
    maxHp: maxHitPoints(
      characterClass.hitDie,
      build.level,
      modifiers.constitution,
    ),
    armorClass: 10 + modifiers.dexterity, // unarmoured; armour isn't modelled yet
    initiative: modifiers.dexterity,
    speed: race.speed,
    passivePerception:
      10 + (skills.find((s) => s.key === 'perception')?.modifier ?? 0),
    savingThrows: ABILITIES.map((ability) => {
      const proficient = characterClass.savingThrows.includes(ability);
      return {
        ability,
        proficient,
        modifier: modifiers[ability] + (proficient ? bonus : 0),
      };
    }),
    skills,
  };
}
