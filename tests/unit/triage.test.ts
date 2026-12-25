import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  buildTriageSummary,
  classifyFailure,
  extractFailuresFromReport,
  type PlaywrightJsonReport
} from '../../src/triage/classifier.js';
import { buildTraceabilitySummary, renderTraceabilityMarkdown } from '../../src/traceability/summary.js';

describe('deterministic failure triage classifier', () => {
  it('classifies offline fixture report into all four triage buckets', () => {
    const raw = fs.readFileSync('fixtures/reports/sample-failures.json', 'utf8');
    const report = JSON.parse(raw) as PlaywrightJsonReport;
    const failures = extractFailuresFromReport(report);
    const results = failures.map(classifyFailure);
    const summary = buildTriageSummary(results);

    assert.equal(summary.total, 4);
    assert.equal(summary.counts['product-defect'], 1);
    assert.equal(summary.counts['test-defect'], 1);
    assert.equal(summary.counts.environment, 1);
    assert.equal(summary.counts.flaky, 1);
  });

  it('classifies retry-pass failures as flaky even with timeout message', () => {
    const result = classifyFailure({
      testTitle: 'flaky test',
      file: 'tests/e2e/sample.spec.ts',
      status: 'expected',
      retries: 1,
      passedOnRetry: true,
      errorMessage: 'ECONNRESET'
    });
    assert.equal(result.bucket, 'flaky');
    assert.equal(result.ruleId, 'TRIAGE-FLAKY-001');
  });

  it('falls back safely with low confidence for unknown signatures', () => {
    const result = classifyFailure({
      testTitle: 'mystery failure',
      file: 'tests/e2e/sample.spec.ts',
      status: 'unexpected',
      retries: 0,
      passedOnRetry: false,
      errorMessage: 'Some completely unrecognized custom error'
    });
    assert.equal(result.bucket, 'test-defect');
    assert.equal(result.confidence, 'low');
    assert.equal(result.ruleId, 'TRIAGE-UNKNOWN-FALLBACK');
  });
});

describe('traceability summary builder', () => {
  it('maps [REQ-###][TC-###] tags and detects orphans and unknown tags', () => {
    const reqFile = {
      project: 'demo',
      version: '1.0.0',
      requirements: [
        { id: 'REQ-001', title: 'Auth', priority: 'must', status: 'active' },
        { id: 'REQ-002', title: 'Create', priority: 'must', status: 'active' }
      ]
    };
    const report: PlaywrightJsonReport = {
      suites: [
        {
          title: 'Suite',
          specs: [
            { title: '[REQ-001][TC-001] logs in', tests: [{ status: 'expected' }] },
            { title: '[REQ-999][TC-099] bogus tag', tests: [{ status: 'expected' }] }
          ]
        }
      ]
    };
    const summary = buildTraceabilitySummary(reqFile, report);
    assert.equal(summary.coveredRequirements, 1);
    assert.deepEqual(summary.orphanRequirements, ['REQ-002']);
    assert.deepEqual(summary.unknownReqTags, ['REQ-999']);
    const md = renderTraceabilityMarkdown(summary);
    assert.match(md, /REQ-001/);
    assert.match(md, /uncovered/);
  });

  it('marks requirement overall status as fail when any linked test fails', () => {
    const reqFile = {
      project: 'demo',
      version: '1.0.0',
      requirements: [{ id: 'REQ-001', title: 'Auth', priority: 'must', status: 'active' }]
    };
    const report: PlaywrightJsonReport = {
      suites: [
        {
          title: 'Suite',
          specs: [
            { title: '[REQ-001][TC-001] passes', tests: [{ status: 'expected' }] },
            { title: '[REQ-001][TC-002] fails', tests: [{ status: 'unexpected' }] }
          ]
        }
      ]
    };
    const summary = buildTraceabilitySummary(reqFile, report);
    assert.equal(summary.rows[0]?.overall, 'fail');
  });
});
