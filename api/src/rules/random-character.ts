import { type CharacterBuild } from './character-rules.js';
import {
  ABILITIES,
  ALIGNMENTS,
  CLASSES,
  RACES,
  STANDARD_ARRAY,
  type AbilityScores,
} from './data.js';
import { type Rng } from './dice.js';

const FIRST_NAMES = [
  'Aelar',
  'Brynn',
  'Caelum',
  'Dara',
  'Eldrin',
  'Fenna',
  'Garrick',
  'Hesper',
  'Ilyra',
  'Joren',
  'Kaelith',
  'Lorwyn',
  'Mirela',
  'Nyx',
  'Orsik',
  'Perrin',
  'Quill',
  'Rowan',
  'Sela',
  'Thorne',
  'Una',
  'Varek',
  'Wren',
  'Zephyra',
];
const SURNAMES = [
  'Ashdown',
  'Brightwater',
  'Coldiron',
  'Duskwalker',
  'Emberfall',
  'Fairwind',
  'Greymantle',
  'Hollowbrook',
  'Ironbloom',
  'Kestrel',
  'Longstride',
  'Moonshadow',
  'Nightbloom',
  'Oakenshield',
  'Ravenscar',
  'Stormcrow',
  'Thistledown',
  'Underhill',
  'Whitlock',
  'Yarrow',
];
const BACKGROUNDS = [
  'Acolyte',
  'Scholar',
  'Soldier',
  'Merchant',
  'Outlaw',
  'Hermit',
  'Noble',
  'Sailor',
  'Farmhand',
  'Wanderer',
];

const pick = <T>(items: T[], rng: Rng): T =>
  items[Math.floor(rng() * items.length)];

function shuffle<T>(items: T[], rng: Rng): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface RandomCharacter extends CharacterBuild {
  name: string;
  background: string;
}

/**
 * A complete, legal level 1 character. The standard array is dealt out in the
 * order that suits the chosen class (a wizard gets the 15 in Intelligence).
 */
export function generateRandomCharacter(
  rng: Rng = Math.random,
): RandomCharacter {
  const race = pick(RACES, rng);
  const characterClass = pick(CLASSES, rng);

  const abilities = {} as AbilityScores;
  characterClass.abilityPriority.forEach((ability, i) => {
    abilities[ability] = STANDARD_ARRAY[i];
  });
  // Keep the object's keys in the usual STR..CHA order
  const ordered = Object.fromEntries(
    ABILITIES.map((a) => [a, abilities[a]]),
  ) as AbilityScores;

  const { count, options } = characterClass.skillChoices;
  return {
    name: `${pick(FIRST_NAMES, rng)} ${pick(SURNAMES, rng)}`,
    race: race.key,
    characterClass: characterClass.key,
    level: 1,
    alignment: pick(ALIGNMENTS, rng).key,
    background: pick(BACKGROUNDS, rng),
    abilityMethod: 'STANDARD_ARRAY',
    abilities: ordered,
    skills: shuffle(options, rng).slice(0, count),
  };
}
