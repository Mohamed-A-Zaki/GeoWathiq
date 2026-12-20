import { OpsError, runCli } from './common';
import { parseLogOpsConfig, rotateLogs } from './logs';

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  if (argv.includes('--help') || argv.includes('-h')) {
    process.stdout.write(
      [
        'Usage: rotate-logs.ts',
        '',
        'Compresses completed past-day app log files and deletes matching log files',
        'older than LOG_RETENTION_DAYS (default 90) strictly inside LOG_DIR (default ./logs).',
        'Prints a JSON summary with counts and freed bytes; log content is never printed.',
        '',
      ].join('\n'),
    );
    return;
  }

  if (argv.length > 0) {
    throw new OpsError(
      `rotate-logs takes no arguments; configure LOG_DIR and LOG_RETENTION_DAYS (unexpected: ${argv[0]})`,
    );
  }

  const config = parseLogOpsConfig(process.env);
  const summary = await rotateLogs({
    logDir: config.logDir,
    retentionDays: config.retentionDays,
  });
  process.stdout.write(`${JSON.stringify(summary)}\n`);
}

if (require.main === module) {
  runCli(main);
}
