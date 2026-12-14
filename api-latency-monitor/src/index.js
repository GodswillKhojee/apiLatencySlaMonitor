const { readTelemetry, readRules } = require("./parser");

const { validateTelemetry, validateRules } = require("./validator");

const { processTelemetry } = require("./processor");

const { generateAlerts } = require("./alertGenerator");

const telemetryFile = process.argv[2];
const rulesFile = process.argv[3];

if (!telemetryFile || !rulesFile) {
    console.error("Usage: node src/index.js <telemetry.csv> <rules.json>");
    process.exit(1);
}

// console.log("Telemetry file:", telemetryFile);
// console.log("Rules file:", rulesFile);

function formatAlert(alert) {
    const rule = alert.rule;

    let description = "";

    switch (rule.type) {
        case "sla_breach":
            description = `sla_breach > ${rule.max_ms}ms (${rule.consecutive_days}d)`;
            break;

        case "pct_spike":
            description = `pct_spike >= ${rule.increase_pct}% (${rule.window_days}d)`;
            break;

        case "error_budget_burn":
            description = `error_budget_burn > ${rule.max_avg_error_rate} (${rule.window_days}d)`;
            break;

        case "p95_volatility":
            description = `p95_volatility > ${rule.max_range_ms}ms (${rule.window_days}d)`;
            break;
    }

    return (
        `${alert.date.padEnd(12)}` +
        `${String(alert.ruleId).padEnd(4)}` +
        `${alert.endpoint.padEnd(18)}` +
        description
    );
}

try {
    const telemetryRecords = readTelemetry(telemetryFile);
    const rules = readRules(rulesFile);

    // console.log("Telemetry records:", telemetryRecords.length);
    // console.log("Rules:", rules.length);

    const validTelemetry = validateTelemetry(telemetryRecords);
    const validRules = validateRules(rules);

    const groupedData = processTelemetry(validTelemetry);

    // console.log("Telemetry processing completed.");
    // console.log("Endpoints:", Object.keys(groupedData));

    const alerts = generateAlerts(groupedData, validRules);

    if (alerts.length > 0) {
        for (const alert of alerts) {
            console.log(formatAlert(alert));
        }
    }
} catch (error) {
    console.error("Error:", error.message);
    process.exitCode = 1;
}