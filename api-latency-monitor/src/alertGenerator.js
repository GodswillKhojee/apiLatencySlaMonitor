const { checkSlaBreach } = require("./rules/slaBreach");
const { checkPercentageSpike } = require("./rules/percentageSpike");
const { checkErrorBudgetBurn } = require("./rules/errorBudgetBurn");
const { checkP95Volatility } = require("./rules/p95Volatility");

const ruleCheckers = {
    sla_breach: checkSlaBreach,
    pct_spike: checkPercentageSpike,
    error_budget_burn: checkErrorBudgetBurn,
    p95_volatility: checkP95Volatility
};

function generateAlerts(groupedData, rules) {
    const alerts = [];

    for (const rule of rules) {

        // Find the records for this rule's endpoint
        const records = groupedData[rule.endpoint] || [];

        // Find the correct function
        const checker = ruleCheckers[rule.type];

        if (!checker) {
            throw new Error(`Unknown rule type: ${rule.type}`);
        }

        // Generate alerts
        const ruleAlerts = checker(records, rule);

        alerts.push(
            ...ruleAlerts.map(alert => ({
                ...alert,
                rule
            }))
        );
    }

    // Sort by date, then rule ID
    alerts.sort((a, b) => {
        const dateComparison = a.date.localeCompare(b.date);

        if (dateComparison !== 0) {
            return dateComparison;
        }

        return String(a.ruleId).localeCompare(
            String(b.ruleId),
            undefined,
            { numeric: true }
        );
    });

    return alerts;
}

module.exports = { generateAlerts };