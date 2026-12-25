import fs from 'node:fs';
import path from 'node:path';
import { buildTriageSummary, classifyFailure, extractFailuresFromReport, type PlaywrightJsonReport } from './classifier.js';

const inputPath = process.argv[2] ?? 'test-results/playwright-report.json';
const outputPath = process.argv[3] ?? 'test-results/triage-summary.json';

if (!fs.existsSync(inputPath)) {
  console.error(`Triage input report not found: ${inputPath}`);
  process.exit(1);
}

let report: PlaywrightJsonReport;
try {
  report = JSON.parse(fs.readFileSync(inputPath, 'utf8')) as PlaywrightJsonReport;
} catch {
  console.error(`Failed to parse Playwright JSON report: ${inputPath}`);
  process.exit(1);
}

const failures = extractFailuresFromReport(report);
const classified = failures.map(classifyFailure);
const summary = buildTriageSummary(classified);

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(summary, null, 2) + '\n', 'utf8');

console.log(`Triage complete: ${summary.total} failure(s) classified -> ${outputPath}`);
console.log(
  `  product-defect=${summary.counts['product-defect']} test-defect=${summary.counts['test-defect']} environment=${summary.counts.environment} flaky=${summary.counts.flaky}`
);
