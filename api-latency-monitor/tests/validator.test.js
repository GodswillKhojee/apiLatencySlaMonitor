const path = require("path");
const {readTelemetry, readRules} = require("../src/parser");
const {validateTelemetry, validateRules} = require("../src/validator");

describe("input validation", () => {
    test("accepts and normalizes the sample telemetry", () => {
        const telemetry = readTelemetry(path.join(__dirname, "..", "telemetry.csv"));
        const validTelemetry = validateTelemetry(telemetry);

        expect(validTelemetry).toHaveLength(18);
        expect(validTelemetry[0]).toEqual({
            date: "2026-09-01",
            endpoint: "/v1/payments",
            p95_ms: 180,
            error_rate: 0.004,
        });
    });

    test("rejects telemetry with an out-of-range error rate", () => {
        expect(() => validateTelemetry([{
            date: "2026-09-01",
            endpoint: "/v1/payments",
            p95_ms: "180",
            error_rate: "1.1",
        }])).toThrow("Invalid error_rate");
    });

    test("accepts the configured supported rules", () => {
        const rules = readRules(path.join(__dirname, "..", "rules.json"));

        expect(validateRules(rules)).toHaveLength(4);
    });

    test("rejects unsupported rule types", () => {
        expect(() => validateRules([{
            id: "x",
            endpoint: "/v1/payments",
            type: "unknown",
        }])).toThrow('Unknown rule type unknown');
    });
});
