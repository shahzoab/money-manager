import {
  addDays,
  addMonths,
  addYears,
  differenceInCalendarDays,
  format,
  parseISO,
  isValid,
  startOfDay,
  endOfDay,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear,
  subDays,
  subMonths,
  subYears,
} from "date-fns";

export const periodLabels = {
  day: "Today",
  week: "This Week",
  month: "This Month",
  year: "This Year",
  yesterday: "Yesterday",
  prev_week: "Previous Week",
  prev_month: "Previous Month",
  prev_year: "Previous Year",
  last_7: "Last 7 Days",
  last_30: "Last 30 Days",
  all: "All Time",
  custom: "Custom Range",
};

export type Period = keyof typeof periodLabels;
export type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;
type PeriodParams = {
  period?: string;
  from?: string;
  to?: string;
  unit?: string;
};
export type Selection = {
  period: Period;
  from?: string;
  to?: string;
  unit?: "month" | "year";
};
export type PickerValue = Selection & { weekStartsOn: WeekStart };
export type PeriodRange = {
  from?: Date;
  to?: Date;
};

export function getPeriodRange(
  period: Period,
  customFrom?: Date,
  customTo?: Date,
  weekStartsOn: WeekStart = 1,
  now = new Date(),
): PeriodRange {
  switch (period) {
    case "yesterday":
      return {
        from: startOfDay(subDays(now, 1)),
        to: endOfDay(subDays(now, 1)),
      };
    case "prev_week":
      return getPeriodRange(
        "week",
        undefined,
        undefined,
        weekStartsOn,
        subDays(now, 7),
      );
    case "last_7":
    case "last_30":
      return {
        from: startOfDay(subDays(now, period === "last_7" ? 6 : 29)),
        to: endOfDay(now),
      };
    case "day":
      return { from: startOfDay(now), to: endOfDay(now) };
    case "week":
      return {
        from: startOfWeek(now, { weekStartsOn }),
        to: endOfWeek(now, { weekStartsOn }),
      };
    case "month":
      return { from: startOfMonth(now), to: endOfMonth(now) };
    case "year":
      return { from: startOfYear(now), to: endOfYear(now) };
    case "prev_month": {
      const prev = subMonths(now, 1);
      return { from: startOfMonth(prev), to: endOfMonth(prev) };
    }
    case "prev_year": {
      const prev = subYears(now, 1);
      return { from: startOfYear(prev), to: endOfYear(prev) };
    }
    case "all":
      return {};
    case "custom":
      return {
        from: startOfDay(customFrom ?? subDays(now, 30)),
        to: endOfDay(customTo ?? now),
      };
    default:
      return { from: startOfMonth(now), to: endOfMonth(now) };
  }
}

export function dateKey(date: Date) {
  return format(date, "yyyy-MM-dd");
}

export function fixedRange(
  from: Date,
  to: Date,
  unit?: Selection["unit"],
): Selection {
  return {
    period: "custom",
    from: dateKey(from),
    to: dateKey(to),
    ...(unit && { unit }),
  };
}

// Keep existing preset keys. Fixed ranges retain their navigation unit across reloads.
export function encodePeriod({ period, from, to, unit }: Selection) {
  return period === "custom"
    ? [period, from, to, unit].filter(Boolean).join(":")
    : period;
}

function validDay(value?: string) {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    isValid(parseISO(value))
  );
}

export function resolvePeriod(
  params: PeriodParams,
  saved?: string | null,
): Selection {
  const [key, start, end, step] = saved?.split(":") ?? [];
  const { period, from, to, unit } = params.period
    ? params
    : { period: key, from: start, to: end, unit: step };
  if (
    period === "custom" &&
    from &&
    to &&
    validDay(from) &&
    validDay(to) &&
    from <= to
  ) {
    const first = parseISO(from);
    if (
      unit === "month" &&
      from === dateKey(startOfMonth(first)) &&
      to === dateKey(endOfMonth(first))
    )
      return fixedRange(first, parseISO(to), "month");
    if (
      unit === "year" &&
      from === dateKey(startOfYear(first)) &&
      to === dateKey(endOfYear(first))
    )
      return fixedRange(first, parseISO(to), "year");
    return { period, from, to };
  }
  return {
    period:
      typeof period === "string" &&
      period !== "custom" &&
      Object.hasOwn(periodLabels, period)
        ? (period as Period)
        : "month",
  };
}

export function parsePeriodParams(
  params: PeriodParams,
  settings?: {
    homePeriod?: string | null;
    firstDayOfWeek?: number | null;
  } | null,
) {
  const selection = resolvePeriod(params, settings?.homePeriod);
  const weekStartsOn = (settings?.firstDayOfWeek ?? 1) as WeekStart;
  const { period, from, to } = selection;
  const range = getPeriodRange(
    period,
    from ? parseISO(from) : undefined,
    to ? parseISO(to) : undefined,
    weekStartsOn,
  );
  const picker: PickerValue = {
    ...selection,
    weekStartsOn,
    from: range.from && dateKey(range.from),
    to: range.to && dateKey(range.to),
  };
  return { period, ...range, picker, selection };
}

export function selectionLabel({ period, from, to, unit }: Selection) {
  if (period !== "custom" || !from || !to) return periodLabels[period];
  const start = parseISO(from);
  if (unit) return format(start, unit === "month" ? "MMMM yyyy" : "yyyy");
  if (from === to) return format(start, "MMM d, yyyy");
  return (
    format(
      start,
      from.slice(0, 4) === to.slice(0, 4) ? "MMM d" : "MMM d, yyyy",
    ) +
    " – " +
    format(parseISO(to), "MMM d, yyyy")
  );
}

export function shiftPeriod(
  { period, from, to, unit }: Selection,
  direction: -1 | 1,
): Selection {
  if (!from || !to) return { period };
  const start = parseISO(from);
  if (unit === "month" || period === "month" || period === "prev_month") {
    const next = addMonths(start, direction);
    return fixedRange(next, endOfMonth(next), "month");
  }
  if (unit === "year" || period === "year" || period === "prev_year") {
    const next = addYears(start, direction);
    return fixedRange(next, endOfYear(next), "year");
  }
  const end = parseISO(to);
  const days = direction * (differenceInCalendarDays(end, start) + 1);
  return fixedRange(addDays(start, days), addDays(end, days));
}

export function buildDateFilter(from?: Date, to?: Date) {
  if (!from && !to) return {};
  return {
    date: {
      ...(from && { gte: from }),
      ...(to && { lte: to }),
    },
  };
}
