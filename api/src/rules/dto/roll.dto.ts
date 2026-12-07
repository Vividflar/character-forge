import { IsString, Matches } from 'class-validator';

export class RollDto {
  // e.g. "d20", "2d6+3", "4d6-1". The limits (at most 20 dice, 100 sides) are checked by parseDice.
  @IsString()
  @Matches(/^\d{0,2}d\d{1,3}([+-]\d{1,3})?$/i, {
    message: 'notation must look like 2d6+3',
  })
  notation!: string;
}
