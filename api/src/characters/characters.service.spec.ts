import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service.js';
import { CharactersService } from './characters.service.js';
import { CreateCharacterDto } from './dto/create-character.dto.js';

// A mocked PrismaService: no real database is involved, so these tests are fast
// and only exercise our own logic.
const mockPrisma = {
  character: {
    create: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
};

// An elven wizard (standard array): maximum HP works out to 8
const wizardDto = (): CreateCharacterDto => ({
  name: 'Elowen',
  race: 'elf',
  characterClass: 'wizard',
  abilityMethod: 'STANDARD_ARRAY',
  strength: 8,
  dexterity: 13,
  constitution: 14,
  intelligence: 15,
  wisdom: 12,
  charisma: 10,
  skills: ['arcana', 'history'],
});

// The row the database would hold for that wizard
const storedWizard = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  userId: 1,
  ...wizardDto(),
  level: 1,
  alignment: null,
  background: null,
  notes: null,
  currentHp: 8,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

describe('CharactersService', () => {
  let service: CharactersService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        CharactersService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get(CharactersService);
  });

  describe('create', () => {
    it('saves the character for the logged-in user, at full health', async () => {
      mockPrisma.character.create.mockImplementation(async ({ data }) =>
        storedWizard(data),
      );

      const result = await service.create(7, wizardDto());

      const saved = mockPrisma.character.create.mock.calls[0][0].data;
      expect(saved.userId).toBe(7);
      expect(saved.currentHp).toBe(8);
      expect(saved.level).toBe(1);
      expect(result.derived.maxHp).toBe(8);
      expect(result.derived.armorClass).toBe(12);
    });

    it('rejects an illegal build and never touches the database', async () => {
      // Four 15s cost 9 points each (36 in total), which is more than the 27-point budget
      const illegal = {
        ...wizardDto(),
        abilityMethod: 'POINT_BUY' as const,
        strength: 15,
        dexterity: 15,
        constitution: 15,
        intelligence: 15,
        wisdom: 8,
        charisma: 8,
      };

      await expect(service.create(1, illegal)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(mockPrisma.character.create).not.toHaveBeenCalled();
    });

    it('lists every problem at once', async () => {
      const bad = { ...wizardDto(), race: 'gnoll', skills: ['athletics'] };
      const error = await service.create(1, bad).catch((e) => e);

      const { message } = error.getResponse();
      expect(message).toContain('Unknown race "gnoll"');
      expect(message.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('findOne', () => {
    it("returns the user's own character with its calculated stats", async () => {
      mockPrisma.character.findUnique.mockResolvedValue(storedWizard());
      const result = await service.findOne(1, 1);
      expect(result.derived.proficiencyBonus).toBe(2);
    });

    it("hides someone else's character behind a 404", async () => {
      mockPrisma.character.findUnique.mockResolvedValue(
        storedWizard({ userId: 2 }),
      );
      await expect(service.findOne(1, 1)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('404s for a character that does not exist', async () => {
      mockPrisma.character.findUnique.mockResolvedValue(null);
      await expect(service.findOne(1, 99)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    beforeEach(() => {
      mockPrisma.character.findUnique.mockResolvedValue(storedWizard());
      mockPrisma.character.update.mockImplementation(async ({ data }) =>
        storedWizard(data),
      );
    });

    it('caps current HP at the maximum', async () => {
      await service.update(1, 1, { currentHp: 500 });
      expect(mockPrisma.character.update.mock.calls[0][0].data.currentHp).toBe(
        8,
      );
    });

    it('never lets current HP go below zero', async () => {
      await service.update(1, 1, { currentHp: -4 });
      expect(mockPrisma.character.update.mock.calls[0][0].data.currentHp).toBe(
        0,
      );
    });

    it('lowers current HP if the maximum drops', async () => {
      // Constitution 14 -> 8 (-1 modifier) makes a level 1 wizard's max HP 5, so 8 current HP must come down
      await service.update(1, 1, {
        abilityMethod: 'STANDARD_ARRAY',
        constitution: 8,
        strength: 14,
      });
      expect(mockPrisma.character.update.mock.calls[0][0].data.currentHp).toBe(
        5,
      );
    });

    it('checks the whole character after the change, not just the changed fields', async () => {
      // Changing only the class leaves the wizard's skills behind, which a fighter can't have
      await expect(
        service.update(1, 1, { characterClass: 'fighter' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(mockPrisma.character.update).not.toHaveBeenCalled();
    });

    it('accepts a change that keeps the build legal', async () => {
      await service.update(1, 1, {
        characterClass: 'fighter',
        skills: ['athletics', 'perception'],
      });
      expect(mockPrisma.character.update).toHaveBeenCalledOnce();
    });

    it("refuses to edit someone else's character", async () => {
      mockPrisma.character.findUnique.mockResolvedValue(
        storedWizard({ userId: 2 }),
      );
      await expect(
        service.update(1, 1, { name: 'Hacked' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(mockPrisma.character.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it("refuses to delete someone else's character", async () => {
      mockPrisma.character.findUnique.mockResolvedValue(
        storedWizard({ userId: 2 }),
      );
      await expect(service.remove(1, 1)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(mockPrisma.character.delete).not.toHaveBeenCalled();
    });

    it('deletes your own', async () => {
      mockPrisma.character.findUnique.mockResolvedValue(storedWizard());
      await expect(service.remove(1, 1)).resolves.toEqual({ id: 1 });
      expect(mockPrisma.character.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });
  });
});
