"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { percentChange } from "@/lib/reporting";
import { Balance, useBalancesHidden } from "@/components/balance-visibility";
import { EntityBadge } from "@/components/ui/entity-badge";
import { formatAmount } from "@/lib/currency-format";

function CategoryRow({
  href,
  name,
  children,
}: {
  href?: string;
  name: string;
  children: React.ReactNode;
}) {
  if (!href) return <div>{children}</div>;

  return (
    <Link
      href={href}
      prefetch={false}
      aria-label={`View ${name} transactions`}
      className="group -mx-2 flex min-h-12 items-center gap-2 rounded-lg px-2 py-1 hover:bg-surface-elevated focus-visible:ring-2 focus-visible:ring-accent"
    >
      <div className="min-w-0 flex-1">{children}</div>
      <ChevronRight
        aria-hidden
        className="size-4 shrink-0 text-muted-foreground group-hover:text-accent"
      />
    </Link>
  );
}

type CategoryBarItem = {
  href?: string;
  previous?: number | null;
  name: string;
  color: string;
  icon?: string;
  amount: number;
};

type CategoryBarChartProps = {
  data: CategoryBarItem[];
  total?: number;
  currency?: string;
};

function CategoryBarList({ data, total }: CategoryBarChartProps) {
  const hidden = useBalancesHidden();
  const maxAmount = Math.max(...data.map((d) => d.amount), 1);

  return (
    <div className="space-y-3">
      {data.map((item) => {
        const pct = (item.amount / (total || maxAmount)) * 100;
        const change =
          item.previous == null ? undefined : percentChange(item.amount, item.previous);
        const delta = change == null ? change : Math.round(change * 10) / 10;
        return (
          <CategoryRow key={item.href ?? item.name} href={item.href} name={item.name}>
            <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
              <EntityBadge icon={item.icon ?? "tag"} color={item.color} size="sm">
                {item.name}
              </EntityBadge>
              {total !== undefined && !hidden && (
                <span className="text-xs tabular-nums text-muted-foreground">
                  {pct.toFixed(1)}%
                </span>
              )}
              <span className="ml-auto flex flex-wrap items-center justify-end gap-2 tabular-nums">
                {!hidden && delta !== undefined && (
                  <span
                    className={`text-xs font-medium ${!delta ? "text-muted-foreground" : delta > 0 ? "text-destructive" : "text-accent-secondary"}`}
                  >
                    {delta === null
                      ? "New"
                      : `${delta > 0 ? "↑ " : delta < 0 ? "↓ " : ""}${Math.abs(delta)}%`}
                  </span>
                )}
                <Balance>
                  {formatAmount(item.amount, {
                    fractionDigits: Number.isInteger(item.amount) ? 0 : 2,
                  })}
                </Balance>
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-elevated">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${pct}%`, background: item.color }}
              />
            </div>
          </CategoryRow>
        );
      })}
    </div>
  );
}

export function CategoryBarChart({ data, currency, total }: CategoryBarChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-muted-foreground">
        No category spending data
      </div>
    );
  }

  return <CategoryBarList data={data} total={total} currency={currency} />;
}

type BudgetProgressProps = {
  categories: {
    id: string;
    href: string;
    name: string;
    color: string;
    icon: string;
    amount: number;
    limit: number | null;
  }[];
  currency: string;
};

export function BudgetProgress({ categories }: BudgetProgressProps) {
  const withLimits = categories.filter((c) => c.limit && c.limit > 0);
  if (withLimits.length === 0) return null;

  return (
    <div className="space-y-4">
      {withLimits.map((cat) => {
        const pct = Math.min(100, (cat.amount / (cat.limit ?? 1)) * 100);
        const over = cat.amount > (cat.limit ?? 0);
        return (
          <CategoryRow key={cat.id} href={cat.href} name={cat.name}>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <EntityBadge icon={cat.icon} color={cat.color} size="sm">
                {cat.name}
              </EntityBadge>
              <span className={over ? "text-destructive" : "text-muted-foreground"}>
                <Balance>
                  {formatAmount(cat.amount, { fractionDigits: 0 })} /{" "}
                  {formatAmount(cat.limit ?? 0, { fractionDigits: 0 })}
                </Balance>
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-elevated">
              <div
                className={`h-full rounded-full transition-all ${over ? "bg-red-500" : "bg-accent"}`}
                style={{ width: `${pct}%`, background: over ? undefined : cat.color }}
              />
            </div>
          </CategoryRow>
        );
      })}
    </div>
  );
}
