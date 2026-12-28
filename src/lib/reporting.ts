import {
  differenceInCalendarDays,
  differenceInCalendarMonths,
  eachDayOfInterval,
  eachMonthOfInterval,
  endOfDay,
  format,
  parseISO,
  subDays,
  subMonths,
  subYears,
} from "date-fns";
import type { Period, PeriodRange } from "./periods";

export function previousRange(period: Period, { from, to }: PeriodRange) {
  if (!from || !to || period === "all" || from > to) return null;
  const start =
    period === "month" || period === "prev_month"
      ? subMonths(from, 1)
      : period === "year" || period === "prev_year"
        ? subYears(from, 1)
        : subDays(from, differenceInCalendarDays(to, from) + 1);
  return { from: start, to: endOfDay(subDays(from, 1)) };
}

type Entry = {
  type: string;
  isReconciliation: boolean;
  amountInBaseCurrency: number;
  categoryId: string | null;
  date: string;
};

export function reportTotals(entries: Entry[]) {
  const byCategory = new Map<string | null, number>();
  let income = 0;
  let expenses = 0;
  for (const tx of entries) {
    if (tx.isReconciliation) continue;
    const amount = tx.amountInBaseCurrency;
    if (tx.type === "INCOME") income += amount;
    if (tx.type === "EXPENSE") {
      expenses += amount;
      byCategory.set(tx.categoryId, (byCategory.get(tx.categoryId) ?? 0) + amount);
    }
  }
  const net = income - expenses;
  const savingsRate = income > 0 ? (net / income) * 100 : null;
  return { byCategory, summary: { income, expenses, net, savingsRate } };
}

export function percentChange(value: number, previous: number) {
  if (previous === 0) return value === 0 ? 0 : null;
  return ((value - previous) / Math.abs(previous)) * 100;
}

export function cashFlow(entries: Entry[], { from, to }: PeriodRange) {
  const daily = !!from && !!to && differenceInCalendarDays(to, from) < 62;
  const keyFormat = daily ? "yyyy-MM-dd" : "yyyy-MM";
  const buckets = new Map<string, { income: number; expense: number }>();
  for (const tx of entries) {
    if (tx.isReconciliation || (tx.type !== "INCOME" && tx.type !== "EXPENSE")) continue;
    const key = format(parseISO(tx.date), keyFormat);
    const values = buckets.get(key) ?? { income: 0, expense: 0 };
    values[tx.type === "INCOME" ? "income" : "expense"] += tx.amountInBaseCurrency;
    buckets.set(key, values);
  }
  const keys = [...buckets.keys()].sort();
  // Fill quiet days/months without expanding unbounded custom date ranges.
  if (keys.length) {
    const start = from ?? parseISO(keys[0]);
    const end = to ?? parseISO(keys[keys.length - 1]);
    if (differenceInCalendarMonths(end, start) <= 600) {
      const dates = daily ? eachDayOfInterval({ start, end }) : eachMonthOfInterval({ start, end });
      for (const date of dates) {
        const key = format(date, keyFormat);
        if (!buckets.has(key)) buckets.set(key, { income: 0, expense: 0 });
      }
    }
  }
  const trendData = [...buckets.keys()].sort().map((date) => {
    const { income, expense } = buckets.get(date)!;
    return { date, income, expense, net: income - expense };
  });
  return { daily, trendData };
}
