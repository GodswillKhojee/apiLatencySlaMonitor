function checkPercentageSpike(records, rule) {
    const alerts = [];

    const windowDays = rule.window_days;
    let wasAboveThreshold = false;

    for (let i = 0; i < records.length; i++) {

        // We need enough previous records
        if (i < windowDays) {
            continue;
        }

        const previousRecords = records.slice(
            i - windowDays,
            i
        );

        // Check whether all previous dates are consecutive
        let validWindow = true;

        for (let j = 1; j < previousRecords.length; j++) {
            const previous = new Date(
                `${previousRecords[j - 1].date}T00:00:00Z`
            );

            const current = new Date(
                `${previousRecords[j].date}T00:00:00Z`
            );

            const difference =
                (current - previous) / (1000 * 60 * 60 * 24);

            if (difference !== 1) {
                validWindow = false;
                break;
            }
        }

        // Ensure yesterday is immediately before today
        if (validWindow) {
            const lastPreviousDate = new Date(
                `${previousRecords[windowDays - 1].date}T00:00:00Z`
            );

            const today = new Date(`${records[i].date}T00:00:00Z`);

            const difference =
                (today - lastPreviousDate) / (1000 * 60 * 60 * 24);

            if (difference !== 1) {
                validWindow = false;
            }
        }

        if (!validWindow) {
            wasAboveThreshold = false;
            continue;
        }

        // Calculate baseline average
        const total = previousRecords.reduce(
            (sum, record) => sum + record.p95_ms,
            0
        );

        const baseline = total / windowDays;

        // Check minimum baseline
        if (baseline <= 0 || baseline < rule.min_baseline_ms) {
            wasAboveThreshold = false;
            continue;
        }

        // Calculate percentage increase
        const increase =
            ((records[i].p95_ms - baseline) / baseline) * 100;

        // Check percentage threshold
        const isAboveThreshold = increase >= rule.increase_pct;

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

module.exports = { checkPercentageSpike };