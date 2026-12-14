# API Latency SLA Monitor

A Node.js project for monitoring API latency and error rates against configured SLA rules.

## Current Setup

- The project is located in `api-latency-monitor/`.
- Node.js project metadata and npm scripts are defined in `api-latency-monitor/package.json`.
- `csv-parse` reads CSV input synchronously.
- `jest` provides the test framework.
- `nodemon` supports automatic restarts during development.
- `telemetry.csv` contains sample daily API latency and error telemetry.
- `rules.json` contains the monitor's alert rules.
- `src/parser.js` provides helpers for loading telemetry and rule data.
- `tests/testValidator.js` is a standalone smoke check that runs the parser and validators against the sample files.

## Telemetry Data

The `api-latency-monitor/telemetry.csv` file provides sample daily API metrics with the following columns:

| Column | Description |
| --- | --- |
| `date` | Date of the measurement |
| `endpoint` | API endpoint |
| `p95_ms` | 95th percentile latency in milliseconds |
| `error_rate` | Fraction of requests that resulted in errors |

Example records include `/v1/payments` latency data from September 1 through September 6, 2026 and one `/v1/orders` record from September 1, 2026.

## CSV and Rules Parsing

The `api-latency-monitor/src/parser.js` module provides two input-loading helpers:

- `readTelemetry(filePath)` reads a UTF-8 CSV file and converts each row into an object using `csv-parse/sync`. The header row supplies property names, empty lines are skipped, and surrounding whitespace is trimmed.
- `readRules(filePath)` reads a UTF-8 JSON file and parses it into a JavaScript object.

These helpers keep file-reading and data deserialization separate from monitoring logic. This makes the rest of the application easier to test and allows telemetry and rule changes without changing the rule-processing code.

Example:

```js
const { readTelemetry, readRules } = require("./src/parser");

const telemetry = readTelemetry("./telemetry.csv");
const rules = readRules("./rules.json");
```

## Input Validation

The `api-latency-monitor/src/validator.js` module validates parsed telemetry and rule configuration before processing:

- `validateTelemetry(records)` rejects empty input, missing or blank fields, invalid `YYYY-MM-DD` dates, empty endpoints, negative or non-numeric `p95_ms`, and `error_rate` values outside `0` to `1`. It also rejects duplicate endpoint/date combinations and returns cleaned records with the latency and error rate converted to numbers.
- `validateRules(rules)` requires a non-empty array, unique non-empty rule IDs, string endpoints, supported rule types, and valid type-specific parameters. It returns the rules unchanged.

The validator throws an error when it finds the first invalid value.

Duplicate records and rule IDs are rejected, not ignored or overwritten. Telemetry records are duplicates when the trimmed date and endpoint match an earlier record; the same endpoint on another date is allowed. Rule IDs are converted to strings before comparison, so numeric `1` and string `"1"` collide. IDs are checked for blankness after trimming, but surrounding whitespace is not removed for duplicate comparison, so `"1"` and `" 1 "` are distinct. A duplicate causes validation to throw and stop.

Supported rule types and their required parameters are:

| Rule type | Required parameters |
| --- | --- |
| `sla_breach` | `max_ms` (non-negative), `consecutive_days` (positive integer), `cooldown_days` (non-negative integer) |
| `pct_spike` | `window_days` (positive integer), `increase_pct` (non-negative), `min_baseline_ms` (non-negative) |
| `error_budget_burn` | `window_days` (positive integer), `max_avg_error_rate` (between `0` and `1`) |
| `p95_volatility` | `window_days` (positive integer), `max_range_ms` (non-negative) |

## Requirements

- Node.js 22 or newer
- npm 10 or newer

## Installation

```bash
cd api-latency-monitor
npm install
```

## Running the Project

```bash
npm start
```

## Running Tests

```bash
npx jest
```

## Running the Validator Smoke Check

From the `api-latency-monitor/` directory, run:

```bash
node tests/testValidator.js
```

The script loads `telemetry.csv` and `rules.json`, passes the parsed data to `validateTelemetry()` and `validateRules()`, then prints the cleaned telemetry and validated rules when successful. If validation throws an error, it prints a failure message. This is a manual integration check, separate from the Jest test suite.
