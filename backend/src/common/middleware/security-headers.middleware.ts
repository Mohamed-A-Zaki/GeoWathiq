import type { RequestHandler } from 'express';

/**
 * Tile sources compatible with the approved trial map (Leaflet + OSM tile
 * template) so the restrictive CSP does not block configured map tiles.
 */
export const TILE_IMAGE_SOURCES = [
  'https://tile.openstreetmap.org',
  'https://*.tile.openstreetmap.org',
];

export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${TILE_IMAGE_SOURCES.join(' ')}`,
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

/** Applies the baseline security headers to every API response (ARCH-037). */
export function createSecurityHeadersMiddleware(): RequestHandler {
  return (_request, response, next) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'same-origin');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('Content-Security-Policy', CONTENT_SECURITY_POLICY);
    response.removeHeader('X-Powered-By');
    next();
  };
}
