"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import * as Popover from "@radix-ui/react-popover";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { DayPicker, type DateRange } from "react-day-picker";
import { toast } from "sonner";
import { updateSettings } from "@/actions/recurring";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import {
  encodePeriod,
  fixedRange,
  periodLabels,
  selectionLabel,
  shiftPeriod,
  type Period,
  type PickerValue,
  type Selection,
} from "@/lib/periods";

const presets = Object.keys(periodLabels) as Period[];
const arrowStyle =
  "grid size-11 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-elevated hover:text-accent lg:size-9";

export function PeriodSelector({
  value,
  settings = false,
}: {
  value: PickerValue;
  settings?: boolean;
}) {
  const mobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  function commit(next: Selection) {
    setOpen(false);
    startTransition(async () => {
      try {
        await updateSettings({ homePeriod: encodePeriod(next) });
        if (settings) {
          toast.success("Home period saved");
          return;
        }
        const params = new URLSearchParams(window.location.search);
        for (const key of ["page", "period", "from", "to", "unit"])
          params.delete(key);
        for (const [key, val] of Object.entries(next))
          if (val) params.set(key, val);
        router.push(`?${params}`, { scroll: false });
      } catch {
        toast.error("Could not save the period. Please try again.");
      }
    });
  }
  const label = selectionLabel(value);
  const trigger = (
    <button
      type="button"
      disabled={pending}
      aria-label={`Select period: ${label}`}
      className="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 self-stretch lg:min-h-9 rounded-lg px-2 font-medium hover:bg-surface-elevated"
    >
      <CalendarDays className="size-4 shrink-0 text-accent" />
      <span className="leading-tight">{label}</span>
      <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
    </button>
  );
  const content = (
    <PeriodContent
      value={value}
      onCommit={commit}
      onClose={() => setOpen(false)}
    />
  );
  return (
    <div
      aria-busy={pending}
      className="flex w-full min-w-0 items-center rounded-xl border bg-surface p-0.5 text-sm transition-opacity focus-within:border-accent aria-busy:opacity-60 lg:rounded-lg"
    >
      {value.period !== "all" && (
        <button
          type="button"
          disabled={pending}
          aria-label="Previous period"
          className={arrowStyle}
          onClick={() => commit(shiftPeriod(value, -1))}
        >
          <ChevronLeft className="size-4" />
        </button>
      )}
      {mobile ? (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>{trigger}</SheetTrigger>
          <SheetContent
            side="bottom"
            aria-describedby={undefined}
            className="mx-auto flex max-h-[94dvh] max-w-lg flex-col gap-0 rounded-t-3xl p-0 pb-[env(safe-area-inset-bottom)]"
          >
            <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-border" />
            <SheetTitle className="px-4 py-3 text-base">
              Select period
            </SheetTitle>
            {content}
          </SheetContent>
        </Sheet>
      ) : (
        <Popover.Root open={open} onOpenChange={setOpen}>
          <Popover.Trigger asChild>{trigger}</Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              aria-label="Select period"
              align="end"
              sideOffset={8}
              collisionPadding={12}
              className="z-[110] flex max-h-[var(--radix-popover-content-available-height)] w-[600px] flex-col overflow-hidden rounded-2xl border bg-surface text-foreground shadow-xl"
            >
              <div className="flex items-center justify-between border-b px-5 py-2 font-semibold">
                Select period
                <Popover.Close aria-label="Close" className={arrowStyle}>
                  <X className="size-4" />
                </Popover.Close>
              </div>
              {content}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      )}
      {value.period !== "all" && (
        <button
          type="button"
          disabled={pending}
          aria-label="Next period"
          className={arrowStyle}
          onClick={() => commit(shiftPeriod(value, 1))}
        >
          <ChevronRight className="size-4" />
        </button>
      )}
    </div>
  );
}

function PeriodContent({
  value,
  onCommit,
  onClose,
}: {
  value: PickerValue;
  onCommit: (next: Selection) => void;
  onClose: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const custom = editing || value.period === "custom";
  const [draft, setDraft] = useState<DateRange>({
    from: value.from ? parseISO(value.from) : undefined,
    to: value.to ? parseISO(value.to) : undefined,
  });
  const { from, to } = draft;
  const days = from && to ? differenceInCalendarDays(to, from) + 1 : 0;
  const nav =
    "pointer-events-auto grid size-10 place-items-center rounded-lg hover:bg-surface-elevated";
  const edge = "bg-accent font-semibold text-on-accent";
  return (
    <>
      <div className="min-h-0 overflow-y-auto overscroll-contain lg:flex">
        <div className="grid grid-cols-3 gap-1.5 border-b px-2.5 pb-3 lg:block lg:w-48 lg:shrink-0 lg:border-r lg:border-b-0 lg:p-3">
          {presets.map((period) => {
            const active = custom
              ? period === "custom"
              : value.period === period;
            return (
              <div
                key={period}
                className={cn(
                  ["yesterday", "last_7", "all"].includes(period) &&
                    "lg:mt-2 lg:border-t lg:pt-2",
                )}
              >
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    if (period !== "custom") return onCommit({ period });
                    setEditing(true);
                    setDraft({ from: undefined });
                  }}
                  className={cn(
                    "flex min-h-11 w-full items-center justify-center rounded-lg border px-1 text-xs transition-colors hover:bg-surface-elevated lg:min-h-8 lg:justify-between lg:border-0 lg:px-3 lg:text-sm",
                    active &&
                      "border-accent/50 bg-accent/10 font-semibold text-accent",
                  )}
                >
                  {periodLabels[period]}
                  {active && <Check className="hidden size-4 lg:block" />}
                </button>
              </div>
            );
          })}
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 p-3 lg:p-5">
          <DayPicker
            mode="range"
            weekStartsOn={value.weekStartsOn}
            defaultMonth={from}
            selected={draft}
            onSelect={(_, day) => {
              setEditing(true);
              if (!custom || !from || to) setDraft({ from: day });
              else
                setDraft(
                  day < from ? { from: day, to: from } : { from, to: day },
                );
            }}
            classNames={{
              months: "relative",
              month_caption:
                "flex h-10 items-center justify-center font-semibold",
              nav: "pointer-events-none absolute inset-x-0 top-0 flex justify-between",
              button_previous: nav,
              button_next: nav,
              chevron: "size-5 fill-current",
              month_grid:
                "w-full table-fixed border-separate border-spacing-x-0 border-spacing-y-1 text-center text-sm tabular-nums",
              weekday: "h-8 text-xs font-medium text-muted-foreground",
              day: "p-0",
              day_button:
                "relative h-11 w-full rounded-lg transition-colors hover:ring-1 hover:ring-inset hover:ring-accent lg:h-10",
              today: "[&_button]:underline [&_button]:underline-offset-4",
              range_start: cn(edge, "rounded-l-xl"),
              range_end: cn(edge, "rounded-r-xl"),
              range_middle: "bg-accent/10 text-accent",
            }}
          />
          <div className="flex items-center gap-2 text-sm" aria-live="polite">
            <DateDisplay label="Start date" date={from} />
            <span aria-hidden className="text-muted-foreground">
              →
            </span>
            <DateDisplay label="End date" date={to} />
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 border-t px-3 py-3 text-sm font-medium lg:px-5">
        <span
          className="mr-auto text-xs text-muted-foreground"
          aria-live="polite"
        >
          {days
            ? `${days} day${days === 1 ? "" : "s"}`
            : custom
              ? from
                ? "Pick end date"
                : "Pick start date"
              : "All Time"}
        </span>
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 rounded-lg px-3 hover:bg-surface-elevated lg:min-h-10"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={!editing || !from || !to}
          onClick={() => from && to && onCommit(fixedRange(from, to))}
          className="min-h-11 rounded-lg bg-accent px-4 text-on-accent hover:bg-accent-secondary disabled:opacity-40 lg:min-h-10"
        >
          Apply range
        </button>
      </div>
    </>
  );
}

function DateDisplay({ label, date }: { label: string; date?: Date }) {
  return (
    <div className="flex-1 rounded-xl border px-2.5 py-2 font-medium">
      <div className="text-xs font-normal text-muted-foreground">{label}</div>
      {date ? format(date, "MMM d, yyyy") : "—"}
    </div>
  );
}
