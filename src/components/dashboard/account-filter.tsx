"use client";

import { AccountPicker, type PickerAccount } from "@/components/accounts/account-picker";
import { useRouter, useSearchParams } from "next/navigation";

export function AccountFilter({
  accounts,
  selected,
}: {
  accounts: PickerAccount[];
  selected?: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function onChange(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "all") {
      params.delete("account");
    } else {
      params.set("account", value);
    }
    params.delete("page");
    router.push(`?${params.toString()}`, { scroll: false });
  }

  return (
    <AccountPicker filter accounts={accounts} value={selected ?? "all"} onValueChange={onChange} />
  );
}
