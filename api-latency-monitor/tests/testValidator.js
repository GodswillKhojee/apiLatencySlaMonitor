
const { readTelemetry, readRules } = require("../src/parser");

const {
    validateTelemetry,
    validateRules
} = require("../src/validator");

try {
    const telemetry = readTelemetry("./telemetry.csv");
    const rules = readRules("./rules.json");

    const cleanTelemetry = validateTelemetry(telemetry);
    const validRules = validateRules(rules);

    console.log("Telemetry validation successful!");
    console.log(cleanTelemetry);

    console.log("Rules validation successful!");
    console.log(validRules);

} catch (error) {
    console.error("Validation failed:", error.message);
}
