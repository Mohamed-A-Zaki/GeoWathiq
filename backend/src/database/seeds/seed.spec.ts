import { readSeedAdminConfig } from './seed';

const validEnv = {
  SEED_ADMIN_NAME: ' System Admin ',
  SEED_ADMIN_EMAIL: 'Admin@Example.com ',
  SEED_ADMIN_PASSWORD: 'initial-password',
};

describe('readSeedAdminConfig', () => {
  it('reads, trims, and lowercases the admin fields', () => {
    expect(readSeedAdminConfig({ ...validEnv })).toEqual({
      name: 'System Admin',
      email: 'admin@example.com',
      password: 'initial-password',
    });
  });

  it.each(['SEED_ADMIN_NAME', 'SEED_ADMIN_EMAIL', 'SEED_ADMIN_PASSWORD'])(
    'names the missing %s variable',
    (name) => {
      const env: NodeJS.ProcessEnv = { ...validEnv };
      delete env[name];

      expect(() => readSeedAdminConfig(env)).toThrow(
        new RegExp(
          `Missing required seed environment variable\\(s\\):.*${name}`,
        ),
      );
    },
  );

  it('treats a blank password as missing', () => {
    expect(() =>
      readSeedAdminConfig({ ...validEnv, SEED_ADMIN_PASSWORD: '   ' }),
    ).toThrow(/SEED_ADMIN_PASSWORD/);
  });
});
