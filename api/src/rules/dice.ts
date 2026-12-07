// Dice rolling with an injectable random function, so tests can make "random" predictable.

export type Rng = () => number; // returns a number from 0 (inclusive) to 1 (exclusive), like Math.random

export interface DiceNotation {
  count: number;
  sides: number;
  modifier: number;
}

export interface DiceResult extends DiceNotation {
  notation: string;
  rolls: number[];
  total: number;
}

const NOTATION = /^(\d{0,2})d(\d{1,3})([+-]\d{1,3})?$/i;
export const MAX_DICE = 20;
export const MAX_SIDES = 100;

/** "2d6+3" -> { count: 2, sides: 6, modifier: 3 }; "d20" means one die. Returns null if it isn't valid dice notation. */
export function parseDice(notation: string): DiceNotation | null {
  const match = NOTATION.exec(notation.trim());
  if (!match) return null;

  const count = match[1] === '' ? 1 : Number(match[1]);
  const sides = Number(match[2]);
  const modifier = match[3] ? Number(match[3]) : 0;
  if (count < 1 || count > MAX_DICE || sides < 2 || sides > MAX_SIDES)
    return null;
  return { count, sides, modifier };
}

export function rollDie(sides: number, rng: Rng = Math.random): number {
  return Math.floor(rng() * sides) + 1;
}

export function rollDice(notation: string, rng: Rng = Math.random): DiceResult {
  const parsed = parseDice(notation);
  if (!parsed)
    throw new RangeError(
      `"${notation}" is not valid dice notation (try 2d6+3)`,
    );

  const rolls = Array.from({ length: parsed.count }, () =>
    rollDie(parsed.sides, rng),
  );
  const total = rolls.reduce((sum, r) => sum + r, 0) + parsed.modifier;
  return { notation: notation.trim().toLowerCase(), ...parsed, rolls, total };
}

export interface AbilityRoll {
  rolls: number[]; // all four dice
  dropped: number; // the lowest die, which doesn't count
  total: number;
}

/** Roll 4d6 and drop the lowest die: the classic way to generate one ability score. */
export function rollAbilityScore(rng: Rng = Math.random): AbilityRoll {
  const rolls = Array.from({ length: 4 }, () => rollDie(6, rng));
  const dropped = Math.min(...rolls);
  return { rolls, dropped, total: rolls.reduce((s, r) => s + r, 0) - dropped };
}

export function rollAbilityScores(rng: Rng = Math.random): AbilityRoll[] {
  return Array.from({ length: 6 }, () => rollAbilityScore(rng));
}
