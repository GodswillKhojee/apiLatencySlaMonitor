function validateTelemetry(records) {
    if (!Array.isArray(records) || records.length === 0) {
        throw new Error("Telemetry CSV is empty.");
    }

    const requiredFields = [
        "date",
        "endpoint",
        "p95_ms",
        "error_rate"
    ];

    const seenRecords = new Set();

    return records.map((record, index) => {
        const row = index + 1;

        // Check required columns
        for (const field of requiredFields) {
            if (!(field in record) || String(record[field]).trim() === "") {
                throw new Error(`Row ${row}: Missing ${field}`);
            }
        }

        // Validate date format and actual calendar date
        const date = record.date.trim();
        const datePattern = /^\d{4}-\d{2}-\d{2}$/;

        if (!datePattern.test(date)) {
            throw new Error(`Row ${row}: Invalid date format`);
        }

        const parsedDate = new Date(`${date}T00:00:00Z`);

        if (parsedDate.toISOString().slice(0, 10) !== date) {
            throw new Error(`Row ${row}: Invalid calendar date`);
        }

        // Validate endpoint
        const endpoint = record.endpoint.trim();

        if (!endpoint) {
            throw new Error(`Row ${row}: Endpoint cannot be empty`);
        }

        // Convert strings into numbers
        const p95_ms = Number(record.p95_ms);
        const error_rate = Number(record.error_rate);

        if (!Number.isFinite(p95_ms) || p95_ms < 0) {
            throw new Error(`Row ${row}: Invalid p95_ms`);
        }

        if (
            !Number.isFinite(error_rate) ||
            error_rate < 0 ||
            error_rate > 1
        ) {
            throw new Error(`Row ${row}: Invalid error_rate`);
        }

        // Reject duplicate endpoint/date combinations
        const key = `${date}|${endpoint}`;

        if (seenRecords.has(key)) {
            throw new Error(
                `Row ${row}: Duplicate record for ${endpoint} on ${date}`
            );
        }

        seenRecords.add(key);

        // Return cleaned data
        return {
            date,
            endpoint,
            p95_ms,
            error_rate
        };
    });
}

function validateRules(rules) {
    if (!Array.isArray(rules) || rules.length === 0) {
        throw new Error("Rules must be a non-empty array.");
    }

    const seenIds = new Set();

    function requireNumber(value, field, ruleId, min = 0) {
        if (
            value === undefined ||
            value === null ||
            value === "" ||
            !Number.isFinite(Number(value)) ||
            Number(value) < min
        ) {
            throw new Error(`Rule ${ruleId}: Invalid ${field}`);
        }
    }

    function requirePositiveInteger(value, field, ruleId) {
        if (!Number.isInteger(value) || value <= 0) {
            throw new Error(`Rule ${ruleId}: ${field} must be a positive integer`);
        }
    }

    for (const rule of rules) {
        const id = String(rule.id ?? "");

        if (!id.trim()) {
            throw new Error("Every rule must have an ID.");
        }

        if (seenIds.has(id)) {
            throw new Error(`Duplicate rule ID: ${id}`);
        }

        seenIds.add(id);

        if (!rule.endpoint || typeof rule.endpoint !== "string") {
            throw new Error(`Rule ${id}: Invalid endpoint`);
        }

        switch (rule.type) {
            case "sla_breach":
                requireNumber(rule.max_ms, "max_ms", id);
                requirePositiveInteger(
                    rule.consecutive_days,
                    "consecutive_days",
                    id
                );

                if (
                    !Number.isInteger(rule.cooldown_days) ||
                    rule.cooldown_days < 0
                ) {
                    throw new Error(`Rule ${id}: Invalid cooldown_days`);
                }
                break;

            case "pct_spike":
                requirePositiveInteger(rule.window_days, "window_days", id);
                requireNumber(rule.increase_pct, "increase_pct", id);
                requireNumber(rule.min_baseline_ms, "min_baseline_ms", id);
                break;

            case "error_budget_burn":
                requirePositiveInteger(rule.window_days, "window_days", id);
                requireNumber(
                    rule.max_avg_error_rate,
                    "max_avg_error_rate",
                    id
                );

                if (Number(rule.max_avg_error_rate) > 1) {
                    throw new Error(`Rule ${id}: Invalid max_avg_error_rate`);
                }
                break;

            case "p95_volatility":
                requirePositiveInteger(rule.window_days, "window_days", id);
                requireNumber(rule.max_range_ms, "max_range_ms", id);
                break;

            default:
                throw new Error(`Rule ${id}: Unknown rule type ${rule.type}`);
        }
    }

    return rules;
}

module.exports = {
    validateTelemetry,
    validateRules
};
