"use client";

import type { PickerAccount } from "@/components/accounts/account-picker";
import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { getPeriodLabel, type Period } from "@/lib/periods";
import { useIsMobile } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { useRouter, useSearchParams } from "next/navigation";
import { AccountFilter } from "@/components/dashboard/account-filter";
import { PeriodSelector } from "@/components/dashboard/period-selector";
import { TransactionCategoryFilter } from "@/components/transactions/transaction-category-filter";
import { Input } from "@/components/ui/input";
import { PickerField } from "@/components/ui/picker-field";
import type { CategoryType } from "@/generated/prisma/client";

const typeOptions = [
  { value: "all", label: "All types" },
  { value: "income", label: "Income" },
  { value: "expense", label: "Expense" },
  { value: "transfer", label: "Transfer" },
];

const sortOptions = [
  { value: "date", label: "Sort by Date" },
  { value: "amount", label: "Sort by Amount" },
];

type Category = {
  id: string;
  name: string;
  type: CategoryType;
  color: string;
  icon: string;
};

export function TransactionFilters({
  accounts,
  categories,
  period,
}: {
  accounts: PickerAccount[];
  categories: Category[];
  period: Period;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedType = searchParams.get("type") ?? undefined;
  // The Net card opens a combined view, separate from the selectable transaction types.
  const combined = selectedType === "net";

  const mobile = useIsMobile();
  const [expanded, setExpanded] = useState<boolean>();
  const open = expanded ?? !mobile;
  const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const query = searchParams.get("search") ?? "";
  const searchInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (searchInput.current && !searchTimer.current)
      searchInput.current.value = query;
  }, [query]);

  useEffect(() => () => clearTimeout(searchTimer.current), []);

  const selections = [
    {
      key: "type",
      label: combined
        ? "Income + expenses"
        : typeOptions.find((o) => o.value === selectedType && o.value !== "all")?.label,
    },
    {
      key: "account",
      label: accounts.find((a) => a.id === searchParams.get("account"))?.name,
    },
    {
      key: "category",
      label: categories.find((c) => c.id === searchParams.get("category"))
        ?.name,
    },
    {
      key: "sort",
      label: searchParams.get("sort") === "amount" ? "By amount" : undefined,
    },
  ].filter((selection) => selection.label);

  function update(key: string, value: string) {
    const params = new URLSearchParams(window.location.search);
    params.delete("page");
    if (value) params.set(key, value);
    else params.delete(key);
    if (key === "type" && value) {
      const category = categories.find((c) => c.id === params.get("category"));
      if (category?.type.toLowerCase() !== value) params.delete("category");
    }
    router.push(`?${params.toString()}`, { scroll: false });
  }

  function reset() {
    clearTimeout(searchTimer.current);
    searchTimer.current = undefined;
    if (searchInput.current) searchInput.current.value = "";
    const params = new URLSearchParams();
    const perPage = searchParams.get("perPage");
    if (perPage) params.set("perPage", perPage);
    router.push(`/transactions?${params.toString()}`, { scroll: false });
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={searchInput}
            type="search"
            aria-label="Search by comment"
            placeholder="Search by comment"
            defaultValue={query}
            onChange={(e) => {
              const value = e.target.value;
              clearTimeout(searchTimer.current);
              searchTimer.current = setTimeout(() => {
                searchTimer.current = undefined;
                update("search", value);
              }, 300);
            }}
            className="min-h-12 pl-10 text-base lg:pl-10"
          />
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="transaction-filters"
          onClick={() => setExpanded(!open)}
          className={cn(
            "flex items-center gap-2 rounded-xl border bg-surface px-3 text-sm font-medium lg:rounded-lg",
            open && "border-accent/40 bg-accent/10 text-accent",
          )}
        >
          <SlidersHorizontal className="size-4" /> Filters
          <ChevronDown
            className={cn("size-4 transition-transform", open && "rotate-180")}
          />
        </button>
      </div>
      {!open && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="flex min-h-8 items-center gap-1.5 font-medium text-accent"
          >
            <CalendarDays className="size-4" />
            {period === "custom" &&
            searchParams.has("from") &&
            searchParams.has("to")
              ? `${searchParams.get("from")} – ${searchParams.get("to")}`
              : getPeriodLabel(period)}
          </button>
          {selections.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-label={`Remove ${label} filter`}
              onClick={() => update(key, "")}
              className="flex min-h-8 max-w-full items-center gap-1 rounded-lg bg-accent/10 px-2 text-xs font-medium text-accent"
            >
              <span className="truncate">{label}</span>
              <X className="size-3.5 shrink-0" />
            </button>
          ))}
        </div>
      )}
      <div
        id="transaction-filters"
        hidden={!open}
        className="rounded-2xl border bg-surface p-3"
      >
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap [&>button]:min-w-0 max-lg:[&_button]:min-h-12 max-lg:[&_button]:px-3 max-lg:[&_button]:text-sm">
          <PickerField
            value={combined ? "" : selectedType ?? "all"}
            onValueChange={(v) => update("type", v === "all" ? "" : v)}
            options={typeOptions}
            placeholder={combined ? "Income + expenses" : "All types"}
            title="Filter by type"
            triggerClassName={combined ? "w-full sm:w-[190px]" : "w-full sm:w-[140px]"}
          />
          <AccountFilter
            accounts={accounts}
            selected={searchParams.get("account") ?? undefined}
          />
          <TransactionCategoryFilter
            categories={categories}
            selectedType={selectedType}
          />
          <PickerField
            value={searchParams.get("sort") ?? "date"}
            onValueChange={(v) => update("sort", v)}
            options={sortOptions}
            placeholder="Sort by Date"
            title="Sort transactions"
            triggerClassName={combined ? "w-full sm:w-[190px]" : "w-full sm:w-[140px]"}
          />
          <div className="col-span-2 sm:w-auto">
            <PeriodSelector period={period} />
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between border-t pt-2 text-sm font-medium">
          <button
            type="button"
            className="min-h-10 px-2 text-muted-foreground hover:text-foreground"
            onClick={reset}
          >
            Reset all
          </button>
          <button
            type="button"
            className="min-h-10 rounded-lg bg-accent px-5 text-on-accent"
            onClick={() => setExpanded(false)}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
