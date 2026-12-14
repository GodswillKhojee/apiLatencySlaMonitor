function processTelemetry(records) {

    const sortedRecords = [...records].sort((a, b) => {
        return a.date.localeCompare(b.date);
    });

    const groupedData = {};

    for (const record of sortedRecords) {

        const endpoint = record.endpoint;

        if (!groupedData[endpoint]) {
            groupedData[endpoint] = [];
        }

        groupedData[endpoint].push(record);
    }

    return groupedData;
}

module.exports = { processTelemetry };