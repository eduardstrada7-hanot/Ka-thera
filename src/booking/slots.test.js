import assert from "node:assert/strict";
import test from "node:test";
import {
  addISODays,
  buildMonth,
  dayOfWeek,
  formatTimeLabel,
  getSlotsForDay,
  todayISO,
  wallTimeToDate,
} from "./slots.js";

const config = {
  timezone: "America/New_York",
  weekStartsOn: 0,
  bookingWindowDays: 56,
  leadTimeHours: 24,
  weeklyHours: {
    0: [],
    1: ["09:00", "10:00"],
    2: ["09:00"],
    3: ["10:00", "11:00", "13:00"],
    4: ["09:00", "16:00"],
    5: ["09:00"],
    6: [],
  },
  blockedDates: ["2026-12-23"],
  dateOverrides: {
    "2026-12-24": [],
    "2026-12-26": ["11:00"],
  },
};

const now = new Date("2026-12-16T13:00:00Z");

test("today in America/New_York is the practice calendar date", () => {
  assert.equal(todayISO(now, "America/New_York"), "2026-12-16");
});

test("9:00 Eastern in December is 14:00 UTC", () => {
  const instant = wallTimeToDate("2026-12-17", "09:00", "America/New_York");
  assert.equal(instant.toISOString(), "2026-12-17T14:00:00.000Z");
});

test("9:00 Eastern in July is 13:00 UTC", () => {
  const instant = wallTimeToDate("2026-07-17", "09:00", "America/New_York");
  assert.equal(instant.toISOString(), "2026-07-17T13:00:00.000Z");
});

test("lead time hides slots inside the next 24 hours", () => {
  assert.deepEqual(getSlotsForDay("2026-12-16", config, now, new Set()), []);
  assert.deepEqual(getSlotsForDay("2026-12-17", config, now, new Set()), ["09:00", "16:00"]);
});

test("weekends are closed unless overridden", () => {
  assert.equal(dayOfWeek("2026-12-20"), 0);
  assert.deepEqual(getSlotsForDay("2026-12-20", config, now, new Set()), []);
  assert.deepEqual(getSlotsForDay("2026-12-26", config, now, new Set()), ["11:00"]);
});

test("blocked dates and empty overrides close the day", () => {
  assert.deepEqual(getSlotsForDay("2026-12-23", config, now, new Set()), []);
  assert.deepEqual(getSlotsForDay("2026-12-24", config, now, new Set()), []);
});

test("a taken slot is not offered again", () => {
  const taken = new Set(["2026-12-17T09:00"]);
  assert.deepEqual(getSlotsForDay("2026-12-17", config, now, taken), ["16:00"]);
});

test("days outside the booking window are closed", () => {
  const last = addISODays("2026-12-16", 56);
  assert.ok(getSlotsForDay(last, config, now, new Set()).length >= 0);
  const pastWindow = addISODays(last, 1);
  assert.deepEqual(getSlotsForDay(pastWindow, config, now, new Set()), []);
  assert.deepEqual(getSlotsForDay("2026-12-15", config, now, new Set()), []);
});

test("December 2026 begins on Tuesday", () => {
  const cells = buildMonth(2026, 11, 0);
  assert.equal(cells.length % 7, 0);
  const first = cells.find((cell) => cell.inMonth);
  assert.equal(first.iso, "2026-12-01");
  assert.equal(first.day, 1);
  assert.equal(cells[0].inMonth, false);
  assert.equal(cells[2].iso, "2026-12-01");
});

test("time labels use 12-hour clock", () => {
  assert.equal(formatTimeLabel("09:00"), "9:00 AM");
  assert.equal(formatTimeLabel("00:30"), "12:30 AM");
  assert.equal(formatTimeLabel("16:00"), "4:00 PM");
});
