"use client";

import Link from "next/link";
import { Balance, useBalancesHidden } from "@/components/balance-visibility";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  ChevronRight,
  Scale,
} from "lucide-react";
import { formatAmount, wholeNumberFormat } from "@/lib/currency-format";

type TransactionSummaryCardsProps = {
  income: number;
  expenses: number;
  transfers: number;
  net: number;
  links?: Record<"income" | "expense", string> & { transfer?: string; net?: string };
};

export function TransactionSummaryCards({
  income,
  expenses,
  transfers,
  net,
  links,
}: TransactionSummaryCardsProps) {
  const hidden = useBalancesHidden();
  const metrics = [
    {
      label: "Income",
      href: links?.income,
      value: income,
      icon: ArrowDownLeft,
      color: "text-accent-secondary",
    },
    {
      label: "Expenses",
      href: links?.expense,
      value: expenses,
      icon: ArrowUpRight,
      color: "text-destructive",
    },
    {
      label: "Transfers",
      href: links?.transfer,
      value: transfers,
      icon: ArrowLeftRight,
      color: "text-muted-foreground",
    },
    {
      label: "Net",
      href: links?.net,
      value: net,
      icon: Scale,
      color: hidden ? "text-muted-foreground" : net < 0 ? "text-destructive" : "text-accent",
    },
  ];

  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border lg:grid-cols-4">
      {metrics.map(({ label, value, icon: Icon, color, href }) => (
        <div key={label} className={`relative min-w-0 bg-surface p-4 xl:px-6 xl:py-5 ${href ? "transition-colors hover:bg-surface-elevated" : ""}`}>
          <dt className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Icon className={`size-[18px] ${color}`} />
            {href ? (
              <Link
                href={href}
                prefetch={false}
                className="flex flex-1 items-center justify-between after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-accent"
              >
                {label}
                <ChevronRight aria-hidden className="size-4" />
              </Link>
            ) : label}
          </dt>
          <dd className="mt-2 text-xl font-semibold tracking-tight tabular-nums [overflow-wrap:anywhere] xl:text-2xl">
            <Balance>{formatAmount(value, wholeNumberFormat)}</Balance>
          </dd>
        </div>
      ))}
    </dl>
  );
}
