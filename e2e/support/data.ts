/** Per-run unique data and a valid image fixture for e2e setup. */

let sequence = 0;

function uniqueSuffix(): string {
  sequence += 1;
  return `${Date.now().toString(36)}${process.pid.toString(36)}${sequence.toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

/** A unique display name that stays readable in test output. */
export function uniqueName(prefix: string): string {
  return `${prefix} ${uniqueSuffix()}`;
}

/**
 * A unique username satisfying the 3-50 ASCII letters/digits/dots/
 * underscores/hyphens rule (PRD-047, TDR-022).
 */
export function uniqueUsername(prefix = 'e2e'): string {
  return `${prefix}.${uniqueSuffix()}`.slice(0, 50);
}

/** A valid 1x1 PNG; the API checks its leading bytes (ARCH-038). */
export const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=',
  'base64',
);

/** The multipart photo value Playwright's `setInputFiles` and API calls use. */
export function photoFile(): {
  name: string;
  mimeType: 'image/png';
  buffer: Buffer;
} {
  return {
    name: 'asset.png',
    mimeType: 'image/png',
    buffer: TINY_PNG,
  };
}
