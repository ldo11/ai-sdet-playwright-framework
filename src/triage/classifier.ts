export type TriageBucket = 'product-defect' | 'test-defect' | 'environment' | 'flaky';

export interface FailureRecord {
  testTitle: string;
  file: string;
  status: string;
  retries: number;
  passedOnRetry: boolean;
  errorMessage: string;
}

export interface TriageResult extends FailureRecord {
  bucket: TriageBucket;
  ruleId: string;
  confidence: 'high' | 'medium' | 'low';
  recommendedAction: string;
}

const ENV_PATTERNS = [
  /ECONNREFUSED/i,
  /ECONNRESET/i,
  /ENOTFOUND/i,
  /ERR_CONNECTION_REFUSED/i,
  /net::ERR_/i,
  /503 Service Unavailable/i,
  /502 Bad Gateway/i,
  /504 Gateway Timeout/i,
  /ETIMEDOUT/i
];

const TEST_DEFECT_PATTERNS = [
  /strict mode violation/i,
  /locator\.[\w]+:.*resolved to \d+ elements/i,
  /SyntaxError/i,
  /TypeError:.*is not a function/i,
  /ReferenceError/i,
  /invalid selector/i,
  /Target page, context or browser has been closed/i
];

const PRODUCT_DEFECT_PATTERNS = [
  /expect\(.*\)\.(toBe|toEqual|toContain|toHaveText|toBeVisible|toHaveCount|toBeTruthy)/i,
  /Expected status.*received/i,
  /status code.*500/i,
  /accessibility violations/i
];

export function classifyFailure(record: FailureRecord): TriageResult {
  if (record.passedOnRetry || (record.retries > 0 && record.status === 'flaky')) {
    return {
      ...record,
      bucket: 'flaky',
      ruleId: 'TRIAGE-FLAKY-001',
      confidence: 'high',
      recommendedAction: 'Quarantine candidate: inspect timing/shared state and remove nondeterministic waits.'
    };
  }

  const msg = record.errorMessage || '';

  if (ENV_PATTERNS.some((re) => re.test(msg))) {
    return {
      ...record,
      bucket: 'environment',
      ruleId: 'TRIAGE-ENV-001',
      confidence: 'high',
      recommendedAction: 'Verify SUT health, network availability, and container/service startup logs before reopening as a bug.'
    };
  }

  if (TEST_DEFECT_PATTERNS.some((re) => re.test(msg))) {
    return {
      ...record,
      bucket: 'test-defect',
      ruleId: 'TRIAGE-TEST-001',
      confidence: 'high',
      recommendedAction: 'Update locator strategy, fixture teardown, or test code error; run AI-draft review checklist.'
    };
  }

  if (PRODUCT_DEFECT_PATTERNS.some((re) => re.test(msg))) {
    return {
      ...record,
      bucket: 'product-defect',
      ruleId: 'TRIAGE-PROD-001',
      confidence: 'medium',
      recommendedAction: 'Inspect trace/screenshot and confirm requirement oracle; file defect if application behavior deviates.'
    };
  }

  return {
    ...record,
    bucket: 'test-defect',
    ruleId: 'TRIAGE-UNKNOWN-FALLBACK',
    confidence: 'low',
    recommendedAction: 'Human triage required: error signature did not match deterministic rules.'
  };
}

interface PlaywrightJsonSpec {
  title: string;
  file?: string;
  tests?: Array<{
    status?: string;
    results?: Array<{
      status?: string;
      error?: { message?: string };
      errors?: Array<{ message?: string }>;
    }>;
  }>;
}

interface PlaywrightJsonSuite {
  title: string;
  file?: string;
  specs?: PlaywrightJsonSpec[];
  suites?: PlaywrightJsonSuite[];
}

export interface PlaywrightJsonReport {
  suites?: PlaywrightJsonSuite[];
}

export function extractFailuresFromReport(report: PlaywrightJsonReport): FailureRecord[] {
  const failures: FailureRecord[] = [];

  function walk(suite: PlaywrightJsonSuite, parentFile: string) {
    const file = suite.file ?? parentFile;
    for (const spec of suite.specs ?? []) {
      for (const t of spec.tests ?? []) {
        const results = t.results ?? [];
        const retries = Math.max(0, results.length - 1);
        const passedOnRetry = t.status === 'flaky' || (results.some((r) => r.status === 'failed') && results.at(-1)?.status === 'passed');
        const hasFailure = results.some((r) => r.status === 'failed' || r.status === 'timedOut') || t.status === 'unexpected' || passedOnRetry;
        if (!hasFailure) continue;
        const failingResult = results.find((r) => r.status === 'failed' || r.status === 'timedOut') ?? results[0];
        const errorMessage =
          failingResult?.error?.message ??
          failingResult?.errors?.map((e) => e.message ?? '').filter(Boolean).join('\n') ??
          '';
        failures.push({
          testTitle: spec.title,
          file: spec.file ?? file,
          status: t.status ?? 'unexpected',
          retries,
          passedOnRetry,
          errorMessage
        });
      }
    }
    for (const child of suite.suites ?? []) {
      walk(child, file);
    }
  }

  for (const suite of report.suites ?? []) {
    walk(suite, suite.file ?? 'unknown');
  }
  return failures;
}

export function buildTriageSummary(results: TriageResult[]): {
  total: number;
  counts: Record<TriageBucket, number>;
  results: TriageResult[];
} {
  const counts: Record<TriageBucket, number> = {
    'product-defect': 0,
    'test-defect': 0,
    environment: 0,
    flaky: 0
  };
  for (const r of results) {
    counts[r.bucket] += 1;
  }
  return { total: results.length, counts, results };
}
