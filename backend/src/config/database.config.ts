/**
 * Fixed typed database timing defaults for the local trial. These values are
 * deliberately not environment variables: the connection attempt and the
 * health endpoint check must always stay bounded (TASK-004, Q2).
 */
export interface DatabaseConfig {
  readonly connectTimeoutMs: number;
  readonly healthCheckTimeoutMs: number;
}

export const databaseConfig: DatabaseConfig = {
  connectTimeoutMs: 2_000,
  healthCheckTimeoutMs: 2_000,
};
