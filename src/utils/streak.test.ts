import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { currentStreak, localDate } from "./streak.js";

describe("currentStreak", () => {
  it("is 0 when no day is complete", () => {
    assert.equal(currentStreak([], "2026-11-29"), 0);
  });

  it("is 1 when today alone is complete", () => {
    assert.equal(currentStreak(["2026-11-29"], "2026-11-29"), 1);
  });

  it("stays 1 when today is listed twice", () => {
    assert.equal(currentStreak(["2026-11-29", "2026-11-29"], "2026-11-29"), 1);
  });

  it("keeps yesterday's run when today is incomplete", () => {
    assert.equal(currentStreak(["2026-11-27", "2026-11-28"], "2026-11-29"), 2);
  });

  it("resets after a gap", () => {
    assert.equal(currentStreak(["2026-11-25", "2026-11-28"], "2026-11-29"), 1);
  });

  it("does not reset a finished run when the calendar day changes", () => {
    assert.equal(currentStreak(["2026-11-28"], "2026-11-29"), 1);
  });
});

describe("localDate", () => {
  it("keeps a finished Paris day after UTC midnight", () => {
    const justAfterUtcMidnight = new Date("2026-11-29T00:30:00.000Z");
    assert.equal(localDate("Europe/Paris", justAfterUtcMidnight), "2026-11-29");
  });

  it("still shows the Paris day before Paris midnight", () => {
    const beforeParisMidnight = new Date("2026-11-28T22:30:00.000Z");
    assert.equal(localDate("Europe/Paris", beforeParisMidnight), "2026-11-28");
  });
});
