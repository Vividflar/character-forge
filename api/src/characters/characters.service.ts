import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Character } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  buildDerived,
  validateBuild,
  type CharacterBuild,
} from '../rules/character-rules.js';
import { CreateCharacterDto } from './dto/create-character.dto.js';
import { UpdateCharacterDto } from './dto/update-character.dto.js';

// The six ability columns, one per ability, as they are stored
type BuildFields = Pick<
  Character,
  | 'race'
  | 'characterClass'
  | 'level'
  | 'alignment'
  | 'abilityMethod'
  | 'skills'
  | 'strength'
  | 'dexterity'
  | 'constitution'
  | 'intelligence'
  | 'wisdom'
  | 'charisma'
>;

function toBuild(c: BuildFields): CharacterBuild {
  return {
    race: c.race,
    characterClass: c.characterClass,
    level: c.level,
    alignment: c.alignment,
    abilityMethod: c.abilityMethod,
    skills: c.skills,
    abilities: {
      strength: c.strength,
      dexterity: c.dexterity,
      constitution: c.constitution,
      intelligence: c.intelligence,
      wisdom: c.wisdom,
      charisma: c.charisma,
    },
  };
}

// Adds the calculated sheet numbers (modifiers, HP, skills...) to a stored character
function withDerived(character: Character) {
  return { ...character, derived: buildDerived(toBuild(character)) };
}

@Injectable()
export class CharactersService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, dto: CreateCharacterDto) {
    const build = toBuild({
      ...dto,
      level: dto.level ?? 1,
      alignment: dto.alignment ?? null,
    });
    this.assertLegal(build);

    const created = await this.prisma.character.create({
      data: {
        userId,
        name: dto.name.trim(),
        race: dto.race,
        characterClass: dto.characterClass,
        level: build.level,
        alignment: dto.alignment ?? null,
        background: dto.background ?? null,
        abilityMethod: dto.abilityMethod,
        strength: dto.strength,
        dexterity: dto.dexterity,
        constitution: dto.constitution,
        intelligence: dto.intelligence,
        wisdom: dto.wisdom,
        charisma: dto.charisma,
        skills: dto.skills,
        notes: dto.notes ?? null,
        // A new character starts at full health
        currentHp: buildDerived(build).maxHp,
      },
    });
    return withDerived(created);
  }

  async findAll(userId: number) {
    const characters = await this.prisma.character.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
    return characters.map(withDerived);
  }

  async findOne(userId: number, id: number) {
    return withDerived(await this.findOwned(userId, id));
  }

  async update(userId: number, id: number, dto: UpdateCharacterDto) {
    const existing = await this.findOwned(userId, id);
    const { currentHp, ...changes } = dto;

    // Check the character as it WOULD be after the change, not just the changed fields
    const merged = { ...existing, ...changes };
    const build = toBuild(merged);
    this.assertLegal(build);
    const { maxHp } = buildDerived(build);

    const updated = await this.prisma.character.update({
      where: { id },
      data: {
        ...changes,
        // Current HP can never be negative or above the maximum, even if the
        // maximum just dropped because Constitution or level changed
        currentHp: Math.min(
          Math.max(currentHp ?? existing.currentHp, 0),
          maxHp,
        ),
      },
    });
    return withDerived(updated);
  }

  async remove(userId: number, id: number) {
    await this.findOwned(userId, id);
    await this.prisma.character.delete({ where: { id } });
    return { id };
  }

  // Someone else's character looks exactly like one that doesn't exist (404, not 403),
  // so the API doesn't reveal which ids are in use.
  private async findOwned(userId: number, id: number) {
    const character = await this.prisma.character.findUnique({ where: { id } });
    if (!character || character.userId !== userId) {
      throw new NotFoundException(`Character ${id} not found`);
    }
    return character;
  }

  private assertLegal(build: CharacterBuild) {
    const errors = validateBuild(build);
    if (errors.length > 0) {
      throw new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        message: errors,
      });
    }
  }
}
