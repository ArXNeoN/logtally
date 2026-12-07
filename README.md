# Logtally

Logtally summarizes JSON Lines HTTP logs. It reports total matching requests, server errors, malformed records, and the busiest routes with their mean response times. It runs on Node.js 22 or later and uses no third-party packages.

## Run it

```sh
node cli.js sample.jsonl
node cli.js --min-status 400 --top 3 sample.jsonl
node cli.js --json < sample.jsonl
node --test
```

In PowerShell, pipe a file with `Get-Content sample.jsonl | node cli.js --json`. To use the shorter `logtally` command locally, run `npm link` from this directory.

## How to use

Open the [browser demo](https://arxneon.github.io/logtally.html) and choose **Load sample**. Set **Minimum HTTP status** to `400` and select **Analyze** to see the matching requests and the breakdown by route. The equivalent command is `node cli.js --min-status 400 sample.jsonl`.

![Load sample logs, filter for status 400 and above, and read the route summary](https://arxneon.github.io/logtally-guide.gif)

## Input and output

Each nonempty input line contains one object with a `path` beginning with `/`, an integer HTTP `status` from 100 to 599, and a nonnegative numeric `durationMs`. Blank lines are ignored. Malformed lines count toward `skipped`. The minimum-status threshold applies only to valid records. Server errors are statuses 500–599.

Query strings are removed before grouping so requests to the same path count together. Ranking uses request count, then server-error count, then path. The result has up to `--top` routes. The totals cover every matched record, including routes outside the top list.

## How it works

`cli.js` uses Node's argument parser and reads the given file or standard input line by line. `analyze.js` parses, validates and aggregates each line into a map, holding one record per distinct route. Finishing sorts the route map and calculates average response times. The browser demo calls the same module. File I/O and command-line argument handling live in the CLI entry point.
