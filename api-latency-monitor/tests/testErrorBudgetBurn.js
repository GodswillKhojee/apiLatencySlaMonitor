const { checkErrorBudgetBurn } = require("../src/rules/errorBudgetBurn");

const records = [
    { date: "2026-09-01", error_rate: 0.004 },
    { date: "2026-09-02", error_rate: 0.006 },
    { date: "2026-09-03", error_rate: 0.008 },
    { date: "2026-09-04", error_rate: 0.009 },
    { date: "2026-09-05", error_rate: 0.011 },
    { date: "2026-09-06", error_rate: 0.014 },
    { date: "2026-09-07", error_rate: 0.060 }
];

const rule = {
    id: 3,
    endpoint: "/v1/payments",
    type: "error_budget_burn",
    window_days: 7,
    max_avg_error_rate: 0.015
};

console.log(checkErrorBudgetBurn(records, rule));