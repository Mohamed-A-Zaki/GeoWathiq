import {
  DEFAULT_ASSISTANT_MODEL,
  DEFAULT_ASSISTANT_PENDING_ACTION_TTL_MINUTES,
  type AppConfig,
  type AssistantConfig,
  type LogLevel,
  type NodeEnvironment,
} from './configuration';

export const REQUIRED_ENV_VARS = ['DATABASE_URL', 'JWT_SECRET'] as const;

const NODE_ENVIRONMENTS: readonly NodeEnvironment[] = [
  'development',
  'test',
  'production',
];
const LOG_LEVELS: readonly LogLevel[] = ['error', 'warn', 'info', 'debug'];
const DEFAULT_ALLOWED_ORIGINS = ['http://localhost:5173'] as const;
const DEFAULT_JWT_SECRET_MIN_BYTES = 32;

type EnvInput = Record<string, unknown>;

function rawValue(input: EnvInput, name: string): string | undefined {
  const value = input[name];

  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  return undefined;
}

function isBlank(value: string | undefined): boolean {
  return value === undefined || value.trim() === '';
}

function parseInteger(
  input: EnvInput,
  name: string,
  defaultValue: number,
  min: number,
  max: number | undefined,
  errors: string[],
): number {
  const raw = rawValue(input, name);

  if (isBlank(raw)) {
    return defaultValue;
  }

  const trimmed = raw!.trim();

  if (!/^\d+$/.test(trimmed)) {
    errors.push(`${name} must be an integer`);
    return defaultValue;
  }

  const value = Number(trimmed);

  if (
    !Number.isSafeInteger(value) ||
    value < min ||
    (max !== undefined && value > max)
  ) {
    const range =
      max === undefined ? `at least ${min}` : `between ${min} and ${max}`;
    errors.push(`${name} must be an integer ${range}`);
    return defaultValue;
  }

  return value;
}

function parseBoolean(
  input: EnvInput,
  name: string,
  defaultValue: boolean,
  errors: string[],
): boolean {
  const raw = rawValue(input, name);

  if (isBlank(raw)) {
    return defaultValue;
  }

  const normalized = raw!.trim().toLowerCase();

  if (normalized === 'true') {
    return true;
  }

  if (normalized === 'false') {
    return false;
  }

  errors.push(`${name} must be true or false`);
  return defaultValue;
}

function parseNodeEnvironment(
  input: EnvInput,
  errors: string[],
): NodeEnvironment {
  const raw = rawValue(input, 'NODE_ENV');

  if (isBlank(raw)) {
    return 'development';
  }

  const value = raw!.trim();

  if ((NODE_ENVIRONMENTS as readonly string[]).includes(value)) {
    return value as NodeEnvironment;
  }

  errors.push(`NODE_ENV must be one of ${NODE_ENVIRONMENTS.join(', ')}`);
  return 'development';
}

function parseLogLevel(input: EnvInput, errors: string[]): LogLevel {
  const raw = rawValue(input, 'LOG_LEVEL');

  if (isBlank(raw)) {
    return 'info';
  }

  const value = raw!.trim().toLowerCase();

  if ((LOG_LEVELS as readonly string[]).includes(value)) {
    return value as LogLevel;
  }

  errors.push(`LOG_LEVEL must be one of ${LOG_LEVELS.join(', ')}`);
  return 'info';
}

function collectDatabaseUrl(
  input: EnvInput,
  variableName: string,
  errors: string[],
): string {
  const raw = rawValue(input, variableName);

  if (isBlank(raw)) {
    errors.push(`${variableName} is required`);
    return '';
  }

  const value = raw!.trim();

  try {
    const parsed = new URL(value);
    const validProtocol =
      parsed.protocol === 'postgres:' || parsed.protocol === 'postgresql:';

    if (!validProtocol || parsed.hostname === '') {
      errors.push(`${variableName} must be a valid PostgreSQL connection URL`);
      return '';
    }
  } catch {
    errors.push(`${variableName} must be a valid PostgreSQL connection URL`);
    return '';
  }

  return value;
}

/**
 * Validates a PostgreSQL connection URL value under a caller-supplied variable
 * name and returns the trimmed URL. Errors never include the URL value.
 */
export function validateDatabaseUrl(
  raw: string | undefined,
  variableName = 'DATABASE_URL',
): string {
  const errors: string[] = [];
  const value = collectDatabaseUrl(
    { [variableName]: raw },
    variableName,
    errors,
  );

  if (errors.length > 0) {
    throw new Error(errors.join('; '));
  }

  return value;
}

/**
 * Validates `DATABASE_URL` from an environment map and throws the same clear
 * configuration error used by `parseEnv`; used by the migration data source.
 */
export function parseDatabaseUrl(input: EnvInput): string {
  const errors: string[] = [];
  const value = collectDatabaseUrl(input, 'DATABASE_URL', errors);

  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration: ${errors.join('; ')}`);
  }

  return value;
}

function parseJwtSecret(input: EnvInput, errors: string[]): string {
  const raw = rawValue(input, 'JWT_SECRET');

  if (isBlank(raw)) {
    errors.push('JWT_SECRET is required');
    return '';
  }

  if (Buffer.byteLength(raw!, 'utf8') < DEFAULT_JWT_SECRET_MIN_BYTES) {
    errors.push(
      `JWT_SECRET must be at least ${DEFAULT_JWT_SECRET_MIN_BYTES} bytes`,
    );
    return '';
  }

  return raw!;
}

function normalizeOrigin(entry: string): string | null {
  try {
    const url = new URL(entry);

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }

    if (url.username !== '' || url.password !== '') {
      return null;
    }

    if (url.pathname !== '/' || url.search !== '' || url.hash !== '') {
      return null;
    }

    return url.origin;
  } catch {
    return null;
  }
}

function parseAllowedOrigins(
  input: EnvInput,
  nodeEnv: NodeEnvironment,
  errors: string[],
): string[] {
  const raw = rawValue(input, 'ALLOWED_ORIGINS');
  const entries = (raw ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  if (entries.length === 0) {
    if (nodeEnv === 'production') {
      errors.push('ALLOWED_ORIGINS is required in production');
      return [];
    }

    return [...DEFAULT_ALLOWED_ORIGINS];
  }

  const normalized: string[] = [];
  let hasInvalidEntry = false;

  for (const entry of entries) {
    const origin = normalizeOrigin(entry);

    if (origin === null) {
      hasInvalidEntry = true;
      continue;
    }

    if (!normalized.includes(origin)) {
      normalized.push(origin);
    }
  }

  if (hasInvalidEntry || normalized.length === 0) {
    errors.push(
      'ALLOWED_ORIGINS must be a comma-separated list of valid http(s) origins',
    );
    return [];
  }

  return normalized;
}

/**
 * A Groq model ID: non-empty, without whitespace, control characters, or the
 * old OpenCode `#variant` suffix.
 */
const ASSISTANT_MODEL_PATTERN = /^[^\s#\p{Cc}]+$/u;

function parseAssistantModel(input: EnvInput): {
  model: string;
  modelValid: boolean;
} {
  const raw = rawValue(input, 'ASSISTANT_MODEL');

  if (isBlank(raw)) {
    return { model: DEFAULT_ASSISTANT_MODEL, modelValid: true };
  }

  const model = raw!.trim();
  return { model, modelValid: ASSISTANT_MODEL_PATTERN.test(model) };
}

/**
 * `GROQ_API_KEY` is optional at startup: absent/blank keeps the backend
 * running with the assistant unavailable. A non-blank value is trimmed and
 * never logged, echoed, or included in validation errors.
 */
function parseGroqApiKey(input: EnvInput): string | null {
  const raw = rawValue(input, 'GROQ_API_KEY');

  if (isBlank(raw)) {
    return null;
  }

  return raw!.trim();
}

function parseDefaultedPath(
  input: EnvInput,
  name: string,
  defaultValue: string,
): string {
  const raw = rawValue(input, name);

  if (isBlank(raw)) {
    return defaultValue;
  }

  return raw!.trim();
}

/**
 * Parses and validates every backend runtime variable in
 * PROJECT-TECHNICAL-SPEC section 2. Errors name only the invalid key (and the
 * expected shape), never a secret value.
 */
export function parseEnv(input: EnvInput): AppConfig {
  const errors: string[] = [];

  const nodeEnv = parseNodeEnvironment(input, errors);
  const databaseUrl = collectDatabaseUrl(input, 'DATABASE_URL', errors);
  const jwtSecret = parseJwtSecret(input, errors);
  const port = parseInteger(input, 'PORT', 3000, 0, 65535, errors);
  const sessionIdleMinutes = parseInteger(
    input,
    'SESSION_IDLE_MINUTES',
    30,
    1,
    undefined,
    errors,
  );
  const sessionAbsoluteHours = parseInteger(
    input,
    'SESSION_ABSOLUTE_HOURS',
    8,
    1,
    undefined,
    errors,
  );
  const sessionTouchIntervalSeconds = parseInteger(
    input,
    'SESSION_TOUCH_INTERVAL_SECONDS',
    300,
    1,
    undefined,
    errors,
  );
  const cookieSecure = parseBoolean(input, 'COOKIE_SECURE', false, errors);
  const argon2MemoryKib = parseInteger(
    input,
    'ARGON2_MEMORY_KIB',
    19456,
    8,
    4_194_304,
    errors,
  );
  const argon2TimeCost = parseInteger(
    input,
    'ARGON2_TIME_COST',
    2,
    1,
    100,
    errors,
  );
  const argon2Parallelism = parseInteger(
    input,
    'ARGON2_PARALLELISM',
    1,
    1,
    16,
    errors,
  );
  const argon2HashLength = parseInteger(
    input,
    'ARGON2_HASH_LENGTH',
    32,
    4,
    512,
    errors,
  );
  const argon2SaltLength = parseInteger(
    input,
    'ARGON2_SALT_LENGTH',
    16,
    8,
    512,
    errors,
  );

  if (argon2MemoryKib < 8 * argon2Parallelism) {
    errors.push(
      'ARGON2_MEMORY_KIB must be at least 8 times ARGON2_PARALLELISM',
    );
  }

  const allowedOrigins = parseAllowedOrigins(input, nodeEnv, errors);
  const uploadsDir = parseDefaultedPath(input, 'UPLOADS_DIR', './uploads');
  const logDir = parseDefaultedPath(input, 'LOG_DIR', './logs');
  const logLevel = parseLogLevel(input, errors);
  const logRetentionDays = parseInteger(
    input,
    'LOG_RETENTION_DAYS',
    90,
    1,
    undefined,
    errors,
  );

  const assistantModel = parseAssistantModel(input);
  const assistant: AssistantConfig = {
    model: assistantModel.model,
    modelValid: assistantModel.modelValid,
    groqApiKey: parseGroqApiKey(input),
    pendingActionTtlMinutes: parseInteger(
      input,
      'ASSISTANT_PENDING_ACTION_TTL_MINUTES',
      DEFAULT_ASSISTANT_PENDING_ACTION_TTL_MINUTES,
      1,
      undefined,
      errors,
    ),
  };

  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration: ${errors.join('; ')}`);
  }

  return {
    nodeEnv,
    port,
    databaseUrl,
    jwtSecret,
    sessionIdleMinutes,
    sessionAbsoluteHours,
    sessionTouchIntervalSeconds,
    cookieSecure,
    argon2MemoryKib,
    argon2TimeCost,
    argon2Parallelism,
    argon2HashLength,
    argon2SaltLength,
    allowedOrigins,
    appOrigins: allowedOrigins,
    uploadsDir,
    logDir,
    logLevel,
    logRetentionDays,
    isProduction: nodeEnv === 'production',
    assistant,
  };
}

/**
 * `@nestjs/config` validation hook: fails startup by throwing the clear
 * `parseEnv` error and otherwise returns the merged environment unchanged.
 */
export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  parseEnv(config);
  return config;
}
