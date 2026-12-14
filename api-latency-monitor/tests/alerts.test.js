const path = require("path");
const {readTelemetry, readRules} = require("../src/parser");
const {validateTelemetry, validateRules} = require("../src/validator");
const {processTelemetry} = require("../src/processor");
const {generateAlerts} = require("../src/alertGenerator");

describe("alert generation pipeline", () => {
    test("loads, validates, groups, and evaluates the sample inputs", () => {
        const telemetryPath = path.join(__dirname, "..", "telemetry.csv");
        const rulesPath = path.join(__dirname, "..", "rules.json");
        const telemetry = validateTelemetry(readTelemetry(telemetryPath));
        const rules = validateRules(readRules(rulesPath));
        const groupedData = processTelemetry(telemetry);
        const alerts = generateAlerts(groupedData, rules);

        expect(alerts.map(({date, ruleId, endpoint, type}) => ({
            date,
            ruleId,
            endpoint,
            type,
        }))).toEqual([
            {
                date: "2026-09-03",
                ruleId: "1",
                endpoint: "/v1/payments",
                type: "sla_breach",
            },
            {
                date: "2026-09-06",
                ruleId: "2",
                endpoint: "/v1/orders",
                type: "pct_spike",
            },
            {
                date: "2026-09-07",
                ruleId: "3",
                endpoint: "/v1/payments",
                type: "error_budget_burn",
            },
            {
                date: "2026-09-09",
                ruleId: "4",
                endpoint: "/v1/orders",
                type: "p95_volatility",
            },
        ]);
        expect(alerts[0].rule).toEqual(rules[0]);
    });

    test("rejects a rule with an unsupported type", () => {
        expect(() => generateAlerts({}, [{
            id: "unknown",
            endpoint: "/v1/missing",
            type: "unknown",
        }])).toThrow("Unknown rule type: unknown");
    });
});