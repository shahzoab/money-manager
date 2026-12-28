"use client";

import type { getTransactionAccounts } from "@/actions/accounts";
import { Balance, useBalancesHidden } from "@/components/balance-visibility";
import { EntityBadge } from "@/components/ui/entity-badge";
import { PickerField, type PickerOption } from "@/components/ui/picker-field";
import { formatAmount } from "@/lib/currency-format";
import { cn } from "@/lib/utils";

export type PickerAccount = Awaited<ReturnType<typeof getTransactionAccounts>>[number];

type AccountPickerProps = {
  accounts: PickerAccount[];
  value: string;
  onValueChange: (id: string) => void;
  title?: string;
  cached?: boolean;
  filter?: boolean;
};

export function AccountPicker({
  accounts,
  value,
  onValueChange,
  title = "Select account",
  cached = false,
  filter = false,
}: AccountPickerProps) {
  const hidden = useBalancesHidden();
  const options: PickerOption[] = accounts.map((account) => {
    const amount = (
      <span className={cn("font-semibold tabular-nums", !hidden && account.balance < 0 && "text-destructive")}>
        {account.currency} <Balance>{formatAmount(account.balance)}</Balance>
      </span>
    );
    return {
      value: account.id,
      triggerLabel: filter ? (
        <span className="flex min-w-0 flex-col text-left leading-tight">
          <span className="truncate">{account.name}</span>
          <span className="text-xs whitespace-normal [overflow-wrap:anywhere]">{amount}</span>
        </span>
      ) : undefined,
      label: (
        <span className="flex w-full min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm lg:in-[[role=option]]:min-w-72 lg:in-[[role=option]]:w-[calc(var(--radix-select-trigger-width)-3.25rem)]">
          <EntityBadge
            icon={account.icon}
            color={account.color}
            fallback="wallet"
            className="shrink [&>span]:whitespace-normal [&>span]:text-left [&>span]:[overflow-wrap:anywhere]"
          >
            {account.name}
          </EntityBadge>
          <span className="ml-auto flex max-w-full flex-col items-end text-right whitespace-normal [overflow-wrap:anywhere]">
            <span className="text-xs text-muted-foreground">{cached ? "Last synced" : "Balance"}</span>
            {amount}
          </span>
        </span>
      ),
    };
  });
  if (filter) options.unshift({ value: "all", label: "All accounts" });

  return (
    <PickerField
      // Radix caches native option labels, so refresh them when balances are masked.
      key={hidden ? "masked" : "visible"}
      value={value}
      onValueChange={(id) => {
        // Ignore empty native select events while account options load.
        if (id) onValueChange(id);
      }}
      options={options}
      placeholder={filter ? "All accounts" : "Select account"}
      title={title}
      emptyMessage="No accounts yet — add one in Settings"
      triggerClassName={cn(
        "min-w-0 gap-2 py-2 text-left lg:h-auto [&>span:first-child]:min-w-0 [&>span:first-child]:flex-1 [&>svg]:shrink-0",
        filter && "w-full sm:w-[180px] [&>span:first-child]:pr-0",
      )}
    />
  );
}
