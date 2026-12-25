import type { PlaywrightJsonReport } from '../triage/classifier.js';

export interface RequirementDef {
  id: string;
  title: string;
  priority: string;
  status: string;
}

export interface RequirementsFile {
  project: string;
  version: string;
  requirements: RequirementDef[];
}

export interface TraceRow {
  reqId: string;
  title: string;
  tests: Array<{ tag: string; title: string; status: 'pass' | 'fail' | 'flaky' | 'skipped' }>;
  overall: 'pass' | 'fail' | 'flaky' | 'uncovered';
}

export interface TraceSummary {
  totalRequirements: number;
  coveredRequirements: number;
  orphanRequirements: string[];
  unknownReqTags: string[];
  rows: TraceRow[];
}

const TAG_RE = /\[(REQ-\d+)\]\[(TC-\d+)\]/g;

export function buildTraceabilitySummary(reqFile: RequirementsFile, report: PlaywrightJsonReport): TraceSummary {
  const reqMap = new Map(reqFile.requirements.map((r) => [r.id, r]));
  const hitsByReq = new Map<string, TraceRow['tests']>();
  const unknownSet = new Set<string>();

  function walk(suites: PlaywrightJsonReport['suites']) {
    for (const suite of suites ?? []) {
      for (const spec of suite.specs ?? []) {
        const matches = [...spec.title.matchAll(TAG_RE)];
        if (matches.length === 0) continue;
        const t = spec.tests?.[0];
        let status: TraceRow['tests'][number]['status'] = 'skipped';
        if (t?.status === 'expected') status = 'pass';
        else if (t?.status === 'flaky') status = 'flaky';
        else if (t?.status === 'unexpected') status = 'fail';

        for (const m of matches) {
          const reqId = m[1];
          const tcId = m[2];
          if (!reqMap.has(reqId)) {
            unknownSet.add(reqId);
            continue;
          }
          const list = hitsByReq.get(reqId) ?? [];
          list.push({ tag: tcId, title: spec.title, status });
          hitsByReq.set(reqId, list);
        }
      }
      if (suite.suites) walk(suite.suites);
    }
  }

  walk(report.suites);

  const rows: TraceRow[] = reqFile.requirements.map((req) => {
    const tests = hitsByReq.get(req.id) ?? [];
    let overall: TraceRow['overall'] = 'uncovered';
    if (tests.some((t) => t.status === 'fail')) overall = 'fail';
    else if (tests.some((t) => t.status === 'flaky')) overall = 'flaky';
    else if (tests.some((t) => t.status === 'pass')) overall = 'pass';
    return { reqId: req.id, title: req.title, tests, overall };
  });

  const orphanRequirements = rows.filter((r) => r.overall === 'uncovered').map((r) => r.reqId);
  return {
    totalRequirements: rows.length,
    coveredRequirements: rows.length - orphanRequirements.length,
    orphanRequirements,
    unknownReqTags: [...unknownSet].sort(),
    rows
  };
}

export function renderTraceabilityMarkdown(summary: TraceSummary): string {
  const lines = [
    '# Traceability Summary',
    '',
    `- Requirements covered: **${summary.coveredRequirements} / ${summary.totalRequirements}**`,
    `- Orphan requirements: **${summary.orphanRequirements.length}**`,
    `- Unknown REQ tags: **${summary.unknownReqTags.length}**`,
    '',
    '| REQ | Requirement | Linked TCs | Status |',
    '|---|---|---|---|'
  ];
  for (const row of summary.rows) {
    const tcs = row.tests.length > 0 ? row.tests.map((t) => `${t.tag} (${t.status})`).join(', ') : '—';
    lines.push(`| ${row.reqId} | ${row.title} | ${tcs} | ${row.overall} |`);
  }
  return lines.join('\n') + '\n';
}
