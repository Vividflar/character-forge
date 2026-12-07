export const ABILITY_KEYS = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma']

export const ABILITY_SHORT = {
  strength: 'STR',
  dexterity: 'DEX',
  constitution: 'CON',
  intelligence: 'INT',
  wisdom: 'WIS',
  charisma: 'CHA',
}

export const ABILITY_NAME = {
  strength: 'Strength',
  dexterity: 'Dexterity',
  constitution: 'Constitution',
  intelligence: 'Intelligence',
  wisdom: 'Wisdom',
  charisma: 'Charisma',
}

/** 10 -> 0, 12 -> +1, 8 -> -1 (the same rule the API uses) */
export const modifierFor = (score) => Math.floor((score - 10) / 2)

/** Hand the values out to the six abilities in order: STR, DEX, CON, INT, WIS, CHA */
export const assignInOrder = (values) =>
  Object.fromEntries(ABILITY_KEYS.map((key, i) => [key, values[i]]))
