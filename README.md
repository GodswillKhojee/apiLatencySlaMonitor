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
- `src/processor.js` sorts telemetry by date and groups it by endpoint.
- `src/dateUtils.js` provides a helper for checking whether two dates are consecutive.
- `tests/testValidator.js` is a standalone smoke check that runs the parser and validators against the sample files.
- `tests/testProcessor.js` is a standalone smoke check that parses, validates, and processes sample telemetry.
- `tests/testDateUtils.js` demonstrates the consecutive-day helper with sample dates.
- `tests/testPercentageSpike.js` demonstrates percentage-spike alert detection with sample records.
- `tests/testErrorBudgetBurn.js` demonstrates error-budget-burn detection with sample records.
- `tests/testP95Volatility.js` demonstrates p95-volatility alert detection with sample records.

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

## SLA Breach Rule

The `api-latency-monitor/src/rules/slaBreach.js` module exports `checkSlaBreach(records, rule)`. It expects chronologically ordered records for the rule's endpoint and returns an array of alerts (empty when no alert is triggered).

For each record, the rule increments a counter when `p95_ms` is strictly greater than `rule.max_ms`; a value at or below the limit resets the counter. A gap in dates also resets it. When the counter reaches `rule.consecutive_days`, the rule checks that at least `rule.cooldown_days` have elapsed since the previous alert, then emits an alert with the date, rule ID, endpoint, and type. A continuous breach streak triggers at the configured day count, not on every later day in that same streak.

For the configured `/v1/payments` rule, the limit is 300 ms for two consecutive days, with a three-day cooldown. The sample measurements exceed the limit on September 2 and 3, so they trigger an alert on September 3. September 4 is below the limit and resets the streak; the September 5 and 6 measurements trigger another alert on September 6, after the cooldown has elapsed.

## Percentage Spike Rule

The `api-latency-monitor/src/rules/percentageSpike.js` module exports `checkPercentageSpike(records, rule)`. For each date with enough history, it checks that the preceding `window_days` records and the current record form consecutive days. It averages the previous records' `p95_ms` values, skips the comparison if that baseline is below `min_baseline_ms`, and calculates the current reading's percentage increase over the baseline. If the increase meets or exceeds `increase_pct`, the function adds an alert containing the date, rule ID, endpoint, and rule type. It assumes records are already in date order and does not apply a cooldown.

The configured `/v1/orders` rule uses a five-day window, a minimum baseline of 200 ms, and a 25% increase threshold. `tests/testPercentageSpike.js` demonstrates the calculation with six consecutive dates: the first five readings average 200 ms, and the sixth reading is 260 ms (30% above baseline), producing an alert for September 6. This is a standalone example script, not an automated Jest test. Run it from the `api-latency-monitor/` directory:

```bash
node tests/testPercentageSpike.js
```

## Error Budget Burn Rule

The `api-latency-monitor/src/rules/errorBudgetBurn.js` module exports `checkErrorBudgetBurn(records, rule)`. It evaluates rolling windows of `window_days` records, including the current record. A window is considered only when all its dates are consecutive. The rule averages the window's `error_rate` values and emits an alert for the window's last date when the average is strictly greater than `max_avg_error_rate`. It can alert on each qualifying window; it has no cooldown. The records should be in chronological order and correspond to the rule's endpoint.

In `api-latency-monitor/rules.json`, rule `3` applies this check to `/v1/payments` with `window_days: 7` and `max_avg_error_rate: 0.015` (1.5%). It triggers only when the seven-day average is greater than 1.5%. The current `telemetry.csv` has only six consecutive payment records, so it does not yet provide a complete window for this configured rule.

`tests/testErrorBudgetBurn.js` demonstrates a triggering case using seven consecutive dates: its error rates average `0.016` (1.6%), so it produces an alert for September 7. Run the standalone example from the `api-latency-monitor/` directory:

```bash
node tests/testErrorBudgetBurn.js
```

This script logs the result for manual inspection; it is not an automated Jest test.

## P95 Volatility Rule

The `api-latency-monitor/src/rules/p95Volatility.js` module exports `checkP95Volatility(records, rule)`. It evaluates rolling windows of `window_days` records, including the current record, and skips a window if its dates are not consecutive. For each valid window, it subtracts the lowest `p95_ms` value from the highest. If this range is strictly greater than `max_range_ms`, it emits an alert for the window's last date. It can emit an alert for every qualifying window and does not apply a cooldown. The records should be chronologically ordered and correspond to the rule's endpoint.

Rule `4` in `api-latency-monitor/rules.json` checks `/v1/orders` over four consecutive days and alerts when the p95 range exceeds 120 ms. The current telemetry contains only one `/v1/orders` record, so there is not enough data for a complete window.

`tests/testP95Volatility.js` demonstrates a triggering case with four consecutive dates. Its p95 values range from 240 ms to 370 ms, a 130 ms range that exceeds the 120 ms limit, so it prints an alert for September 4. Run this standalone example from the `api-latency-monitor/` directory:

```bash
node tests/testP95Volatility.js
```

This script logs the result for manual inspection; it is not an automated Jest test.

## Telemetry Processing

The `api-latency-monitor/src/processor.js` module exports `processTelemetry(records)`. It creates a sorted copy of the input records (ascending by date), groups the records by endpoint, and returns an object whose endpoint keys map to arrays of records. The original input array is not reordered. This prepares the data for endpoint-by-endpoint SLA analysis; it does not evaluate rules or create alerts.

### How It Works

1. Copies the input array and sorts the copy by its `date` string. The `YYYY-MM-DD` format sorts chronologically.
2. Walks through the sorted records and adds each one to the array for its `endpoint`.
3. Returns the grouped records, keeping each endpoint's records in date order.

For example, the result has this shape:

```js
{
  "/v1/payments": [
    { date: "2026-09-01", endpoint: "/v1/payments", p95_ms: 180, error_rate: 0.004 },
    { date: "2026-09-02", endpoint: "/v1/payments", p95_ms: 310, error_rate: 0.006 }
  ],
  "/v1/orders": [
    { date: "2026-09-01", endpoint: "/v1/orders", p95_ms: 240, error_rate: 0.012 }
  ]
}
```

## Date Utilities

The `api-latency-monitor/src/dateUtils.js` module exports `isConsecutiveDay(previousDate, currentDate)`. It parses both dates at midnight UTC and returns `true` when `currentDate` is exactly one day after `previousDate`; otherwise it returns `false`. This helper can support SLA rules that require consecutive days of latency or error-rate breaches.

The `tests/testDateUtils.js` script demonstrates one consecutive date pair and one pair with a gap. Run it from the `api-latency-monitor/` directory:

```bash
node tests/testDateUtils.js
```

This script logs the results for manual inspection; it does not contain automated assertions or validate date inputs.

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

## Running the Processor Smoke Check

From the `api-latency-monitor/` directory, run:

```bash
node tests/testProcessor.js
```

The script loads and validates the sample telemetry, passes it to `processTelemetry()`, and prints the resulting endpoint-grouped data as formatted JSON. This is a manual smoke check, separate from the Jest test suite.
