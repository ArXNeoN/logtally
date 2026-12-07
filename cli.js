#!/usr/bin/env node
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { createReport, formatReport } from "./analyze.js";

const usage = "Usage: logtally [--min-status 100–599] [--top 1–100] [--json] [FILE|-]";

function integer(value, label, min, max) {
  if (!/^\d+$/.test(value) || Number(value) < min || Number(value) > max) {
    throw new RangeError(`${label} must be an integer from ${min} to ${max}`);
  }
  return Number(value);
}

async function run() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: "boolean", short: "h" },
      json: { type: "boolean" },
      "min-status": { type: "string", default: "100" },
      top: { type: "string", default: "5" }
    }
  });
  if (values.help) {
    process.stdout.write(usage + "\n");
    return;
  }
  if (positionals.length > 1) throw new Error("provide one file or use standard input");
  const minStatus = integer(values["min-status"], "--min-status", 100, 599);
  const top = integer(values.top, "--top", 1, 100);
  const file = positionals[0];
  if ((!file || file === "-") && process.stdin.isTTY) throw new Error("provide a file or pipe log data");
  const input = file && file !== "-" ? createReadStream(file, { encoding: "utf8" }) : process.stdin;
  const reader = createInterface({ input, crlfDelay: Infinity });
  const report = createReport({ minStatus, top });
  for await (const line of reader) report.add(line);
  const result = report.finish();
  process.stdout.write((values.json ? JSON.stringify(result, null, 2) : formatReport(result)) + "\n");
}

run().catch((error) => {
  process.stderr.write(`logtally: ${error.message}\n${usage}\n`);
  process.exitCode = 1;
});
