import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Post,
} from '@nestjs/common';
import {
  ABILITIES,
  ABILITY_LABELS,
  ALIGNMENTS,
  CLASSES,
  MAX_LEVEL,
  POINT_BUY_BUDGET,
  POINT_BUY_COSTS,
  POINT_BUY_MAX,
  POINT_BUY_MIN,
  RACES,
  SKILLS,
  STANDARD_ARRAY,
} from './data.js';
import {
  MAX_DICE,
  MAX_SIDES,
  parseDice,
  rollAbilityScores,
  rollDice,
} from './dice.js';
import { generateRandomCharacter } from './random-character.js';
import { RollDto } from './dto/roll.dto.js';

// Public routes: game reference data and dice. The React app reads its dropdowns
// from here, so the rules live in exactly one place.
@Controller('rules')
export class RulesController {
  @Get('reference')
  reference() {
    return {
      abilities: ABILITIES.map((key) => ({ key, ...ABILITY_LABELS[key] })),
      races: RACES,
      // abilityPriority is an implementation detail of the random generator
      classes: CLASSES.map(({ abilityPriority: _unused, ...rest }) => rest),
      skills: SKILLS,
      alignments: ALIGNMENTS,
      standardArray: STANDARD_ARRAY,
      pointBuy: {
        budget: POINT_BUY_BUDGET,
        min: POINT_BUY_MIN,
        max: POINT_BUY_MAX,
        costs: POINT_BUY_COSTS,
      },
      maxLevel: MAX_LEVEL,
    };
  }

  // A complete, legal level 1 character to use as a starting point (not saved)
  @Get('random-character')
  randomCharacter() {
    return generateRandomCharacter();
  }

  // Six sets of 4d6, lowest die dropped
  @Post('roll-abilities')
  rollAbilities() {
    return { scores: rollAbilityScores() };
  }

  @Post('roll')
  roll(@Body() dto: RollDto) {
    if (!parseDice(dto.notation)) {
      throw new BadRequestException(
        `Roll between 1 and ${MAX_DICE} dice with 2 to ${MAX_SIDES} sides, for example 2d6+3`,
      );
    }
    return rollDice(dto.notation);
  }
}
