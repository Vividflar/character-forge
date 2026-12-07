import { validateBuild } from './character-rules.js';
import { type Rng } from './dice.js';
import { generateRandomCharacter } from './random-character.js';

const seeded =
  (seed: number): Rng =>
  () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

describe('generateRandomCharacter', () => {
  it('always produces a character that passes validation', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const character = generateRandomCharacter(seeded(seed));
      expect(validateBuild(character), `seed ${seed}`).toEqual([]);
    }
  });

  it('gives the same character for the same seed', () => {
    expect(generateRandomCharacter(seeded(99))).toEqual(
      generateRandomCharacter(seeded(99)),
    );
  });

  it('varies between seeds', () => {
    const names = new Set(
      Array.from(
        { length: 50 },
        (_, i) => generateRandomCharacter(seeded(i + 1)).name,
      ),
    );
    expect(names.size).toBeGreaterThan(30);
  });

  it("puts the best score into the class's main ability", () => {
    const wizard = Array.from({ length: 500 }, (_, i) =>
      generateRandomCharacter(seeded(i + 1)),
    ).find((c) => c.characterClass === 'wizard')!;
    expect(wizard.abilities.intelligence).toBe(15);
    const fighter = Array.from({ length: 500 }, (_, i) =>
      generateRandomCharacter(seeded(i + 1)),
    ).find((c) => c.characterClass === 'fighter')!;
    expect(fighter.abilities.strength).toBe(15);
  });

  it('uses the standard array and starts at level 1', () => {
    const character = generateRandomCharacter(seeded(5));
    expect(character.abilityMethod).toBe('STANDARD_ARRAY');
    expect(character.level).toBe(1);
    expect(Object.values(character.abilities).sort((a, b) => b - a)).toEqual([
      15, 14, 13, 12, 10, 8,
    ]);
  });
});
