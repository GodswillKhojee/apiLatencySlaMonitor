const { readTelemetry, readRules } = require("../src/parser");
const telemetry = readTelemetry("./telemetry.csv");
const rules = readRules("./rules.json");

console.log("Telemetry:");
console.log(telemetry);

console.log("Rules:");
console.log(rules);