import { tmpdir } from 'node:os';
import { join } from 'node:path';

const testRoot = join(
  tmpdir(),
  'geowathiq-assistant-pending-actions-tests',
  String(process.pid),
);

process.env.NODE_ENV = 'test';
process.env.PORT = '0';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgres://user:pass@localhost:5432/geowathiq_test';
process.env.JWT_SECRET = '0123456789abcdef0123456789abcdef';
process.env.SESSION_IDLE_MINUTES = '30';
process.env.SESSION_ABSOLUTE_HOURS = '8';
process.env.SESSION_TOUCH_INTERVAL_SECONDS = '300';
process.env.COOKIE_SECURE = 'false';
process.env.ALLOWED_ORIGINS = 'http://localhost:5173';
process.env.UPLOADS_DIR = join(testRoot, 'uploads');
process.env.LOG_DIR = join(testRoot, 'logs');
process.env.LOG_LEVEL = 'info';
process.env.LOG_RETENTION_DAYS = '90';

// Tests control the TTL explicitly; default is checked with it unset.
delete process.env.ASSISTANT_API_KEY;
delete process.env.ASSISTANT_MODEL;
delete process.env.ASSISTANT_PENDING_ACTION_TTL_MINUTES;
