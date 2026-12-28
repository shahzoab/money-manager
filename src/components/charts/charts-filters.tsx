"use client";

import { AccountFilter } from "@/components/dashboard/account-filter";
import { PeriodSelector } from "@/components/dashboard/period-selector";

type Account = {
  id: string;
  name: string;
  currency: string;
  color: string;
  icon: string;
};

export function ChartsFilters({
  accounts,
  period,
  selectedAccount,
}: {
  accounts: Account[];
  period: string;
  selectedAccount?: string;
}) {
  return (
    <div
      className={
        period === "custom"
          ? "flex min-w-0 flex-wrap gap-2"
          : "grid grid-cols-2 gap-2 max-sm:[&_button]:min-h-12 max-sm:[&_button]:px-3 max-sm:[&_button]:py-2 max-sm:[&_button]:text-sm sm:flex sm:flex-wrap"
      }
    >
      <AccountFilter accounts={accounts} selected={selectedAccount} />
      <PeriodSelector period={period} />
    </div>
  );
}
