const { isConsecutiveDay } = require("../dateUtils");

function checkSlaBreach(records, rule) {
    const alerts = [];

    let consecutiveCount = 0;
    let lastDate = null;
    let lastAlertDate = null;

    let breachAlreadyAlerted = false;

    for (const record of records) {

        // Check whether dates are consecutive
        if (
            lastDate !== null &&
            !isConsecutiveDay(lastDate, record.date)
        ) {
            consecutiveCount = 0;
            breachAlreadyAlerted = false;
        }

        // Check SLA threshold
        if (record.p95_ms > rule.max_ms) {
            consecutiveCount++;
        } else {
            consecutiveCount = 0;
            breachAlreadyAlerted = false;
        }

        // Check if required consecutive days are reached
        if (
            consecutiveCount >= rule.consecutive_days &&
            !breachAlreadyAlerted
        ) {

            let cooldownPassed = true;

            if (lastAlertDate !== null) {
                const daysSinceLastAlert =
                    (new Date(`${record.date}T00:00:00Z`) -
                        new Date(`${lastAlertDate}T00:00:00Z`)) /
                    (1000 * 60 * 60 * 24);

                cooldownPassed =
                    daysSinceLastAlert >= rule.cooldown_days;
            }

            if (cooldownPassed) {
                alerts.push({
                    date: record.date,
                    ruleId: rule.id,
                    endpoint: rule.endpoint,
                    type: rule.type
                });

                lastAlertDate = record.date;
                breachAlreadyAlerted = true;
            }
        }

        lastDate = record.date;
    }

    return alerts;
}

module.exports = { checkSlaBreach };