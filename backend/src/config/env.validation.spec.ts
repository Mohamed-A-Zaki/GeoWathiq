import { REQUIRED_ENV_VARS, validateEnv } from './env.validation';

const validEnv = {
  DATABASE_URL: 'postgres://user:pass@localhost:5432/geowathiq',
  JWT_SECRET: 'secret',
  APP_ORIGINS: 'http://localhost:5173',
  UPLOADS_DIR: './uploads',
};

describe('validateEnv', () => {
  it('accepts an environment with every required variable', () => {
    expect(validateEnv({ ...validEnv })).toEqual(validEnv);
  });

  it.each(REQUIRED_ENV_VARS)(
    'names the missing %s variable instead of starting',
    (name) => {
      const env: Record<string, unknown> = { ...validEnv };
      delete env[name];

      expect(() => validateEnv(env)).toThrow(
        new RegExp(`Missing required environment variable\\(s\\):.*${name}`),
      );
    },
  );

  it('treats a blank value as missing', () => {
    expect(() => validateEnv({ ...validEnv, JWT_SECRET: '   ' })).toThrow(
      /JWT_SECRET/,
    );
  });
});
