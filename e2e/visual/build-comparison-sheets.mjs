#!/usr/bin/env node
/**
 * TASK-035 companion: builds side-by-side prototype/app comparison sheets
 * from capture-manifest.json so a reviewer can compare each matrix cell.
 *
 * Usage (after capture-visual-parity.mjs):
 *   node e2e/visual/build-comparison-sheets.mjs
 *
 * Optional environment variables:
 *   VISUAL_OUTPUT_DIR  Evidence directory (default docs/testing/evidence/visual-parity)
 *   VISUAL_FILTER      Substring filter on the cell key (default empty)
 *   VISUAL_LOCALE      ar | en | all (default all)
 */
import { chromium } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..', '..');
const OUTPUT_DIR = path.resolve(
  REPO_ROOT,
  process.env.VISUAL_OUTPUT_DIR ?? 'docs/testing/evidence/visual-parity',
);
const FILTER = process.env.VISUAL_FILTER ?? '';
const LOCALE_FILTER = (process.env.VISUAL_LOCALE ?? 'all').toLowerCase();

function matches(value) {
  return !FILTER || value.toLowerCase().includes(FILTER.toLowerCase());
}

async function imageDataUrl(relativePath) {
  const bytes = await readFile(path.join(OUTPUT_DIR, relativePath));
  return `data:image/png;base64,${bytes.toString('base64')}`;
}

async function main() {
  const manifest = JSON.parse(
    await readFile(path.join(OUTPUT_DIR, 'capture-manifest.json'), 'utf8'),
  );
  const byKey = new Map();
  for (const entry of manifest.entries) {
    const key = `${entry.cell}|${entry.locale}|${entry.viewport}|${entry.site}`;
    byKey.set(key, entry);
  }

  const pairs = [];
  for (const cell of manifest.cells) {
    if (!matches(cell.key)) continue;
    for (const locale of manifest.environment.locales) {
      if (LOCALE_FILTER !== 'all' && locale !== LOCALE_FILTER) continue;
      const rows = [];
      let complete = true;
      for (const viewport of manifest.environment.viewports) {
        const prototype = byKey.get(
          `${cell.key}|${locale}|${viewport.id}|prototype`,
        );
        const app = byKey.get(`${cell.key}|${locale}|${viewport.id}|app`);
        if (!prototype || !app) {
          complete = false;
          break;
        }
        rows.push({ viewport, prototype, app });
      }
      if (complete) {
        pairs.push({ cell, locale, rows });
      }
    }
  }

  const comparisonDir = path.join(OUTPUT_DIR, 'comparison');
  await mkdir(comparisonDir, { recursive: true });

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1000, height: 800 },
      deviceScaleFactor: 1,
    });
    for (const pair of pairs) {
      const fileBase = `${pair.cell.key}__${pair.locale}`;
      const rowHtml = [];
      for (const row of pair.rows) {
        const prototypeSrc = await imageDataUrl(row.prototype.screenshot);
        const appSrc = await imageDataUrl(row.app.screenshot);
        rowHtml.push(`<div class="row">
  <div class="col"><div class="label">Prototype — ${row.viewport.id} ${row.viewport.width}×${row.viewport.height}</div>
    <div class="shot ${row.viewport.id === 'mobile' ? 'mobile' : ''}"><img src="${prototypeSrc}"></div></div>
  <div class="col"><div class="label">App — ${row.viewport.id} ${row.viewport.width}×${row.viewport.height}</div>
    <div class="shot ${row.viewport.id === 'mobile' ? 'mobile' : ''}"><img src="${appSrc}"></div></div>
</div>`);
      }
      const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box}
  body{margin:0;background:#0f172a;color:#f8fafc;font-family:Segoe UI,Arial,sans-serif}
  header{padding:12px 16px;background:#1e293b;border-bottom:1px solid #334155}
  header h1{margin:0;font-size:16px}
  header p{margin:2px 0 0;font-size:12px;color:#cbd5e1}
  .row{display:grid;grid-template-columns:440px 440px;gap:16px;justify-content:center;padding:12px 16px;border-bottom:1px solid #334155}
  .col{min-width:0}
  .label{font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:#93c5fd;margin-bottom:4px}
  .shot{background:#fff;border:1px solid #475569;border-radius:4px;overflow:hidden;display:flex;justify-content:center}
  .shot img{display:block;width:440px;height:auto}
  .mobile img{width:210px}
</style></head><body>
<header><h1>${escapeHtml(pair.cell.screen)} — ${escapeHtml(pair.cell.variant ?? pair.cell.role)}</h1>
<p>Cell: ${escapeHtml(pair.cell.key)} · Locale: ${escapeHtml(pair.locale)} · Prototype (left) vs App (right) · Demo-only prototype elements excluded</p></header>
${rowHtml.join('\n')}
</body></html>`;

      await page.setContent(html, { waitUntil: 'load' });
      const sheetPath = path.join(comparisonDir, `${fileBase}.png`);
      await page.screenshot({ path: sheetPath, fullPage: true });
      console.log(`Sheet: ${path.relative(REPO_ROOT, sheetPath)}`);
    }
  } finally {
    await browser.close();
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
