import type { ConfigService } from '@nestjs/config';
import { PasswordHasher } from './password-hasher.service';

function hasherFor(
  overrides: Partial<{
    argon2MemoryKib: number;
    argon2TimeCost: number;
    argon2Parallelism: number;
    argon2HashLength: number;
    argon2SaltLength: number;
  }> = {},
): PasswordHasher {
  const config = {
    argon2MemoryKib: 1024,
    argon2TimeCost: 1,
    argon2Parallelism: 1,
    argon2HashLength: 32,
    argon2SaltLength: 16,
    ...overrides,
  };
  const configService = {
    getOrThrow: (key: string): unknown => {
      if (key !== 'app') {
        throw new Error(`Unexpected config namespace: ${key}`);
      }
      return config;
    },
  } as unknown as ConfigService;
  return new PasswordHasher(configService);
}

describe('PasswordHasher', () => {
  it('hashes with Argon2id using the configured parameters and a random salt', async () => {
    const hasher = hasherFor();

    expect(hasher.getParameters()).toEqual({
      memoryKib: 1024,
      timeCost: 1,
      parallelism: 1,
      hashLength: 32,
      saltLength: 16,
    });

    const first = await hasher.hash('CorrectHorse1');
    const second = await hasher.hash('CorrectHorse1');

    expect(first).toMatch(/^\$argon2id\$v=19\$m=1024,t=1,p=1\$/);
    expect(second).toMatch(/^\$argon2id\$v=19\$m=1024,t=1,p=1\$/);
    expect(first).not.toBe(second);
    await expect(hasher.verify(first, 'CorrectHorse1')).resolves.toBe(true);
    await expect(hasher.verify(first, 'correctHorse1')).resolves.toBe(false);
    await expect(hasher.verify(first, 'CorrectHorse1 ')).resolves.toBe(false);
  });

  it('derives the encoded hash parameters from validated config', async () => {
    const hasher = hasherFor({
      argon2MemoryKib: 2048,
      argon2TimeCost: 2,
      argon2Parallelism: 2,
      argon2HashLength: 16,
      argon2SaltLength: 8,
    });

    const encoded = await hasher.hash('AnotherPass1');
    expect(encoded).toMatch(/^\$argon2id\$v=19\$m=2048,t=2,p=2\$/);
    await expect(hasher.verify(encoded, 'AnotherPass1')).resolves.toBe(true);
  });

  it('returns false for malformed hashes and performs dummy verification for unknown accounts', async () => {
    const hasher = hasherFor();

    await expect(hasher.verify('not-a-hash', 'CorrectHorse1')).resolves.toBe(
      false,
    );
    await expect(hasher.verifyUnknown('CorrectHorse1')).resolves.toBe(false);
    await expect(hasher.verifyUnknown('AnotherPass1')).resolves.toBe(false);
  });
});
