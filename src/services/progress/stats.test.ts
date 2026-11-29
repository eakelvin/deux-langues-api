import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { progressReport } from "./stats.js";

describe("progressReport", () => {
  it("returns zeros, null rates, and seven days with no data", () => {
    const report = progressReport({
      today: "2026-11-28",
      practicedDates: [],
      mistakes: [],
      attempts: [],
      responses: [],
    });

    assert.equal(report.from, "2026-11-22");
    assert.equal(report.to, "2026-11-28");
    assert.equal(report.daysPracticed, 0);
    assert.equal(report.mistakeCount, 0);
    assert.equal(report.wordCount, 0);
    assert.equal(report.mistakesPer100Words, null);
    assert.equal(report.repeatShare, null);
    assert.equal(report.reviewed, 0);
    assert.equal(report.learned, 0);
    assert.equal(report.days.length, 7);
    assert.deepEqual(
      report.days.map((day) => day.date),
      [
        "2026-11-22",
        "2026-11-23",
        "2026-11-24",
        "2026-11-25",
        "2026-11-26",
        "2026-11-27",
        "2026-11-28",
      ],
    );
  });

  it("marks one item learned after three correct answers in a row", () => {
    const report = progressReport({
      today: "2026-11-28",
      practicedDates: ["2026-11-28"],
      mistakes: [
        {
          id: "mistake-1",
          key: "gender\0endroit",
          at: 1,
          date: "2026-11-26",
        },
      ],
      attempts: [
        { mistakeId: "mistake-1", result: "correct", at: 2, date: "2026-11-26" },
        { mistakeId: "mistake-1", result: "correct", at: 3, date: "2026-11-27" },
        { mistakeId: "mistake-1", result: "correct", at: 4, date: "2026-11-28" },
      ],
      responses: [],
    });

    assert.equal(report.learned, 1);
    assert.equal(report.days.find((day) => day.date === "2026-11-28")?.learned, 1);
  });
});
