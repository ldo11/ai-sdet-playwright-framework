import fs from 'node:fs';
import path from 'node:path';
import { buildTraceabilitySummary, renderTraceabilityMarkdown, type RequirementsFile } from './summary.js';
import type { PlaywrightJsonReport } from '../triage/classifier.js';

const reqPath = process.argv[2] ?? 'quality/requirements.json';
const reportPath = process.argv[3] ?? 'test-results/playwright-report.json';
const outPath = process.argv[4] ?? 'test-results/traceability-summary.md';

if (!fs.existsSync(reqPath) || !fs.existsSync(reportPath)) {
  console.error(`Missing input file(s): req=${reqPath}, report=${reportPath}`);
  process.exit(1);
}

const reqFile = JSON.parse(fs.readFileSync(reqPath, 'utf8')) as RequirementsFile;
const report = JSON.parse(fs.readFileSync(reportPath, 'utf8')) as PlaywrightJsonReport;
const summary = buildTraceabilitySummary(reqFile, report);

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, renderTraceabilityMarkdown(summary), 'utf8');
const failedReqs = summary.rows.filter((r) => r.overall === 'fail').map((r) => r.reqId);
console.log(
  `Traceability: ${summary.coveredRequirements}/${summary.totalRequirements} covered, ${summary.orphanRequirements.length} orphan(s), ${failedReqs.length} failed -> ${outPath}`
);
if (summary.orphanRequirements.length > 0 || summary.unknownReqTags.length > 0 || failedReqs.length > 0) {
  process.exit(2);
}
