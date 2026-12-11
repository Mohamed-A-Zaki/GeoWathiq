export const REQUIRED_ENV_VARS = [
  'DATABASE_URL',
  'JWT_SECRET',
  'APP_ORIGINS',
  'UPLOADS_DIR',
] as const;

export type RequiredEnvVar = (typeof REQUIRED_ENV_VARS)[number];

/**
 * Fails fast when a required environment variable is missing or blank, naming
 * every variable that must be provided before the backend can start.
 */
export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const missing = REQUIRED_ENV_VARS.filter((name) => {
    const value = config[name];
    if (value === undefined || value === null) {
      return true;
    }
    return typeof value === 'string' && value.trim() === '';
  });

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. ` +
        'Provide them in the environment (or a local .env file) before starting the backend.',
    );
  }

  return config;
}
