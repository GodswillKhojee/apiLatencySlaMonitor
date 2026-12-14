# API Latency SLA Monitor

A command-line tool built with Node.js to analyze API telemetry and detect SLA violations, latency spikes, error-budget burn, and P95 latency volatility.

## Tech Stack

- JavaScript (Node.js)
- csv-parse
- Jest

## Project Setup

```bash
git clone <repository-url>
cd api-latency-monitor
npm install
```

## Run the Project

```bash
node src/index.js telemetry.csv rules.json
```

Or:

```bash
npm start -- telemetry.csv rules.json
```

## Input Files

**Telemetry CSV**

Required columns:

```csv
date,endpoint,p95_ms,error_rate
2026-09-01,/v1/payments,250,0.01
```

- `date`: Date in `YYYY-MM-DD` format.
- `endpoint`: API endpoint.
- `p95_ms`: P95 latency in milliseconds.
- `error_rate`: Error rate as a decimal between 0 and 1.

**Rules JSON**

An array of rules defining the monitoring conditions. Each rule has an ID, endpoint, type, and type-specific configuration.

## Alert Rules

1. **SLA Breach:** Triggers when P95 latency exceeds the configured threshold for the required consecutive days. Supports cooldown.
2. **Percentage Spike:** Detects when today's P95 latency exceeds the previous window's average by the configured percentage.
3. **Error Budget Burn:** Detects when the trailing average error rate exceeds the configured threshold.
4. **P95 Volatility:** Detects when the difference between maximum and minimum P95 latency in the trailing window exceeds the configured range.

Window-based rules require a complete window of consecutive calendar days. Percentage spike uses previous days excluding today; error-budget burn and volatility include today.

## Testing

Run all automated tests:

```bash
npm test
```

The project includes Jest tests for parsing, validation, processing, date handling, all four rules, and alert generation.

## Assumptions and Edge Cases

- Input dates are validated and records are sorted chronologically.
- Duplicate endpoint/date records are rejected.
- Missing calendar days invalidate a consecutive-day streak or rolling window.
- Invalid CSV data and rule configurations produce errors.
- Alerts are sorted by date and then rule ID.
- No output is printed when no alerts are generated.

## AI Assistance

AI was used to help understand the requirements, plan the implementation, debug code, and review edge cases.

A summary of the development prompt: Build a JavaScript CLI application that reads telemetry CSV data and JSON rules, evaluates four API monitoring conditions, and prints alerts in the required format.

One calculation issue identified during development was an incorrect interpretation of a rolling average. For example, the average of `0.01`, `0.01`, and `0.02` is approximately `0.01333`, not `0.015`. The calculation was corrected and tested.

The implementation and test cases were reviewed and refined during development.
