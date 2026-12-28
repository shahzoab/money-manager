"use server";

import { requireSession } from "@/lib/auth-server";
import { getPeriodRange, type Period } from "@/lib/periods";
import {
  getTotalBalanceInCurrency,
  getUserAccountBalances,
} from "@/lib/balance";
import {
  loadPeriodTransactions,
  loadUserCategories,
  loadUserSettings,
} from "@/lib/data-loaders";
import { cashFlow, previousRange, reportTotals } from "@/lib/reporting";
import { summarizeTransactions } from "@/lib/dashboard-aggregation";

export async function getDashboardData(options?: {
  period?: Period;
  accountId?: string;
  customFrom?: Date;
  customTo?: Date;
}) {
  const session = await requireSession();
  const userId = session.user.id;

  const settings = await loadUserSettings(userId);
  const baseCurrency = settings?.defaultCurrency ?? "USD";
  const period = (options?.period ?? settings?.homePeriod ?? "month") as Period;
  const weekStartsOn = (settings?.firstDayOfWeek ?? 1) as 0 | 1 | 2 | 3 | 4 | 5 | 6;

  const { from, to } = getPeriodRange(
    period,
    options?.customFrom,
    options?.customTo,
    weekStartsOn,
  );

  const [totalBalance, transactions, accounts] = await Promise.all([
    getTotalBalanceInCurrency(userId, baseCurrency),
    loadPeriodTransactions(
      userId,
      from?.toISOString() ?? "",
      to?.toISOString() ?? "",
      options?.accountId ?? "",
    ),
    getUserAccountBalances(userId),
  ]);
  const reportable = transactions.filter((transaction) => !transaction.isReconciliation);
  const summary = summarizeTransactions(reportable);

  return {
    totalBalance,
    income: summary.income,
    expenses: summary.expenses,
    transfers: summary.transfers,
    net: summary.net,
    baseCurrency,
    period,
    transactions: transactions.slice(0, 20),
    accounts: accounts.filter((account) => !account.isHidden),
    settings,
  };
}

export async function getChartData(options?: {
  compare?: boolean;
  includeTrend?: boolean;
  period?: Period;
  accountId?: string;
  customFrom?: Date;
  customTo?: Date;
}) {
  const session = await requireSession();
  const userId = session.user.id;
  const settings = await loadUserSettings(userId);
  const period = (options?.period ?? "month") as Period;
  const weekStartsOn = (settings?.firstDayOfWeek ?? 1) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
  const { from, to } = getPeriodRange(
    period,
    options?.customFrom,
    options?.customTo,
    weekStartsOn,
  );

  const range = options?.compare ? previousRange(period, { from, to }) : null;
  const load = (start?: Date, end?: Date) => loadPeriodTransactions(
    userId, start?.toISOString() ?? "", end?.toISOString() ?? "", options?.accountId ?? "",
  );
  const [transactions, categories, prior] = await Promise.all([
    load(from, to),
    loadUserCategories(userId),
    range ? load(range.from, range.to) : null,
  ]);
  const { byCategory, summary } = reportTotals(transactions);
  const previous = prior ? reportTotals(prior) : null;

  const categoryChart = categories
    .filter((c) => c.type === "EXPENSE")
    .map((c) => ({
      id: c.id,
      name: c.name,
      color: c.color,
      icon: c.icon,
      amount: byCategory.get(c.id) ?? 0,
      previous: previous ? previous.byCategory.get(c.id) ?? 0 : null,
      limit: c.monthlyLimit ? Number(c.monthlyLimit) : null,
    }))
    .filter((c) => c.amount > 0 || c.limit)
    .sort((a, b) => b.amount - a.amount);

  return {
    summary,
    previous: previous?.summary ?? null,
    range,
    uncategorized: byCategory.get(null) ?? 0,
    previousUncategorized: previous ? previous.byCategory.get(null) ?? 0 : null,
    categoryChart,
    ...(options?.includeTrend === false
      ? { daily: false, trendData: [] }
      : cashFlow(transactions, { from, to })),
    baseCurrency: settings?.defaultCurrency ?? "USD",
  };
}
