import { AbilityMethod } from '@prisma/client';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

// This checks the SHAPE of the request. Whether the build is legal D&D (a
// real class, a valid point buy, the right number of skills) is checked by
// validateBuild in rules/character-rules.ts.
export class CreateCharacterDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  name!: string;

  @IsString()
  @IsNotEmpty()
  race!: string;

  @IsString()
  @IsNotEmpty()
  characterClass!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  level?: number;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  alignment?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(60)
  background?: string | null;

  @IsEnum(AbilityMethod)
  abilityMethod!: AbilityMethod;

  // Base scores, before racial bonuses
  @IsInt() @Min(3) @Max(18) strength!: number;
  @IsInt() @Min(3) @Max(18) dexterity!: number;
  @IsInt() @Min(3) @Max(18) constitution!: number;
  @IsInt() @Min(3) @Max(18) intelligence!: number;
  @IsInt() @Min(3) @Max(18) wisdom!: number;
  @IsInt() @Min(3) @Max(18) charisma!: number;

  @IsArray()
  @ArrayMaxSize(18)
  @IsString({ each: true })
  skills!: string[];

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  notes?: string | null;
}
