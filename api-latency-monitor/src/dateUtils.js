function isConsecutiveDay(previousDate, currentDate) {
    const previous = new Date(`${previousDate}T00:00:00Z`);
    const current = new Date(`${currentDate}T00:00:00Z`);

    const difference = (current - previous) / (1000 * 60 * 60 * 24);

    return difference === 1;
}

module.exports = { isConsecutiveDay };