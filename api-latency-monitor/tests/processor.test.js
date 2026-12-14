const {processTelemetry} = require("../src/processor");

describe("processTelemetry", () => {
    test("sorts records by date and groups them by endpoint without reordering input", () => {
        const records = [
            {date: "2026-09-03", endpoint: "/v1/payments", p95_ms: 300},
            {date: "2026-09-02", endpoint: "/v1/orders", p95_ms: 240},
            {date: "2026-09-01", endpoint: "/v1/payments", p95_ms: 180},
        ];
        const originalRecords = [...records];

        expect(processTelemetry(records)).toEqual({
            "/v1/payments": [
                {date: "2026-09-01", endpoint: "/v1/payments", p95_ms: 180},
                {date: "2026-09-03", endpoint: "/v1/payments", p95_ms: 300},
            ],
            "/v1/orders": [
                {date: "2026-09-02", endpoint: "/v1/orders", p95_ms: 240},
            ],
        });
        expect(records).toEqual(originalRecords);
    });
});
