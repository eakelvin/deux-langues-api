import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { nextDueDate } from "./schedule.js";

describe("nextDueDate", () => {
  const today = "2026-11-28";

  it("schedules the first correct answer for tomorrow", () => {
    assert.equal(nextDueDate(today, "correct", 1), "2026-11-29");
  });

  it("schedules the second correct answer three days out", () => {
    assert.equal(nextDueDate(today, "correct", 2), "2026-12-01");
  });

  it("schedules the third correct answer seven days out", () => {
    assert.equal(nextDueDate(today, "correct", 3), "2026-12-05");
  });

  it("schedules a wrong answer for tomorrow", () => {
    assert.equal(nextDueDate(today, "incorrect", 0), "2026-11-29");
  });
});
