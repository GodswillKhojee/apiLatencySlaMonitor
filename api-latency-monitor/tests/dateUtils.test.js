const {isConsecutiveDay} = require("../src/dateUtils");

describe("isConsecutiveDay", () => {
    test("returns true for consecutive calendar dates", () => {
        expect(isConsecutiveDay("2026-09-02", "2026-09-03")).toBe(true);
    });

    test("returns false when there is a gap or the dates are reversed", () => {
        expect(isConsecutiveDay("2026-09-03", "2026-09-05")).toBe(false);
        expect(isConsecutiveDay("2026-09-03", "2026-09-02")).toBe(false);
    });
});
