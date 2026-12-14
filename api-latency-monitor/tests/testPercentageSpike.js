const { checkPercentageSpike } = require("../src/rules/percentageSpike");

const records = [
    { date: "2026-09-01", p95_ms: 100 },
    { date: "2026-09-02", p95_ms: 200 },
    { date: "2026-09-03", p95_ms: 150 },
    { date: "2026-09-04", p95_ms: 250 },
    { date: "2026-09-05", p95_ms: 300 },
    { date: "2026-09-06", p95_ms: 260 }
];

const rule = {
    id: 2,
    endpoint: "/v1/orders",
    type: "pct_spike",
    window_days: 5,
    increase_pct: 25,
    min_baseline_ms: 200
};

console.log(checkPercentageSpike(records, rule));