import {
  parseDice,
  rollAbilityScore,
  rollAbilityScores,
  rollDice,
  rollDie,
  type Rng,
} from './dice.js';

// A "random" function that returns a fixed list of die faces, so results are predictable
const facesRng = (faces: number[], sides: number): Rng => {
  let i = 0;
  return () => (faces[i++ % faces.length] - 0.5) / sides;
};

// A small seeded generator (mulberry32) for statistical checks that must be repeatable
const seeded =
  (seed: number): Rng =>
  () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

describe('parseDice', () => {
  it('reads count, sides and modifier', () => {
    expect(parseDice('2d6+3')).toEqual({ count: 2, sides: 6, modifier: 3 });
    expect(parseDice('1d20-2')).toEqual({ count: 1, sides: 20, modifier: -2 });
    expect(parseDice(' 4D8 ')).toEqual({ count: 4, sides: 8, modifier: 0 });
  });
  it('treats d20 as one die', () => {
    expect(parseDice('d20')).toEqual({ count: 1, sides: 20, modifier: 0 });
  });
  it.each([
    '',
    'abc',
    '2d',
    '2d6+',
    '2x6',
    '0d6',
    '21d6',
    '2d1',
    '2d101',
    '2d6+3+4',
  ])('rejects "%s"', (notation) => {
    expect(parseDice(notation)).toBeNull();
  });
});

describe('rollDie', () => {
  it('maps the random number onto 1..sides', () => {
    expect(rollDie(20, () => 0)).toBe(1);
    expect(rollDie(20, () => 0.9999)).toBe(20);
  });
  it('only ever returns faces that exist, and every face turns up', () => {
    const rng = seeded(42);
    const seen = new Set<number>();
    for (let i = 0; i < 5000; i++) {
      const roll = rollDie(20, rng);
      expect(roll).toBeGreaterThanOrEqual(1);
      expect(roll).toBeLessThanOrEqual(20);
      seen.add(roll);
    }
    expect(seen.size).toBe(20);
  });
});

describe('rollDice', () => {
  it('adds up the dice and the modifier', () => {
    const result = rollDice('2d6+3', facesRng([4, 5], 6));
    expect(result).toMatchObject({
      rolls: [4, 5],
      modifier: 3,
      total: 12,
      notation: '2d6+3',
    });
  });
  it('handles a negative modifier', () => {
    expect(rollDice('1d20-2', facesRng([10], 20)).total).toBe(8);
  });
  it('throws on bad notation', () => {
    expect(() => rollDice('nonsense')).toThrow(RangeError);
  });
});

describe('rollAbilityScore (4d6, drop the lowest)', () => {
  it('drops the lowest die', () => {
    expect(rollAbilityScore(facesRng([1, 6, 3, 4], 6))).toEqual({
      rolls: [1, 6, 3, 4],
      dropped: 1,
      total: 13,
    });
  });
  it('keeps all dice when they match', () => {
    expect(rollAbilityScore(facesRng([6, 6, 6, 6], 6)).total).toBe(18);
    expect(rollAbilityScore(facesRng([1, 1, 1, 1], 6)).total).toBe(3);
  });
  it('always lands between 3 and 18, and gives six scores at a time', () => {
    const rng = seeded(7);
    for (let i = 0; i < 500; i++) {
      const { total } = rollAbilityScore(rng);
      expect(total).toBeGreaterThanOrEqual(3);
      expect(total).toBeLessThanOrEqual(18);
    }
    expect(rollAbilityScores(rng)).toHaveLength(6);
  });
});
