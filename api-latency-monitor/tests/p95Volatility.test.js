const {checkP95Volatility} = require("../src/rules/p95Volatility");

describe("checkP95Volatility", () => {
    test("alerts when a complete consecutive window exceeds the range limit", () => {
        const records = [
            {date: "2026-09-01", p95_ms: 240},
            {date: "2026-09-02", p95_ms: 300},
            {date: "2026-09-03", p95_ms: 330},
            {date: "2026-09-04", p95_ms: 370},
        ];
        const rule = {
            id: "4",
            endpoint: "/v1/orders",
            type: "p95_volatility",
            window_days: 4,
            max_range_ms: 120,
        };

        expect(checkP95Volatility(records, rule)).toEqual([
            {
                date: "2026-09-04",
                ruleId: "4",
                endpoint: "/v1/orders",
                type: "p95_volatility",
            },
        ]);
    });

    test("skips a window when its dates are not consecutive", () => {
        const records = [
            {date: "2026-09-01", p95_ms: 240},
            {date: "2026-09-02", p95_ms: 300},
            {date: "2026-09-04", p95_ms: 330},
            {date: "2026-09-05", p95_ms: 370},
        ];
        const rule = {
            id: "4",
            endpoint: "/v1/orders",
            type: "p95_volatility",
            window_days: 4,
            max_range_ms: 120,
        };

        expect(checkP95Volatility(records, rule)).toEqual([]);
    });
});
