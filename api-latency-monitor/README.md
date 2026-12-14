# API Latency SLA Monitor

A Node.js project for monitoring API latency against service-level objectives (SLOs) and reporting SLA compliance.

## Current Setup

The project was initialized with npm and currently contains:

- Node.js project metadata in `package.json`
- A dependency lockfile in `package-lock.json`
- `csv-parse` for parsing CSV-based API test or latency data
- `jest` for automated testing
- `telemetry.csv` containing seven days of endpoint telemetry across `/v1/payments` and `/v1/orders`

No monitoring implementation or source files have been added yet.

## Telemetry Data

The `telemetry.csv` file provides sample daily API metrics with the following columns:

| Column | Description |
| --- | --- |
| `date` | Date of the telemetry measurement |
| `endpoint` | API endpoint measured |
| `p95_ms` | 95th percentile response latency in milliseconds |
| `error_rate` | Fraction of requests that resulted in errors |

Example records include `/v1/payments` latency data from September 1 through September 6, 2026 and one `/v1/orders` record from September 1, 2026.

## Requirements

- Node.js 22 or newer
- npm 10 or newer

## Installation

From the project directory:

```bash
npm install
```

## Planned Usage

The monitor will be developed to:

- Read API endpoint response timings
- Calculate latency statistics and percentiles
- Compare observed latency with configured SLA thresholds
- Report endpoint availability and SLA compliance
- Support CSV input data
- Include automated Jest tests

## Running Tests

Jest is installed, but test scripts and tests have not been configured yet.
