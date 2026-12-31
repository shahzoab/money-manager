"use client";

import type { PickerValue } from "@/lib/periods";
import type { PickerAccount } from "@/components/accounts/account-picker";
import { AccountFilter } from "@/components/dashboard/account-filter";
import { PeriodSelector } from "@/components/dashboard/period-selector";

export function ChartsFilters({
  accounts,
  picker,
  selectedAccount,
}: {
  accounts: PickerAccount[];
  picker: PickerValue;
  selectedAccount?: string;
}) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-2 max-sm:[&>button]:min-h-12 max-sm:[&>button]:px-3 max-sm:[&>button]:py-2 max-sm:[&>button]:text-sm sm:flex sm:flex-wrap">
      <AccountFilter accounts={accounts} selected={selectedAccount} />
      <div className="min-w-0 sm:w-auto sm:min-w-56">
        <PeriodSelector value={picker} />
      </div>
    </div>
  );
}
