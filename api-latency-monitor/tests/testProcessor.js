const { readTelemetry } = require("../src/parser");
const { validateTelemetry } = require("../src/validator");
const { processTelemetry } = require("../src/processor");

try {
    const rawData = readTelemetry("./telemetry.csv");

    const cleanData = validateTelemetry(rawData);

    const processedData = processTelemetry(cleanData);

    console.log(JSON.stringify(processedData, null, 2));

} catch (error) {
    console.error(error.message);
}