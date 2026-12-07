import { PartialType } from '@nestjs/mapped-types';
import { IsInt, IsOptional, Min } from 'class-validator';
import { CreateCharacterDto } from './create-character.dto.js';

// Every field is optional on update. currentHp is only settable here: a new
// character always starts at full health.
export class UpdateCharacterDto extends PartialType(CreateCharacterDto) {
  @IsOptional()
  @IsInt()
  @Min(0)
  currentHp?: number;
}
