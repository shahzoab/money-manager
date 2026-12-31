import { test } from "node:test";
import assert from "node:assert/strict";
import {
  dateKey,
  encodePeriod,
  getPeriodRange,
  parsePeriodParams,
  resolvePeriod,
  selectionLabel,
  shiftPeriod,
  type Period,
  type WeekStart,
} from "../src/lib/periods";
import {
  getReportCategoryHref,
  getSummaryLinks,
} from "../src/lib/transaction-navigation";

test("rolling periods include today and previous week respects the user's first day", () => {
  function dates(period: Period, start: WeekStart = 1) {
    const { from, to } = getPeriodRange(
      period,
      undefined,
      undefined,
      start,
      new Date(2027, 0, 1, 12),
    );
    return [dateKey(from!), dateKey(to!)];
  }
  assert.deepEqual(dates("yesterday"), ["2026-12-31", "2026-12-31"]);
  assert.deepEqual(dates("last_7"), ["2026-12-26", "2027-01-01"]);
  assert.deepEqual(dates("last_30"), ["2026-12-03", "2027-01-01"]);
  assert.deepEqual(dates("prev_week"), ["2026-12-21", "2026-12-27"]);
  assert.deepEqual(dates("prev_week", 0), ["2026-12-20", "2026-12-26"]);
});

test("selected presets remain dynamic and URL filters take precedence", () => {
  const { picker } = parsePeriodParams({}, { homePeriod: "last_7" });
  assert.equal(encodePeriod(picker), "last_7");
  assert.equal(
    parsePeriodParams({ period: "day" }, { homePeriod: "last_7" }).period,
    "day",
  );
  assert.deepEqual(shiftPeriod({ period: "all" }, 1), { period: "all" });
});

test("month and year navigation retain calendar boundaries through persistence and report links", () => {
  const feb = shiftPeriod(
    { period: "month", from: "2024-01-01", to: "2024-01-31" },
    1,
  );
  assert.equal(feb.to, "2024-02-29");
  const { picker, selection } = parsePeriodParams(
    {},
    { homePeriod: encodePeriod(feb) },
  );
  assert.equal(selectionLabel(picker), "February 2024");
  assert.equal(shiftPeriod(picker, 1).to, "2024-03-31");
  for (const link of [
    getSummaryLinks(selection).net,
    getReportCategoryHref("test", selection),
  ]) {
    assert.deepEqual(
      resolvePeriod(
        Object.fromEntries(new URL(link, "http://localhost").searchParams),
      ),
      feb,
    );
  }
  const next = shiftPeriod(
    { period: "year", from: "2024-01-01", to: "2024-12-31" },
    1,
  );
  assert.equal(next.to, "2025-12-31");
  assert.equal(shiftPeriod(next, -1).from, "2024-01-01");
});

test("fixed ranges move by inclusive calendar days, including single-day ranges", () => {
  const range = resolvePeriod({}, "custom:2026-03-05:2026-03-11");
  assert.equal(shiftPeriod(range, 1).from, "2026-03-12");
  assert.deepEqual(shiftPeriod(shiftPeriod(range, 1), -1), range);
  assert.equal(
    shiftPeriod(resolvePeriod({}, "custom:2024-03-01:2024-03-01"), -1).to,
    "2024-02-29",
  );
  assert.equal(
    shiftPeriod({ period: "last_7", from: "2026-03-05", to: "2026-03-11" }, -1)
      .from,
    "2026-02-26",
  );
});

test("incomplete, invalid or reversed saved dates fall back to This Month", () => {
  for (const key of [
    "custom",
    "custom:2026-02-30:2026-03-01",
    "custom:2026-01-02:2026-01-01",
    "unknown",
  ]) {
    assert.deepEqual(resolvePeriod({}, key), { period: "month" });
  }
});
