import {
  DEFAULT_ASSISTANT_MODEL,
  DEFAULT_ASSISTANT_PENDING_ACTION_TTL_MINUTES,
  isAssistantConfigured,
} from './configuration';
import { parseEnv, validateEnv } from './env.validation';

const validDatabaseUrl =
  'postgres://geowathiq:local-password@localhost:5432/geowathiq';
const validJwtSecret = '0123456789abcdef0123456789abcdef';

function validEnv(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    DATABASE_URL: validDatabaseUrl,
    JWT_SECRET: validJwtSecret,
    ...overrides,
  };
}

describe('parseEnv', () => {
  it('parses the minimal required environment with approved defaults', () => {
    expect(parseEnv(validEnv())).toEqual({
      nodeEnv: 'development',
      port: 3000,
      databaseUrl: validDatabaseUrl,
      jwtSecret: validJwtSecret,
      sessionIdleMinutes: 30,
      sessionAbsoluteHours: 8,
      sessionTouchIntervalSeconds: 300,
      cookieSecure: false,
      argon2MemoryKib: 19456,
      argon2TimeCost: 2,
      argon2Parallelism: 1,
      argon2HashLength: 32,
      argon2SaltLength: 16,
      allowedOrigins: ['http://localhost:5173'],
      appOrigins: ['http://localhost:5173'],
      uploadsDir: './uploads',
      logDir: './logs',
      logLevel: 'info',
      logRetentionDays: 90,
      isProduction: false,
      assistant: {
        model: DEFAULT_ASSISTANT_MODEL,
        apiKey: null,
        pendingActionTtlMinutes: DEFAULT_ASSISTANT_PENDING_ACTION_TTL_MINUTES,
      },
    });
  });

  it('parses explicit values for every backend variable', () => {
    const config = parseEnv(
      validEnv({
        NODE_ENV: 'production',
        PORT: '8080',
        SESSION_IDLE_MINUTES: '45',
        SESSION_ABSOLUTE_HOURS: '12',
        SESSION_TOUCH_INTERVAL_SECONDS: '120',
        COOKIE_SECURE: 'true',
        ARGON2_MEMORY_KIB: '65536',
        ARGON2_TIME_COST: '3',
        ARGON2_PARALLELISM: '2',
        ARGON2_HASH_LENGTH: '64',
        ARGON2_SALT_LENGTH: '24',
        ALLOWED_ORIGINS:
          'https://app.example.test, https://admin.example.test/',
        UPLOADS_DIR: '/var/lib/geowathiq/uploads',
        LOG_DIR: '/var/log/geowathiq',
        LOG_LEVEL: 'debug',
        LOG_RETENTION_DAYS: '30',
        ASSISTANT_MODEL: 'opencode/another-free-model',
        ASSISTANT_API_KEY: 'test-secret',
        ASSISTANT_PENDING_ACTION_TTL_MINUTES: '45',
      }),
    );

    expect(config).toMatchObject({
      nodeEnv: 'production',
      port: 8080,
      sessionIdleMinutes: 45,
      sessionAbsoluteHours: 12,
      sessionTouchIntervalSeconds: 120,
      cookieSecure: true,
      argon2MemoryKib: 65536,
      argon2TimeCost: 3,
      argon2Parallelism: 2,
      argon2HashLength: 64,
      argon2SaltLength: 24,
      allowedOrigins: [
        'https://app.example.test',
        'https://admin.example.test',
      ],
      appOrigins: ['https://app.example.test', 'https://admin.example.test'],
      uploadsDir: '/var/lib/geowathiq/uploads',
      logDir: '/var/log/geowathiq',
      logLevel: 'debug',
      logRetentionDays: 30,
      isProduction: true,
      assistant: {
        model: 'opencode/another-free-model',
        apiKey: 'test-secret',
        pendingActionTtlMinutes: 45,
      },
    });
  });

  it('names a missing DATABASE_URL without echoing another secret', () => {
    const env = validEnv();
    delete env.DATABASE_URL;

    expect(() => parseEnv(env)).toThrow(/DATABASE_URL is required/);
    try {
      parseEnv(env);
    } catch (error) {
      expect((error as Error).message).not.toContain(validJwtSecret);
    }
  });

  it('names a missing JWT_SECRET', () => {
    const env = validEnv();
    delete env.JWT_SECRET;

    expect(() => parseEnv(env)).toThrow(/JWT_SECRET is required/);
  });

  it('rejects a short JWT_SECRET without echoing its value', () => {
    const shortSecret = 'too-short-secret-value';

    expect(() => parseEnv(validEnv({ JWT_SECRET: shortSecret }))).toThrow(
      /JWT_SECRET must be at least 32 bytes/,
    );
    try {
      parseEnv(validEnv({ JWT_SECRET: shortSecret }));
    } catch (error) {
      expect((error as Error).message).not.toContain(shortSecret);
    }
  });

  it('rejects an invalid DATABASE_URL without echoing credentials', () => {
    const invalidUrl = 'mysql://user:super-secret-password@localhost/geowathiq';

    expect(() => parseEnv(validEnv({ DATABASE_URL: invalidUrl }))).toThrow(
      /DATABASE_URL must be a valid PostgreSQL connection URL/,
    );
    try {
      parseEnv(validEnv({ DATABASE_URL: invalidUrl }));
    } catch (error) {
      expect((error as Error).message).not.toContain('super-secret-password');
    }
  });

  it('requires ALLOWED_ORIGINS in production', () => {
    expect(() => parseEnv(validEnv({ NODE_ENV: 'production' }))).toThrow(
      /ALLOWED_ORIGINS is required in production/,
    );
  });

  it.each([
    ['NODE_ENV', 'staging', /NODE_ENV must be one of/],
    ['PORT', 'not-a-port', /PORT must be an integer/],
    ['PORT', '70000', /PORT must be an integer between 0 and 65535/],
    ['SESSION_IDLE_MINUTES', '0', /SESSION_IDLE_MINUTES must be an integer/],
    [
      'SESSION_ABSOLUTE_HOURS',
      '-1',
      /SESSION_ABSOLUTE_HOURS must be an integer/,
    ],
    [
      'SESSION_TOUCH_INTERVAL_SECONDS',
      '0',
      /SESSION_TOUCH_INTERVAL_SECONDS must be an integer/,
    ],
    ['COOKIE_SECURE', 'yes', /COOKIE_SECURE must be true or false/],
    [
      'ARGON2_MEMORY_KIB',
      '0',
      /ARGON2_MEMORY_KIB must be an integer between 8 and 4194304/,
    ],
    ['ARGON2_TIME_COST', '0', /ARGON2_TIME_COST must be an integer/],
    ['ARGON2_PARALLELISM', '0', /ARGON2_PARALLELISM must be an integer/],
    ['ARGON2_HASH_LENGTH', '2', /ARGON2_HASH_LENGTH must be an integer/],
    ['ARGON2_SALT_LENGTH', '4', /ARGON2_SALT_LENGTH must be an integer/],
    [
      'ALLOWED_ORIGINS',
      'not-a-url',
      /ALLOWED_ORIGINS must be a comma-separated list of valid http\(s\) origins/,
    ],
    ['LOG_LEVEL', 'verbose', /LOG_LEVEL must be one of/],
    ['LOG_RETENTION_DAYS', '0', /LOG_RETENTION_DAYS must be an integer/],
  ])('rejects an invalid %s value', (name, value, expected) => {
    expect(() => parseEnv(validEnv({ [name]: value }))).toThrow(expected);
  });

  it('reports every invalid key in one non-secret error', () => {
    const env = { PORT: 'bad', LOG_LEVEL: 'loud' };

    expect(() => parseEnv(env)).toThrow(
      /DATABASE_URL is required.*JWT_SECRET is required.*PORT must be an integer.*LOG_LEVEL must be one of/,
    );
  });

  it('rejects Argon2id memory below 8 times the parallelism', () => {
    expect(() =>
      parseEnv(validEnv({ ARGON2_MEMORY_KIB: '64', ARGON2_PARALLELISM: '9' })),
    ).toThrow(/ARGON2_MEMORY_KIB must be at least 8 times ARGON2_PARALLELISM/);
  });
});

describe('assistant configuration', () => {
  it('uses the free default model and 30-minute TTL and reports not configured without a key', () => {
    const config = parseEnv(validEnv());

    expect(config.assistant.model).toBe('opencode/deepseek-v4.1-flash-free');
    expect(config.assistant.pendingActionTtlMinutes).toBe(30);
    expect(config.assistant.apiKey).toBeNull();
    expect(isAssistantConfigured(config.assistant)).toBe(false);
  });

  it('falls back to the default model when ASSISTANT_MODEL is empty', () => {
    const config = parseEnv(validEnv({ ASSISTANT_MODEL: '   ' }));

    expect(config.assistant.model).toBe(DEFAULT_ASSISTANT_MODEL);
  });

  it('accepts a custom model without a code change', () => {
    const config = parseEnv(
      validEnv({ ASSISTANT_MODEL: 'opencode/another-free-model' }),
    );

    expect(config.assistant.model).toBe('opencode/another-free-model');
  });

  it('reports configured when the key is present and a valid TTL is supplied', () => {
    const config = parseEnv(
      validEnv({
        ASSISTANT_API_KEY: 'test-secret',
        ASSISTANT_PENDING_ACTION_TTL_MINUTES: '45',
      }),
    );

    expect(config.assistant.pendingActionTtlMinutes).toBe(45);
    expect(isAssistantConfigured(config.assistant)).toBe(true);
  });

  it('treats an empty key as not configured without failing validation', () => {
    const config = parseEnv(validEnv({ ASSISTANT_API_KEY: '' }));

    expect(config.assistant.apiKey).toBeNull();
    expect(isAssistantConfigured(config.assistant)).toBe(false);
  });

  it.each([
    ['0', /ASSISTANT_PENDING_ACTION_TTL_MINUTES must be an integer at least 1/],
    ['-5', /ASSISTANT_PENDING_ACTION_TTL_MINUTES must be an integer/],
    ['abc', /ASSISTANT_PENDING_ACTION_TTL_MINUTES must be an integer/],
  ])('rejects ASSISTANT_PENDING_ACTION_TTL_MINUTES=%p', (value, expected) => {
    expect(() =>
      parseEnv(validEnv({ ASSISTANT_PENDING_ACTION_TTL_MINUTES: value })),
    ).toThrow(expected);
  });

  it('never exposes ASSISTANT_API_KEY in validation errors', () => {
    const secret = 'test-secret-value-never-echo';

    try {
      parseEnv(
        validEnv({
          ASSISTANT_API_KEY: secret,
          ASSISTANT_PENDING_ACTION_TTL_MINUTES: '0',
        }),
      );
      throw new Error('expected parseEnv to throw');
    } catch (error) {
      expect((error as Error).message).toContain(
        'ASSISTANT_PENDING_ACTION_TTL_MINUTES',
      );
      expect((error as Error).message).not.toContain(secret);
    }
  });

  it('marks the assistant not configured when the model is empty on a config object', () => {
    expect(
      isAssistantConfigured({
        model: '',
        apiKey: 'test-secret',
        pendingActionTtlMinutes: 30,
      }),
    ).toBe(false);
  });
});

describe('validateEnv', () => {
  it('accepts a valid environment and returns it unchanged', () => {
    const env = validEnv();

    expect(validateEnv(env)).toBe(env);
  });

  it('throws the parse error for an invalid environment', () => {
    expect(() => validateEnv(validEnv({ PORT: '-1' }))).toThrow(/PORT/);
  });
});
