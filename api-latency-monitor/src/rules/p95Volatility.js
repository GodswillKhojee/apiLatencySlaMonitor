function checkP95Volatility(records, rule) {
    const alerts = [];
    const windowDays = rule.window_days;

    let wasAboveThreshold = false;

    for (let i = 0; i < records.length; i++) {

        // We need a complete window including today
        if (i < windowDays - 1) {
            continue;
        }

        const windowRecords = records.slice(
            i - windowDays + 1,
            i + 1
        );

        // Check whether all dates are consecutive
        let validWindow = true;

        for (let j = 1; j < windowRecords.length; j++) {
            const previous = new Date(
                `${windowRecords[j - 1].date}T00:00:00Z`
            );

            const current = new Date(
                `${windowRecords[j].date}T00:00:00Z`
            );

            const difference =
                (current - previous) / (1000 * 60 * 60 * 24);

            if (difference !== 1) {
                validWindow = false;
                break;
            }
        }

        if (!validWindow) {
            wasAboveThreshold = false;
            continue;
        }

        // Find maximum and minimum P95
        const values = windowRecords.map(
            record => record.p95_ms
        );

        const maximum = Math.max(...values);
        const minimum = Math.min(...values);

        const volatility = maximum - minimum;

        // Check threshold
        const isAboveThreshold = volatility > rule.max_range_ms;

        if (isAboveThreshold && !wasAboveThreshold) {
            alerts.push({
                date: records[i].date,
                ruleId: rule.id,
                endpoint: rule.endpoint,
                type: rule.type
            });
        }

        wasAboveThreshold = isAboveThreshold;
    }

    return alerts;
}

module.exports = { checkP95Volatility };