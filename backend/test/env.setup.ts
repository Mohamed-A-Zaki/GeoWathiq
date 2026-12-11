process.env.DATABASE_URL ??=
  'postgres://user:pass@localhost:5432/geowathiq_test';
process.env.JWT_SECRET ??= 'test-secret';
process.env.APP_ORIGINS ??= 'http://localhost:5173';
process.env.UPLOADS_DIR ??= './test-uploads';
process.env.PORT ??= '0';
