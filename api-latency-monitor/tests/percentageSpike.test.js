const {checkPercentageSpike} = require("../src/rules/percentageSpike");

describe("checkPercentageSpike", () => {
    test("returns an alert with the current record date when a spike is detected", () => {
        const records = [
            {date: "2026-09-01", p95_ms: 100},
            {date: "2026-09-02", p95_ms: 200},
            {date: "2026-09-03", p95_ms: 150},
            {date: "2026-09-04", p95_ms: 250},
            {date: "2026-09-05", p95_ms: 300},
            {date: "2026-09-06", p95_ms: 260},
        ];
        const rule = {
            id: "2",
            endpoint: "/v1/orders",
            type: "pct_spike",
            window_days: 5,
            increase_pct: 25,
            min_baseline_ms: 200,
        };

        expect(checkPercentageSpike(records, rule)).toEqual([
            {
                date: "2026-09-06",
                ruleId: "2",
                endpoint: "/v1/orders",
                type: "pct_spike",
            },
        ]);
    });

    test("allows a new alert after a baseline below the minimum", () => {
        const records = [
            {date: "2026-09-01", p95_ms: 20},
            {date: "2026-09-02", p95_ms: 0},
            {date: "2026-09-03", p95_ms: 11},
            {date: "2026-09-04", p95_ms: 0},
            {date: "2026-09-05", p95_ms: 20},
            {date: "2026-09-06", p95_ms: 11},
        ];
        const rule = {
            id: "2",
            endpoint: "/v1/orders",
            type: "pct_spike",
            window_days: 2,
            increase_pct: 10,
            min_baseline_ms: 10,
        };

        expect(checkPercentageSpike(records, rule)).toEqual([
            {
                date: "2026-09-03",
                ruleId: "2",
                endpoint: "/v1/orders",
                type: "pct_spike",
            },
            {
                date: "2026-09-06",
                ruleId: "2",
                endpoint: "/v1/orders",
                type: "pct_spike",
            },
        ]);
    });

    test("skips percentage calculation when the baseline is zero", () => {
        const records = [
            {date: "2026-09-01", p95_ms: 0},
            {date: "2026-09-02", p95_ms: 0},
            {date: "2026-09-03", p95_ms: 100},
        ];
        const rule = {
            id: "2",
            endpoint: "/v1/orders",
            type: "pct_spike",
            window_days: 2,
            increase_pct: 25,
            min_baseline_ms: 0,
        };

        expect(checkPercentageSpike(records, rule)).toEqual([]);
    });
});
