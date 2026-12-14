const {checkErrorBudgetBurn} = require("../src/rules/errorBudgetBurn");

describe("checkErrorBudgetBurn", () => {
    test("alerts on the first complete window above the error-rate limit", () => {
        const records = [
            {date: "2026-09-01", error_rate: 0.004},
            {date: "2026-09-02", error_rate: 0.006},
            {date: "2026-09-03", error_rate: 0.008},
            {date: "2026-09-04", error_rate: 0.009},
            {date: "2026-09-05", error_rate: 0.011},
            {date: "2026-09-06", error_rate: 0.014},
            {date: "2026-09-07", error_rate: 0.060},
        ];
        const rule = {
            id: "3",
            endpoint: "/v1/payments",
            type: "error_budget_burn",
            window_days: 7,
            max_avg_error_rate: 0.015,
        };

        expect(checkErrorBudgetBurn(records, rule)).toEqual([
            {
                date: "2026-09-07",
                ruleId: "3",
                endpoint: "/v1/payments",
                type: "error_budget_burn",
            },
        ]);
    });

    test("alerts again only after a sustained burn recovers and crosses the limit again", () => {
        const records = [
            {date: "2026-09-01", error_rate: 0.004},
            {date: "2026-09-02", error_rate: 0.006},
            {date: "2026-09-03", error_rate: 0.008},
            {date: "2026-09-04", error_rate: 0.009},
            {date: "2026-09-05", error_rate: 0.011},
            {date: "2026-09-06", error_rate: 0.014},
            {date: "2026-09-07", error_rate: 0.060},
            {date: "2026-09-08", error_rate: 0.060},
            {date: "2026-09-09", error_rate: 0.060},
            {date: "2026-09-10", error_rate: 0.060},
            {date: "2026-09-11", error_rate: 0.001},
            {date: "2026-09-12", error_rate: 0.001},
            {date: "2026-09-13", error_rate: 0.001},
            {date: "2026-09-14", error_rate: 0.001},
            {date: "2026-09-15", error_rate: 0.060},
            {date: "2026-09-16", error_rate: 0.001},
            {date: "2026-09-17", error_rate: 0.001},
            {date: "2026-09-18", error_rate: 0.060},
        ];
        const rule = {
            id: "3",
            endpoint: "/v1/payments",
            type: "error_budget_burn",
            window_days: 7,
            max_avg_error_rate: 0.015,
        };

        expect(checkErrorBudgetBurn(records, rule).map(alert => alert.date)).toEqual([
            "2026-09-07",
            "2026-09-18",
        ]);
    });
});
