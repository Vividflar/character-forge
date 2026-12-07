import {
  abilityModifier,
  applyRacialBonuses,
  buildDerived,
  maxHitPoints,
  pointBuyTotal,
  proficiencyBonus,
  validateBuild,
  type CharacterBuild,
} from './character-rules.js';

// An elven wizard built with the standard array: INT 15, CON 14, DEX 13, WIS 12, CHA 10, STR 8
const wizard = (): CharacterBuild => ({
  race: 'elf',
  characterClass: 'wizard',
  level: 1,
  alignment: 'neutral-good',
  abilityMethod: 'STANDARD_ARRAY',
  abilities: {
    strength: 8,
    dexterity: 13,
    constitution: 14,
    intelligence: 15,
    wisdom: 12,
    charisma: 10,
  },
  skills: ['arcana', 'history'],
});

describe('abilityModifier', () => {
  it.each([
    [1, -5],
    [8, -1],
    [9, -1],
    [10, 0],
    [11, 0],
    [12, 1],
    [15, 2],
    [18, 4],
    [20, 5],
  ])('score %i gives modifier %i', (score, expected) => {
    expect(abilityModifier(score)).toBe(expected);
  });
});

describe('proficiencyBonus', () => {
  it.each([
    [1, 2],
    [4, 2],
    [5, 3],
    [8, 3],
    [9, 4],
    [12, 4],
    [13, 5],
    [16, 5],
    [17, 6],
    [20, 6],
  ])('level %i gives +%i', (level, expected) => {
    expect(proficiencyBonus(level)).toBe(expected);
  });
});

describe('pointBuyTotal', () => {
  it('costs nothing when everything is 8', () => {
    expect(pointBuyTotal([8, 8, 8, 8, 8, 8])).toBe(0);
  });
  it('adds up the cost of each score', () => {
    expect(pointBuyTotal([15, 15, 15, 8, 8, 8])).toBe(27);
    expect(pointBuyTotal([13, 13, 13, 12, 12, 12])).toBe(27);
  });
  it('returns null when a score cannot be bought', () => {
    expect(pointBuyTotal([16, 8, 8, 8, 8, 8])).toBeNull();
    expect(pointBuyTotal([7, 8, 8, 8, 8, 8])).toBeNull();
  });
});

describe('applyRacialBonuses', () => {
  const base = {
    strength: 10,
    dexterity: 10,
    constitution: 10,
    intelligence: 10,
    wisdom: 10,
    charisma: 10,
  };

  it('adds the race bonuses', () => {
    expect(applyRacialBonuses(base, 'elf').dexterity).toBe(12);
    expect(applyRacialBonuses(base, 'half-orc')).toMatchObject({
      strength: 12,
      constitution: 11,
    });
  });
  it('gives humans +1 to everything', () => {
    expect(Object.values(applyRacialBonuses(base, 'human'))).toEqual([
      11, 11, 11, 11, 11, 11,
    ]);
  });
  it('does not change the original scores', () => {
    applyRacialBonuses(base, 'elf');
    expect(base.dexterity).toBe(10);
  });
  it('leaves scores alone for an unknown race', () => {
    expect(applyRacialBonuses(base, 'nonsense')).toEqual(base);
  });
});

describe('maxHitPoints', () => {
  it('gives the full hit die at level 1, plus Constitution', () => {
    expect(maxHitPoints(6, 1, 2)).toBe(8); // wizard
    expect(maxHitPoints(12, 1, 0)).toBe(12); // barbarian
  });
  it('adds the average roll (rounded up) plus Constitution for each later level', () => {
    // fighter d10, CON +2: 12 at level 1, then 8 per level
    expect(maxHitPoints(10, 5, 2)).toBe(12 + 4 * 8);
  });
  it('never gives less than 1 hit point per level', () => {
    expect(maxHitPoints(6, 1, -5)).toBe(1);
    expect(maxHitPoints(6, 3, -5)).toBe(3);
  });
});

describe('validateBuild', () => {
  it('accepts a legal character', () => {
    expect(validateBuild(wizard())).toEqual([]);
  });

  it('rejects an unknown race, class or alignment', () => {
    expect(validateBuild({ ...wizard(), race: 'gnoll' })).toContain(
      'Unknown race "gnoll"',
    );
    expect(
      validateBuild({ ...wizard(), characterClass: 'artificer' }),
    ).toContain('Unknown class "artificer"');
    expect(validateBuild({ ...wizard(), alignment: 'whatever' })).toContain(
      'Unknown alignment "whatever"',
    );
  });

  it.each([0, 21, 1.5, -3])('rejects level %s', (level) => {
    expect(validateBuild({ ...wizard(), level }).join(' ')).toMatch(
      /Level must be/,
    );
  });

  describe('point buy', () => {
    const pointBuy = (scores: number[]): CharacterBuild => ({
      ...wizard(),
      abilityMethod: 'POINT_BUY',
      abilities: {
        strength: scores[0],
        dexterity: scores[1],
        constitution: scores[2],
        intelligence: scores[3],
        wisdom: scores[4],
        charisma: scores[5],
      },
    });

    it('accepts exactly 27 points and fewer', () => {
      expect(validateBuild(pointBuy([15, 15, 15, 8, 8, 8]))).toEqual([]);
      expect(validateBuild(pointBuy([8, 8, 8, 8, 8, 8]))).toEqual([]);
    });
    it('rejects spending more than 27 points', () => {
      expect(validateBuild(pointBuy([15, 15, 15, 15, 8, 8]))).toContain(
        'Point buy costs 36 points, but the limit is 27',
      );
    });
    it('rejects scores outside 8 to 15', () => {
      expect(validateBuild(pointBuy([16, 8, 8, 8, 8, 8]))).toContain(
        'Point buy scores must each be between 8 and 15',
      );
      expect(validateBuild(pointBuy([7, 8, 8, 8, 8, 8]))).toContain(
        'Point buy scores must each be between 8 and 15',
      );
    });
  });

  describe('standard array', () => {
    it('accepts the six numbers in any order', () => {
      const build = {
        ...wizard(),
        abilities: {
          strength: 15,
          dexterity: 8,
          constitution: 12,
          intelligence: 10,
          wisdom: 14,
          charisma: 13,
        },
      };
      expect(validateBuild(build)).toEqual([]);
    });
    it('rejects reused or missing numbers', () => {
      const build = {
        ...wizard(),
        abilities: {
          strength: 15,
          dexterity: 15,
          constitution: 13,
          intelligence: 12,
          wisdom: 10,
          charisma: 8,
        },
      };
      expect(validateBuild(build).join(' ')).toMatch(
        /Standard array scores must be exactly/,
      );
    });
  });

  describe('rolled scores', () => {
    const rolled = (strength: number): CharacterBuild => ({
      ...wizard(),
      abilityMethod: 'ROLLED',
      abilities: {
        strength,
        dexterity: 10,
        constitution: 10,
        intelligence: 10,
        wisdom: 10,
        charisma: 10,
      },
    });
    it('accepts anything 4d6-drop-lowest can produce (3 to 18)', () => {
      expect(validateBuild(rolled(3))).toEqual([]);
      expect(validateBuild(rolled(18))).toEqual([]);
    });
    it('rejects impossible scores', () => {
      expect(validateBuild(rolled(2)).join(' ')).toMatch(/Rolled scores must/);
      expect(validateBuild(rolled(19)).join(' ')).toMatch(/Rolled scores must/);
    });
  });

  describe('skills', () => {
    it('requires exactly the number the class gets', () => {
      expect(validateBuild({ ...wizard(), skills: ['arcana'] })).toContain(
        'Wizards choose exactly 2 skills',
      );
      expect(
        validateBuild({
          ...wizard(),
          skills: ['arcana', 'history', 'insight'],
        }),
      ).toContain('Wizards choose exactly 2 skills');
    });
    it("rejects skills that aren't on the class's list", () => {
      expect(
        validateBuild({ ...wizard(), skills: ['arcana', 'athletics'] }).join(
          ' ',
        ),
      ).toMatch(/can't choose these skills: athletics/);
    });
    it('rejects repeated skills', () => {
      expect(
        validateBuild({ ...wizard(), skills: ['arcana', 'arcana'] }),
      ).toContain('Skills must not be repeated');
    });
    it('lets a bard pick any three skills', () => {
      expect(
        validateBuild({
          ...wizard(),
          characterClass: 'bard',
          skills: ['stealth', 'arcana', 'athletics'],
        }),
      ).toEqual([]);
    });
  });
});

describe('buildDerived', () => {
  const sheet = buildDerived(wizard());

  it('applies racial bonuses before working out modifiers', () => {
    expect(sheet.finalScores.dexterity).toBe(15); // 13 + 2 for an elf
    expect(sheet.modifiers).toMatchObject({
      dexterity: 2,
      constitution: 2,
      intelligence: 2,
      strength: -1,
    });
  });
  it('works out the combat numbers', () => {
    expect(sheet.proficiencyBonus).toBe(2);
    expect(sheet.maxHp).toBe(8); // d6 + CON 2
    expect(sheet.armorClass).toBe(12); // 10 + DEX 2
    expect(sheet.initiative).toBe(2);
    expect(sheet.speed).toBe(30);
    expect(sheet.hitDie).toBe(6);
  });
  it('adds the proficiency bonus to the class saving throws only', () => {
    const save = (ability: string) =>
      sheet.savingThrows.find((s) => s.ability === ability)!;
    expect(save('intelligence')).toMatchObject({
      proficient: true,
      modifier: 4,
    }); // +2 INT, +2 prof
    expect(save('wisdom')).toMatchObject({ proficient: true, modifier: 3 }); // +1 WIS, +2 prof
    expect(save('strength')).toMatchObject({ proficient: false, modifier: -1 });
  });
  it('adds the proficiency bonus to chosen skills only', () => {
    const skill = (key: string) => sheet.skills.find((s) => s.key === key)!;
    expect(skill('arcana')).toMatchObject({ proficient: true, modifier: 4 });
    expect(skill('investigation')).toMatchObject({
      proficient: false,
      modifier: 2,
    });
    expect(sheet.skills).toHaveLength(18);
  });
  it('works out passive perception from the Perception skill', () => {
    expect(sheet.passivePerception).toBe(11); // 10 + WIS 1, not proficient
    const proficient = buildDerived({
      ...wizard(),
      characterClass: 'ranger',
      skills: ['perception', 'stealth', 'survival'],
    });
    expect(proficient.passivePerception).toBe(13); // 10 + WIS 1 + prof 2
  });
  it('scales with level', () => {
    const high = buildDerived({ ...wizard(), level: 5 });
    expect(high.proficiencyBonus).toBe(3);
    expect(high.maxHp).toBe(8 + 4 * 6); // d6 average is 4, plus CON 2
  });
  it('refuses to build from an unknown class', () => {
    expect(() =>
      buildDerived({ ...wizard(), characterClass: 'nope' }),
    ).toThrow();
  });
});
