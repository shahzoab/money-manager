import Link from "next/link";
import { ChevronRight, ArrowDownLeft, ArrowUpRight, PiggyBank, Scale } from "lucide-react";
import { Balance } from "@/components/balance-visibility";
import { Card } from "@/components/ui/card";
import { formatAmount } from "@/lib/currency-format";
import { percentChange, type reportTotals } from "@/lib/reporting";

type Summary = ReturnType<typeof reportTotals>["summary"];

const metrics = [
  { key: "income", title: "Income", icon: ArrowDownLeft, color: "text-accent-secondary" },
  { key: "expenses", title: "Expenses", icon: ArrowUpRight, color: "text-destructive" },
  { key: "net", title: "Net", icon: Scale, color: "text-muted-foreground" },
  { key: "savingsRate", title: "Savings rate", icon: PiggyBank, color: "text-accent-secondary" },
] as const;

function change(key: keyof Summary, current: number, previous: number) {
  const delta = key === "savingsRate" ? current - previous : percentChange(current, previous);
  if (delta === null) return <span>New</span>;
  if (Math.abs(delta) < 0.05) return <span>No change</span>;
  const better = key === "expenses" ? delta < 0 : delta > 0;
  return (
    <span className={better ? "text-accent-secondary" : "text-destructive"}>
      {delta > 0 ? "+" : "−"}
      {Math.abs(delta).toFixed(1)}
      {key === "savingsRate" ? " pts" : "%"}
    </span>
  );
}

export function ReportSummary({
  summary,
  previous,
  links,
}: {
  summary: Summary;
  previous: Summary | null;
  links: Record<"income" | "expense" | "net", string>;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      {metrics.map(({ key, title, icon: Icon, color }) => {
        const href = key === "savingsRate" ? undefined : links[key === "expenses" ? "expense" : key];
        const value = summary[key];
        const prior = previous?.[key];
        const display = (v: number) =>
          key === "savingsRate"
            ? v.toFixed(1) + "%"
            : formatAmount(v, { fractionDigits: Number.isInteger(v) ? 0 : 2 });
        return (
          <Card key={key} className={`relative min-w-0 p-4 lg:p-5 ${href ? "transition-colors hover:bg-surface-elevated" : ""}`}>
            <h2 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Icon className={`size-4 ${color}`} />
              {href ? (
                <Link
                  href={href}
                  prefetch={false}
                  className="flex flex-1 items-center justify-between after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-accent"
                >
                  {title}
                  <ChevronRight aria-hidden className="size-4" />
                </Link>
              ) : title}
            </h2>
            <p className="mt-2 text-xl font-semibold tracking-tight tabular-nums [overflow-wrap:anywhere] xl:text-2xl">
              <Balance>{value === null ? "—" : display(value)}</Balance>
            </p>
            {previous && (
              <div className="mt-1.5 text-xs tabular-nums text-muted-foreground">
                <Balance>
                  <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
                    {value === null ? (
                      "No income"
                    ) : prior == null ? (
                      "No prior rate"
                    ) : prior === 0 && key !== "savingsRate" && value !== 0 ? (
                      "Previously 0"
                    ) : (
                      <>
                        {change(key, value, prior)}
                        <span>vs {display(prior)}</span>
                      </>
                    )}
                  </div>
                </Balance>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
