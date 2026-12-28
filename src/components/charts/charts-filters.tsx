"use client";

import type { PickerAccount } from "@/components/accounts/account-picker";
import { AccountFilter } from "@/components/dashboard/account-filter";
import { PeriodSelector } from "@/components/dashboard/period-selector";

export function ChartsFilters({
  accounts,
  period,
  selectedAccount,
}: {
  accounts: PickerAccount[];
  period: string;
  selectedAccount?: string;
}) {
  return (
    <div className="grid min-w-0 grid-cols-2 gap-2 max-sm:[&_button]:min-h-12 max-sm:[&_button]:px-3 max-sm:[&_button]:py-2 max-sm:[&_button]:text-sm sm:flex sm:flex-wrap">
      <AccountFilter accounts={accounts} selected={selectedAccount} />
      <PeriodSelector period={period} inline />
    </div>
  );
}
