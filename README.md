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
- Jest suites in `tests/` cover parsing, validation, processing, date utilities, rule handlers, and end-to-end alert generation.

## Telemetry Data

The `api-latency-monitor/telemetry.csv` file provides sample daily API metrics with the following columns:

| Column | Description |
| --- | --- |
| `date` | Date of the measurement |
| `endpoint` | API endpoint |
| `p95_ms` | 95th percentile latency in milliseconds |
| `error_rate` | Fraction of requests that resulted in errors |

The sample contains 18 records spanning September 1 through September 9, 2026, with daily measurements for both `/v1/payments` and `/v1/orders`.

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

For each record, the rule increments a counter when `p95_ms` is strictly greater than `rule.max_ms`; a value at or below the limit resets the counter and the current breach-alert state. A gap in dates resets the consecutive-day counter. Once the counter reaches `rule.consecutive_days`, the rule checks whether `rule.cooldown_days` have elapsed since the last alert. If the cooldown has not elapsed, it retries on later above-limit records; the breach is marked alerted only when an alert is actually emitted. This avoids marking a cooldown-suppressed alert as fired.

For the configured `/v1/payments` rule, the limit is 300 ms for two consecutive days, with a three-day cooldown. The sample measurements exceed the limit on September 2 and 3, triggering an alert on September 3. September 4 and later measurements are below the limit, so the sample produces no further SLA-breach alert. `tests/slaBreach.test.js` checks consecutive breaches and cooldown behavior.

## Percentage Spike Rule

The `api-latency-monitor/src/rules/percentageSpike.js` module exports `checkPercentageSpike(records, rule)`. For each date with enough history, it checks that the preceding `window_days` records and the current record form consecutive days. It averages the previous records' `p95_ms` values and skips the comparison if the baseline is zero or negative, or below `min_baseline_ms`. Skipping a non-positive baseline avoids division by zero when calculating the percentage increase and resets the prior spike state. Otherwise, if the increase meets or exceeds `increase_pct`, the function adds an alert containing the date, rule ID, endpoint, and rule type. It assumes records are already in date order and does not apply a cooldown.

The configured `/v1/orders` rule uses a five-day window, a minimum baseline of 200 ms, and a 25% increase threshold. `tests/percentageSpike.test.js` checks the spike calculation, recovery behavior, and the zero-baseline edge case.

## Error Budget Burn Rule

The `api-latency-monitor/src/rules/errorBudgetBurn.js` module exports `checkErrorBudgetBurn(records, rule)`. It evaluates rolling windows of `window_days` records, including the current record. A window is considered only when all its dates are consecutive. The rule averages the window's `error_rate` values and emits an alert for the window's last date when the average is strictly greater than `max_avg_error_rate`. It alerts when a window first crosses above the threshold, then waits for a window at or below the threshold before alerting again; it has no cooldown. The records should be in chronological order and correspond to the rule's endpoint.

In `api-latency-monitor/rules.json`, rule `3` applies this check to `/v1/payments` with `window_days: 7` and `max_avg_error_rate: 0.015` (1.5%). It triggers only when the seven-day average is greater than 1.5%. The sample data has nine consecutive payment records; its first complete window averages about `0.0197` (1.97%), crossing the threshold on September 7.

`tests/errorBudgetBurn.test.js` checks threshold detection and alert suppression during a sustained burn, including a new alert after the average recovers and crosses the threshold again.

## P95 Volatility Rule

The `api-latency-monitor/src/rules/p95Volatility.js` module exports `checkP95Volatility(records, rule)`. It evaluates rolling windows of `window_days` records, including the current record, and skips a window if its dates are not consecutive. For each valid window, it subtracts the lowest `p95_ms` value from the highest. If this range is strictly greater than `max_range_ms`, it emits an alert for the window's last date. It can emit an alert for every qualifying window and does not apply a cooldown. The records should be chronologically ordered and correspond to the rule's endpoint.

Rule `4` in `api-latency-monitor/rules.json` checks `/v1/orders` over four consecutive days and alerts when the p95 range exceeds 120 ms. In the sample, September 6 through 9 range from 180 ms to 320 ms, producing an alert on September 9. `tests/p95Volatility.test.js` checks detection and skips windows with date gaps.

## Alert Generation

The `api-latency-monitor/src/alertGenerator.js` module exports `generateAlerts(groupedData, rules)`. For each rule, it selects that endpoint's grouped telemetry, dispatches to the checker for the rule type, and adds the full rule configuration to each generated alert. It then sorts alerts by date and rule ID. Unknown rule types throw an error; if an endpoint has no records, that rule produces no alerts.

`tests/alerts.test.js` verifies the end-to-end sequence: load telemetry and rules, validate them, group telemetry, generate alerts, and confirm the alerts are sorted and include their matching rule configuration.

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

`tests/dateUtils.test.js` checks both consecutive dates and dates with a gap.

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
npm start -- telemetry.csv rules.json
```

You can also run the entry point directly:

```bash
node src/index.js telemetry.csv rules.json
```

The CLI requires paths to both the telemetry CSV and rules JSON. It loads and validates the files, sorts and groups telemetry by endpoint, evaluates each endpoint's configured rules, and prints any alerts. File-reading or validation errors are printed to stderr and set a failing process exit code. If there are no alerts, it prints nothing.

Alerts are formatted as aligned lines containing the date, rule ID, endpoint, and a short description of the rule threshold. For the current sample files, output looks like:

```text
2026-09-03  1   /v1/payments      sla_breach > 300ms (2d)
2026-09-06  2   /v1/orders        pct_spike >= 25% (5d)
2026-09-07  3   /v1/payments      error_budget_burn > 0.015 (7d)
2026-09-09  4   /v1/orders        p95_volatility > 120ms (4d)
```

## Running Tests

```bash
npm test
```

The Jest suites in `tests/` cover parsing, validation, processing, date utilities, all four rule handlers, and end-to-end alert generation.
