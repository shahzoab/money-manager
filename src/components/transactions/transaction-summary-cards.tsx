"use client";

import { Balance, useBalancesHidden } from "@/components/balance-visibility";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Scale,
} from "lucide-react";
import { formatAmount, wholeNumberFormat } from "@/lib/currency-format";

type TransactionSummaryCardsProps = {
  income: number;
  expenses: number;
  transfers: number;
  net: number;
};

export function TransactionSummaryCards({
  income,
  expenses,
  transfers,
  net,
}: TransactionSummaryCardsProps) {
  const hidden = useBalancesHidden();
  const metrics = [
    {
      label: "Income",
      value: income,
      icon: ArrowDownLeft,
      color: "text-accent-secondary",
    },
    {
      label: "Expenses",
      value: expenses,
      icon: ArrowUpRight,
      color: "text-destructive",
    },
    {
      label: "Transfers",
      value: transfers,
      icon: ArrowLeftRight,
      color: "text-muted-foreground",
    },
    {
      label: "Net",
      value: net,
      icon: Scale,
      color: hidden ? "text-muted-foreground" : net < 0 ? "text-destructive" : "text-accent",
    },
  ];

  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border lg:grid-cols-4">
      {metrics.map(({ label, value, icon: Icon, color }) => (
        <div key={label} className="min-w-0 bg-surface p-4 xl:px-6 xl:py-5">
          <dt className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Icon className={`size-[18px] ${color}`} />
            {label}
          </dt>
          <dd className="mt-2 text-xl font-semibold tracking-tight tabular-nums [overflow-wrap:anywhere] xl:text-2xl">
            <Balance>{formatAmount(value, wholeNumberFormat)}</Balance>
          </dd>
        </div>
      ))}
    </dl>
  );
}
