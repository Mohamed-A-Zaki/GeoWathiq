import { NotFoundException } from '@nestjs/common';
import argon2 from 'argon2';
import { DataSource, Repository } from 'typeorm';
import { ResetUserPasswordDto } from './dto/reset-user-password.dto';
import { User, UserRole } from './entities/user.entity';
import { UsersService } from './users.service';

const USER_ID = '0193f0e2-0000-7000-8000-000000000001';
const DTO: ResetUserPasswordDto = { password: 'a-brand-new-password' };

interface RepositoryMock {
  findOne: jest.Mock;
  update: jest.Mock;
  save: jest.Mock;
  create: jest.Mock;
}

function createRepository(): RepositoryMock {
  return {
    findOne: jest.fn(),
    update: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
  };
}

function buildUser(overrides: Partial<User> = {}): User {
  return Object.assign(new User(), {
    id: USER_ID,
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    passwordHash: 'stored-hash',
    role: UserRole.Viewer,
    mustChangePassword: true,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  });
}

function createService(repository: RepositoryMock): UsersService {
  return new UsersService(
    repository as unknown as Repository<User>,
    {} as DataSource,
  );
}

function updateResult(affected: number): { affected: number } {
  return { affected };
}

async function expectNotFound(promise: Promise<unknown>): Promise<void> {
  const error = await promise.then(
    () => {
      throw new Error('Expected resetPassword to reject');
    },
    (reason: unknown) => reason,
  );

  expect(error).toBeInstanceOf(NotFoundException);
  expect((error as NotFoundException).getResponse()).toMatchObject({
    code: 'USER_NOT_FOUND',
  });
}

describe('UsersService.resetPassword', () => {
  let repository: RepositoryMock;
  let service: UsersService;

  beforeEach(() => {
    repository = createRepository();
    service = createService(repository);
  });

  it('writes only the password hash and never saves the entity', async () => {
    const stored = buildUser();
    repository.update.mockResolvedValue(updateResult(1));
    repository.findOne.mockResolvedValue(stored);

    await service.resetPassword(USER_ID, DTO);

    expect(repository.update).toHaveBeenCalledTimes(1);
    const [criteria, patch] = repository.update.mock.calls[0] as [
      { id: string },
      Partial<User>,
    ];
    expect(criteria).toEqual({ id: USER_ID });
    expect(Object.keys(patch)).toEqual(['passwordHash']);
    expect(patch.passwordHash).not.toBe('a-brand-new-password');
    expect(
      await argon2.verify(patch.passwordHash as string, DTO.password),
    ).toBe(true);
    expect(repository.save).not.toHaveBeenCalled();
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('returns the reloaded account without credential fields', async () => {
    const stored = buildUser();
    repository.update.mockResolvedValue(updateResult(1));
    repository.findOne.mockResolvedValue(stored);

    const result = await service.resetPassword(USER_ID, DTO);

    expect(result).toEqual({
      id: stored.id,
      name: stored.name,
      email: stored.email,
      role: stored.role,
      createdAt: stored.createdAt,
      updatedAt: stored.updatedAt,
    });
    expect(result).not.toHaveProperty('passwordHash');
    expect(result).not.toHaveProperty('mustChangePassword');
  });

  it('returns USER_NOT_FOUND when the update affects no row', async () => {
    repository.update.mockResolvedValue(updateResult(0));

    await expectNotFound(service.resetPassword(USER_ID, DTO));

    expect(repository.findOne).not.toHaveBeenCalled();
    expect(repository.save).not.toHaveBeenCalled();
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('returns USER_NOT_FOUND when the account disappears after the update', async () => {
    repository.update.mockResolvedValue(updateResult(1));
    repository.findOne.mockResolvedValue(null);

    await expectNotFound(service.resetPassword(USER_ID, DTO));

    expect(repository.save).not.toHaveBeenCalled();
    expect(repository.create).not.toHaveBeenCalled();
  });
});
