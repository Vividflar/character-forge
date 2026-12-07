// Reference data for the character builder: races, classes, skills, alignments.
// It lives in code (not the database) because it is fixed, read-only game data:
// it ships with every deploy, needs no migrations, and can be unit tested.
// Content follows the D&D 5e System Reference Document (SRD 5.1, CC-BY-4.0).

export const ABILITIES = [
  'strength',
  'dexterity',
  'constitution',
  'intelligence',
  'wisdom',
  'charisma',
] as const;

export type Ability = (typeof ABILITIES)[number];
export type AbilityScores = Record<Ability, number>;

export const ABILITY_LABELS: Record<Ability, { name: string; short: string }> =
  {
    strength: { name: 'Strength', short: 'STR' },
    dexterity: { name: 'Dexterity', short: 'DEX' },
    constitution: { name: 'Constitution', short: 'CON' },
    intelligence: { name: 'Intelligence', short: 'INT' },
    wisdom: { name: 'Wisdom', short: 'WIS' },
    charisma: { name: 'Charisma', short: 'CHA' },
  };

export interface Skill {
  key: string;
  name: string;
  ability: Ability;
}

export const SKILLS: Skill[] = [
  { key: 'acrobatics', name: 'Acrobatics', ability: 'dexterity' },
  { key: 'animal-handling', name: 'Animal Handling', ability: 'wisdom' },
  { key: 'arcana', name: 'Arcana', ability: 'intelligence' },
  { key: 'athletics', name: 'Athletics', ability: 'strength' },
  { key: 'deception', name: 'Deception', ability: 'charisma' },
  { key: 'history', name: 'History', ability: 'intelligence' },
  { key: 'insight', name: 'Insight', ability: 'wisdom' },
  { key: 'intimidation', name: 'Intimidation', ability: 'charisma' },
  { key: 'investigation', name: 'Investigation', ability: 'intelligence' },
  { key: 'medicine', name: 'Medicine', ability: 'wisdom' },
  { key: 'nature', name: 'Nature', ability: 'intelligence' },
  { key: 'perception', name: 'Perception', ability: 'wisdom' },
  { key: 'performance', name: 'Performance', ability: 'charisma' },
  { key: 'persuasion', name: 'Persuasion', ability: 'charisma' },
  { key: 'religion', name: 'Religion', ability: 'intelligence' },
  { key: 'sleight-of-hand', name: 'Sleight of Hand', ability: 'dexterity' },
  { key: 'stealth', name: 'Stealth', ability: 'dexterity' },
  { key: 'survival', name: 'Survival', ability: 'wisdom' },
];

export const SKILL_KEYS = SKILLS.map((s) => s.key);

export interface Race {
  key: string;
  name: string;
  speed: number;
  // Added to the base score for the listed abilities
  bonuses: Partial<Record<Ability, number>>;
}

export const RACES: Race[] = [
  {
    key: 'dragonborn',
    name: 'Dragonborn',
    speed: 30,
    bonuses: { strength: 2, charisma: 1 },
  },
  { key: 'dwarf', name: 'Dwarf', speed: 25, bonuses: { constitution: 2 } },
  { key: 'elf', name: 'Elf', speed: 30, bonuses: { dexterity: 2 } },
  { key: 'gnome', name: 'Gnome', speed: 25, bonuses: { intelligence: 2 } },
  {
    key: 'half-orc',
    name: 'Half-Orc',
    speed: 30,
    bonuses: { strength: 2, constitution: 1 },
  },
  { key: 'halfling', name: 'Halfling', speed: 25, bonuses: { dexterity: 2 } },
  {
    key: 'human',
    name: 'Human',
    speed: 30,
    bonuses: {
      strength: 1,
      dexterity: 1,
      constitution: 1,
      intelligence: 1,
      wisdom: 1,
      charisma: 1,
    },
  },
  {
    key: 'tiefling',
    name: 'Tiefling',
    speed: 30,
    bonuses: { intelligence: 1, charisma: 2 },
  },
];

export interface CharacterClass {
  key: string;
  name: string;
  hitDie: number;
  savingThrows: [Ability, Ability];
  skillChoices: { count: number; options: string[] };
  // Used by the random generator: which abilities matter most, best first
  abilityPriority: Ability[];
}

const ALL_SKILLS = SKILL_KEYS;

export const CLASSES: CharacterClass[] = [
  {
    key: 'barbarian',
    name: 'Barbarian',
    hitDie: 12,
    savingThrows: ['strength', 'constitution'],
    skillChoices: {
      count: 2,
      options: [
        'animal-handling',
        'athletics',
        'intimidation',
        'nature',
        'perception',
        'survival',
      ],
    },
    abilityPriority: [
      'strength',
      'constitution',
      'dexterity',
      'wisdom',
      'charisma',
      'intelligence',
    ],
  },
  {
    key: 'bard',
    name: 'Bard',
    hitDie: 8,
    savingThrows: ['dexterity', 'charisma'],
    skillChoices: { count: 3, options: ALL_SKILLS },
    abilityPriority: [
      'charisma',
      'dexterity',
      'constitution',
      'wisdom',
      'intelligence',
      'strength',
    ],
  },
  {
    key: 'cleric',
    name: 'Cleric',
    hitDie: 8,
    savingThrows: ['wisdom', 'charisma'],
    skillChoices: {
      count: 2,
      options: ['history', 'insight', 'medicine', 'persuasion', 'religion'],
    },
    abilityPriority: [
      'wisdom',
      'constitution',
      'strength',
      'charisma',
      'dexterity',
      'intelligence',
    ],
  },
  {
    key: 'druid',
    name: 'Druid',
    hitDie: 8,
    savingThrows: ['intelligence', 'wisdom'],
    skillChoices: {
      count: 2,
      options: [
        'arcana',
        'animal-handling',
        'insight',
        'medicine',
        'nature',
        'perception',
        'religion',
        'survival',
      ],
    },
    abilityPriority: [
      'wisdom',
      'constitution',
      'dexterity',
      'intelligence',
      'charisma',
      'strength',
    ],
  },
  {
    key: 'fighter',
    name: 'Fighter',
    hitDie: 10,
    savingThrows: ['strength', 'constitution'],
    skillChoices: {
      count: 2,
      options: [
        'acrobatics',
        'animal-handling',
        'athletics',
        'history',
        'insight',
        'intimidation',
        'perception',
        'survival',
      ],
    },
    abilityPriority: [
      'strength',
      'constitution',
      'dexterity',
      'wisdom',
      'charisma',
      'intelligence',
    ],
  },
  {
    key: 'monk',
    name: 'Monk',
    hitDie: 8,
    savingThrows: ['strength', 'dexterity'],
    skillChoices: {
      count: 2,
      options: [
        'acrobatics',
        'athletics',
        'history',
        'insight',
        'religion',
        'stealth',
      ],
    },
    abilityPriority: [
      'dexterity',
      'wisdom',
      'constitution',
      'strength',
      'charisma',
      'intelligence',
    ],
  },
  {
    key: 'paladin',
    name: 'Paladin',
    hitDie: 10,
    savingThrows: ['wisdom', 'charisma'],
    skillChoices: {
      count: 2,
      options: [
        'athletics',
        'insight',
        'intimidation',
        'medicine',
        'persuasion',
        'religion',
      ],
    },
    abilityPriority: [
      'strength',
      'charisma',
      'constitution',
      'wisdom',
      'dexterity',
      'intelligence',
    ],
  },
  {
    key: 'ranger',
    name: 'Ranger',
    hitDie: 10,
    savingThrows: ['strength', 'dexterity'],
    skillChoices: {
      count: 3,
      options: [
        'animal-handling',
        'athletics',
        'insight',
        'investigation',
        'nature',
        'perception',
        'stealth',
        'survival',
      ],
    },
    abilityPriority: [
      'dexterity',
      'wisdom',
      'constitution',
      'strength',
      'intelligence',
      'charisma',
    ],
  },
  {
    key: 'rogue',
    name: 'Rogue',
    hitDie: 8,
    savingThrows: ['dexterity', 'intelligence'],
    skillChoices: {
      count: 4,
      options: [
        'acrobatics',
        'athletics',
        'deception',
        'insight',
        'intimidation',
        'investigation',
        'perception',
        'performance',
        'persuasion',
        'sleight-of-hand',
        'stealth',
      ],
    },
    abilityPriority: [
      'dexterity',
      'constitution',
      'charisma',
      'intelligence',
      'wisdom',
      'strength',
    ],
  },
  {
    key: 'sorcerer',
    name: 'Sorcerer',
    hitDie: 6,
    savingThrows: ['constitution', 'charisma'],
    skillChoices: {
      count: 2,
      options: [
        'arcana',
        'deception',
        'insight',
        'intimidation',
        'persuasion',
        'religion',
      ],
    },
    abilityPriority: [
      'charisma',
      'constitution',
      'dexterity',
      'wisdom',
      'intelligence',
      'strength',
    ],
  },
  {
    key: 'warlock',
    name: 'Warlock',
    hitDie: 8,
    savingThrows: ['wisdom', 'charisma'],
    skillChoices: {
      count: 2,
      options: [
        'arcana',
        'deception',
        'history',
        'intimidation',
        'investigation',
        'nature',
        'religion',
      ],
    },
    abilityPriority: [
      'charisma',
      'constitution',
      'dexterity',
      'wisdom',
      'intelligence',
      'strength',
    ],
  },
  {
    key: 'wizard',
    name: 'Wizard',
    hitDie: 6,
    savingThrows: ['intelligence', 'wisdom'],
    skillChoices: {
      count: 2,
      options: [
        'arcana',
        'history',
        'insight',
        'investigation',
        'medicine',
        'religion',
      ],
    },
    abilityPriority: [
      'intelligence',
      'constitution',
      'dexterity',
      'wisdom',
      'charisma',
      'strength',
    ],
  },
];

export const ALIGNMENTS = [
  { key: 'lawful-good', name: 'Lawful Good' },
  { key: 'neutral-good', name: 'Neutral Good' },
  { key: 'chaotic-good', name: 'Chaotic Good' },
  { key: 'lawful-neutral', name: 'Lawful Neutral' },
  { key: 'true-neutral', name: 'True Neutral' },
  { key: 'chaotic-neutral', name: 'Chaotic Neutral' },
  { key: 'lawful-evil', name: 'Lawful Evil' },
  { key: 'neutral-evil', name: 'Neutral Evil' },
  { key: 'chaotic-evil', name: 'Chaotic Evil' },
];

// Ways to set the six base ability scores
export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];
export const POINT_BUY_BUDGET = 27;
export const POINT_BUY_MIN = 8;
export const POINT_BUY_MAX = 15;
// Score -> points it costs
export const POINT_BUY_COSTS: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

export const MAX_LEVEL = 20;

export const findRace = (key: string) => RACES.find((r) => r.key === key);
export const findClass = (key: string) => CLASSES.find((c) => c.key === key);
