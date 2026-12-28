import assert from "node:assert/strict";
import test from "node:test";
import { format, parseISO } from "date-fns";
import { cashFlow, percentChange, previousRange, reportTotals } from "../src/lib/reporting";

const range = (start: string, end: string) => ({ from: parseISO(start), to: parseISO(end) });
const entry = (type: string, amount: number, day = "2024-03-01") => ({
  type,
  amountInBaseCurrency: amount,
  date: day,
  categoryId: "food",
  isReconciliation: false,
});

test("comparisons respect calendar boundaries, leap years and custom lengths", () => {
  const month = previousRange("month", range("2024-03-01", "2024-03-31"))!;
  assert.equal(format(month.from, "yyyy-MM-dd"), "2024-02-01");
  assert.equal(format(month.to, "yyyy-MM-dd HH:mm:ss"), "2024-02-29 23:59:59");
  const custom = previousRange("custom", range("2024-03-01", "2024-03-03"))!;
  assert.equal(format(custom.from, "yyyy-MM-dd"), "2024-02-27");
  assert.equal(previousRange("all", {}), null);
});

test("savings excludes transfers and adjustments and includes uncategorized expenses", () => {
  const { summary, byCategory } = reportTotals([
    entry("INCOME", 100),
    entry("EXPENSE", 40),
    entry("TRANSFER", 80),
    { ...entry("EXPENSE", 12), categoryId: null },
    { ...entry("INCOME", 1000), isReconciliation: true },
  ]);
  assert.deepEqual(summary, { income: 100, expenses: 52, net: 48, savingsRate: 48 });
  assert.equal(byCategory.get("food"), 40);
  assert.equal(byCategory.get(null), 12);
  assert.equal(reportTotals([entry("EXPENSE", 50)]).summary.savingsRate, null);
  assert.equal(
    reportTotals([entry("INCOME", 100), entry("EXPENSE", 120)]).summary.savingsRate,
    -20,
  );
  assert.equal(percentChange(1, 0), null);
  assert.equal(percentChange(0, 0), 0);
  assert.equal(percentChange(-50, -100), 50);
});

test("cash flow fills gaps and changes from days to months", () => {
  const rows = [entry("INCOME", 100), entry("EXPENSE", 25, "2024-03-03")];
  const month = cashFlow(rows, range("2024-03-01", "2024-03-31"));
  assert.equal(month.trendData.length, 31);
  assert.equal(month.trendData[1].net, 0);
  assert.equal(month.trendData[2].expense, 25);
  const year = cashFlow(rows, range("2024-01-01", "2024-12-31"));
  assert.equal(year.trendData.length, 12);
  assert.equal(year.trendData[2].net, 75);
  assert.deepEqual(cashFlow([], {}).trendData, []);
});
