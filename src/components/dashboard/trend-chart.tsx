"use client";

import { useBalancesHidden } from "@/components/balance-visibility";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

type TrendChartProps = {
  data: { date: string; income: number; expense: number; net: number }[];
  currency: string;
};

function formatMonthLabel(monthKey: string, style: "short" | "long" = "short") {
  const [year, month] = monthKey.split("-").map(Number);
  if (!year || !month) return monthKey;
  return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: style === "long" ? "long" : "short",
    year: "numeric",
  });
}

export function TrendChart({ data }: TrendChartProps) {
  const hidden = useBalancesHidden();
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
        No transaction data for this period
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex gap-5 text-xs text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-accent-secondary" />
          Income
        </span>
        <span className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-destructive" />
          Expenses
        </span>
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart
          data={data}
          margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor="var(--accent-secondary)"
                stopOpacity={0.3}
              />
              <stop
                offset="95%"
                stopColor="var(--accent-secondary)"
                stopOpacity={0}
              />
            </linearGradient>
            <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--expense)" stopOpacity={0.3} />
              <stop offset="95%" stopColor="var(--expense)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            vertical={false}
            strokeDasharray="3 3"
            stroke="var(--border)"
          />
          <XAxis
            axisLine={false}
            tickLine={false}
            minTickGap={20}
            dataKey="date"
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            tickFormatter={(v) => formatMonthLabel(v)}
          />
          <YAxis
            hide={hidden}
            axisLine={false}
            tickLine={false}
            width="auto"
            tickFormatter={(v: number) =>
              v.toLocaleString("en-US", { notation: "compact" })
            }
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          />
          {!hidden && (
            <Tooltip
              formatter={(value) => Number(value).toLocaleString("en-US")}
              labelFormatter={(label) => formatMonthLabel(String(label), "long")}
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 8,
                fontSize: 12,
              }}
            />
          )}
          <Area
            type="monotone"
            isAnimationActive={false}
            name="Income"
            dataKey="income"
            stroke="var(--accent-secondary)"
            fill="url(#incomeGrad)"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            isAnimationActive={false}
            name="Expenses"
            dataKey="expense"
            stroke="var(--expense)"
            fill="url(#expenseGrad)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
