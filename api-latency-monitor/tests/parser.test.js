const path = require("path");
const {readTelemetry, readRules} = require("../src/parser");

const projectPath = (...parts) => path.join(__dirname, "..", ...parts);

describe("input parsers", () => {
    test("reads telemetry CSV rows as objects", () => {
        const records = readTelemetry(projectPath("telemetry.csv"));

        expect(records).toHaveLength(18);
        expect(records[0]).toEqual({
            date: "2026-09-01",
            endpoint: "/v1/payments",
            p95_ms: "180",
            error_rate: "0.004",
        });
    });

    test("reads the rule configuration from JSON", () => {
        const rules = readRules(projectPath("rules.json"));

        expect(rules).toHaveLength(4);
        expect(rules.map(rule => rule.type)).toEqual([
            "sla_breach",
            "pct_spike",
            "error_budget_burn",
            "p95_volatility",
        ]);
    });
});
