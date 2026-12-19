import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import axe from 'axe-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export interface AxeScanSummary {
  screen: string;
  locale: string;
  urlPath: string;
  violationCount: number;
  seriousOrCritical: number;
  violations: Array<{
    id: string;
    impact: string | null;
    help: string;
    nodes: string[];
  }>;
}

const recorded: AxeScanSummary[] = [];

/**
 * Runs an axe-core WCAG 2.2 AA scan on the current page state and records a
 * sanitized summary (no page text, no cookies, no tokens). The caller asserts
 * on `seriousOrCritical` so the test fails on serious or critical violations.
 */
export async function scanScreen(
  page: Page,
  screen: string,
  locale: string,
): Promise<AxeScanSummary> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();

  const violations = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact ?? null,
    help: violation.help,
    nodes: violation.nodes.map((node) => node.target.join(' ')),
  }));

  const summary: AxeScanSummary = {
    screen,
    locale,
    urlPath: new URL(page.url()).pathname,
    violationCount: violations.length,
    seriousOrCritical: violations.filter(
      (violation) =>
        violation.impact === 'serious' || violation.impact === 'critical',
    ).length,
    violations,
  };
  recorded.push(summary);
  return summary;
}

/** Writes the accumulated sanitized scan report when E2E_A11Y_REPORT is set. */
export function writeAxeReport(projectName: string): void {
  const reportDir = process.env.E2E_A11Y_REPORT;

  if (!reportDir || recorded.length === 0) {
    return;
  }

  const file = `${reportDir}/axe-${projectName}.json`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(
    file,
    `${JSON.stringify(
      {
        tool: '@axe-core/playwright',
        axeCoreVersion: axe.version,
        project: projectName,
        generatedAt: new Date().toISOString(),
        scans: recorded,
      },
      null,
      2,
    )}\n`,
  );
}
