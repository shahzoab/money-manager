import { format } from "date-fns";
import { ReportSummary } from "@/components/charts/report-summary";
import { Suspense } from "react";
import { getTransactionAccounts } from "@/actions/accounts";
import { getChartData } from "@/actions/dashboard";
import { getSettings } from "@/actions/recurring";
import { CategoryBarChart, BudgetProgress } from "@/components/charts/category-charts";
import { ChartsFilters } from "@/components/charts/charts-filters";
import { pageTitleClass, pageSubtitleClass } from "@/lib/form-field-styles";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendChart } from "@/components/dashboard/trend-chart";
import { getReportCategoryHref, getSummaryLinks, UNCATEGORIZED } from "@/lib/transaction-navigation";
import { parsePeriodParams } from "@/lib/periods";

export default async function ChartsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; unit?: string; from?: string; to?: string; account?: string }>;
}) {
  const params = await searchParams;
  const settings = await getSettings();
  const { period, picker, selection } = parsePeriodParams(params, settings);

  const [accounts, chartData] = await Promise.all([
    getTransactionAccounts(),
    getChartData({
      compare: true,
      selection,
      accountId: params.account,
    }),
  ]);

  const { range, summary } = chartData;
  const monthly = selection.unit === "month" || period === "month" || period === "prev_month";
  const annual = selection.unit === "year" || period === "year" || period === "prev_year";
  const comparison =
    range &&
    (monthly
      ? format(range.from, "MMMM yyyy")
      : annual
        ? format(range.from, "yyyy")
        : period === "day" || period === "yesterday"
          ? format(range.from, "MMM d, yyyy")
          : `${format(range.from, "MMM d, yyyy")} – ${format(range.to, "MMM d, yyyy")}`);
  const filterAccounts = accounts.filter((a) => !a.isHidden);
  const rows = [...chartData.categoryChart];
  if (chartData.uncategorized > 0) {
    rows.push({
      id: UNCATEGORIZED,
      name: "Uncategorized",
      color: "#83918d",
      icon: "tag",
      amount: chartData.uncategorized,
      previous: chartData.previousUncategorized,
      limit: null,
    });
    rows.sort((a, b) => b.amount - a.amount);
  }
  const categories = rows.map((category) => ({
    ...category,
    limit: annual && category.limit ? category.limit * 12 : category.limit,
    href: getReportCategoryHref(category.id, { ...params, ...selection }),
  }));

  return (
    <div className="min-w-0 max-w-full space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className={pageTitleClass}>Reports</h1>
          <p className={pageSubtitleClass}>
            {chartData.baseCurrency}
            {comparison ? ` · Compared with ${comparison}` : period === "all" ? " · All time" : ""}
          </p>
        </div>
        <Suspense
          fallback={
            <div className="h-14 w-full max-w-md animate-pulse rounded-xl bg-surface-elevated sm:w-[360px]" />
          }
        >
          <ChartsFilters
            accounts={filterAccounts}
            picker={picker}
            selectedAccount={params.account}
          />
        </Suspense>
      </div>

      <ReportSummary
        summary={summary}
        previous={chartData.previous}
        links={getSummaryLinks({ ...params, ...selection })}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/60 bg-surface">
          <CardHeader>
            <CardTitle>Spending by category</CardTitle>
            <p className="text-xs text-muted-foreground">
              Share of expenses{comparison && " · Change vs prior period"}
            </p>
          </CardHeader>
          <CardContent>
            <CategoryBarChart
              data={categories}
              total={summary.expenses}
              currency={chartData.baseCurrency}
            />
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-surface">
          <CardHeader>
            <CardTitle>Cash flow</CardTitle>
            <p className="text-xs text-muted-foreground">
              {chartData.daily ? "Daily" : "Monthly"} income and expenses
            </p>
          </CardHeader>
          <CardContent>
            <TrendChart data={chartData.trendData} currency={chartData.baseCurrency} />
          </CardContent>
        </Card>
      </div>

      {categories.some((category) => category.limit) && (
        <Card className="border-border/60 bg-surface">
          <CardHeader>
            <CardTitle>Budget limits</CardTitle>
            {annual && <p className="text-xs text-muted-foreground">Monthly limits × 12</p>}
            {!annual && !monthly && (
              <p className="text-xs text-muted-foreground">
                Selected spending against one month’s limits
              </p>
            )}
          </CardHeader>
          <CardContent>
            <BudgetProgress categories={categories} currency={chartData.baseCurrency} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
