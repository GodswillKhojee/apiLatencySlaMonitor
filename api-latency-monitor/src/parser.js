const fs = require("fs");
const {parse} = require("csv-parse/sync");

function readTelemetry(filePath) {
    const fileContent = fs.readFileSync(filePath,"utf-8");

    const records  = parse(fileContent,{
        columns: true,
        skip_empty_lines: true,
        trim: true,
    });
    return records;
}

function readRules(filePath)
{
    const fileContent = fs.readFileSync(filePath,"utf-8");
    return JSON.parse(fileContent);
}

module.exports = {
    readTelemetry,
    readRules,
}