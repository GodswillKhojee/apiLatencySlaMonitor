const { checkSlaBreach } = require("../src/rules/slaBreach");

const records = [
    { date: "2026-09-01", p95_ms: 250 },
    { date: "2026-09-02", p95_ms: 320 },
    { date: "2026-09-03", p95_ms: 350 },
    { date: "2026-09-04", p95_ms: 360 },
    { date: "2026-09-05", p95_ms: 250 },
    { date: "2026-09-06", p95_ms: 330 },
    { date: "2026-09-07", p95_ms: 340 }
];

const rule = {
    id: 1,
    endpoint: "/v1/payments",
    type: "sla_breach",
    max_ms: 300,
    consecutive_days: 2,
    cooldown_days: 3
};

const alerts = checkSlaBreach(records, rule);

console.log(alerts);