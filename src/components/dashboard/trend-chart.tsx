"use client";

import { useBalancesHidden } from "@/components/balance-visibility";
import {
  BarChart,
  Bar,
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

function formatLabel(key: string, full = false, singleYear = false) {
  const [year, month, day] = key.split("-").map(Number);
  if (!year || !month) return key;
  return new Date(year, month - 1, day || 1).toLocaleDateString("en-US", {
    month: full ? "long" : "short",
    day: day ? "numeric" : undefined,
    year: full || (!day && !singleYear) ? "numeric" : undefined,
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

  const singleYear = data[0].date.slice(0, 4) === data[data.length - 1].date.slice(0, 4);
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
        <BarChart
          data={data}
          barGap={1}
          barCategoryGap={data.length > 20 ? "8%" : "16%"}
          maxBarSize={28}
          margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
        >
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
            tickFormatter={(v) => formatLabel(v, false, singleYear)}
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
              cursor={{ fill: "var(--surface-elevated)" }}
              formatter={(value) => Number(value).toLocaleString("en-US")}
              labelFormatter={(label) => formatLabel(String(label), true)}
              contentStyle={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: 8,
                fontSize: 12,
              }}
            />
          )}
          <Bar
            radius={[3, 3, 0, 0]}
            isAnimationActive={false}
            name="Income"
            dataKey="income"
            fill="var(--accent-secondary)"
          />
          <Bar
            radius={[3, 3, 0, 0]}
            isAnimationActive={false}
            name="Expenses"
            dataKey="expense"
            fill="var(--expense)"
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
