import assert from "node:assert/strict";
import { test } from "node:test";
import { createReport, formatReport } from "./analyze.js";

test("groups paths, ranks routes, and counts server errors", () => {
  const collector = createReport({ top: 1 });
  for (const line of [
    '{"path":"/catalog?limit=10","status":200,"durationMs":42}',
    '{"path":"/catalog?limit=20","status":503,"durationMs":850}',
    '{"path":"/alias","status":404,"durationMs":14}'
  ]) collector.add(line);
  assert.deepEqual(collector.finish(), {
    matched: 3, errors: 1, skipped: 0,
    routes: [{ path: "/catalog", requests: 2, errors: 1, averageMs: 446 }]
  });
});

test("filters good records and counts malformed lines independently", () => {
  const collector = createReport({ minStatus: 500 });
  for (const line of [" ", "bad json", "null", '{"path":"/bad","status":600,"durationMs":5}',
    '{"path":"/ok","status":200,"durationMs":3}']) collector.add(line);
  const result = collector.finish();
  assert.deepEqual(result, { matched: 0, errors: 0, skipped: 3, routes: [] });
  assert.match(formatReport(result), /Invalid lines: 3/);
});

test("strips terminal controls from route labels in the text report", () => {
  const collector = createReport();
  collector.add(JSON.stringify({ path: "/\u001b[31m", status: 200, durationMs: 2 }));
  assert.ok(!formatReport(collector.finish()).includes("\u001b"));
});
