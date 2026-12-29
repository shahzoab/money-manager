"use client";

import { createElement, useState, useSyncExternalStore } from "react";
import { Check, Plus, Star, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatAmount } from "@/lib/currency-format";
import { cn } from "@/lib/utils";
import { getLucideIcon } from "@/lib/icon-map";
import {
  expenseFavoriteSchema,
  parseFavorites,
  resolveFavorite,
  type ExpenseFavorite,
} from "@/lib/expense-favorites";

const changed = "expense-favorites-changed";
function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener(changed, refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener(changed, refresh);
  };
}

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

type Props = {
  userId: string;
  accounts: Parameters<typeof resolveFavorite>[1];
  categories: Parameters<typeof resolveFavorite>[2];
  draft: Omit<ExpenseFavorite, "name">;
  onApply: (favorite: ExpenseFavorite) => void;
};

export function ExpenseFavorites({
  userId,
  accounts,
  categories,
  draft,
  onApply,
}: Props) {
  const key = "money-manager:expense-favorites:" + userId;
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
  const favorites = parseFavorites(raw);
  const [dialog, setDialog] = useState<"save" | "manage" | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [name, setName] = useState("");
  const [includeAmount, setIncludeAmount] = useState(true);
  const category = categories.find((c) => c.id === draft.categoryId);
  const account = accounts.find((a) => a.id === draft.accountId && !a.isHidden);
  const duplicate = favorites.some(
    (f) => f.name.toLowerCase() === name.trim().toLowerCase(),
  );

  function store(next: ExpenseFavorite[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event(changed));
      return true;
    } catch {
      toast.error("Unable to save favorites on this device.");
      return false;
    }
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    const result = expenseFavoriteSchema.safeParse({
      ...draft,
      amount: includeAmount ? draft.amount : "",
      name,
    });
    if (!result.success || !account || duplicate) {
      toast.error("Check the favorite name, account and amount.");
      return;
    }
    if (store([...favorites, result.data])) {
      if (favorites.length >= 3) setShowAll(true);
      setDialog(null);
      toast.success("Favorite saved on this device");
    }
  }

  return (
    <section aria-label="Expense favorites" className="space-y-1">
      <div className="flex flex-wrap items-center gap-1.5">
        <Star className="size-4 text-accent" />
        <h2 className="mr-auto text-sm font-semibold">Favorites</h2>
        {favorites.length > 0 && (
          <button
            type="button"
            className="min-h-10 px-1 text-xs text-muted-foreground sm:text-sm"
            onClick={() => setDialog("manage")}
          >
            Manage
          </button>
        )}
        <button
          type="button"
          className="flex min-h-10 items-center gap-1 text-xs font-medium text-accent sm:text-sm"
          onClick={() => {
            setName(
              (draft.comment.trim() || category?.name || "").slice(0, 32),
            );
            setIncludeAmount(!!draft.amount);
            setDialog("save");
          }}
        >
          <Plus className="size-4" />
          Save favorite
        </button>
      </div>
      {favorites.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {(showAll ? favorites : favorites.slice(0, 3)).map((f) => {
            const resolved = resolveFavorite(f, accounts, categories);
            const selected =
              resolved &&
              draft.accountId === f.accountId &&
              draft.categoryId === f.categoryId &&
              draft.amount === f.amount &&
              draft.comment === f.comment;
            const color = resolved?.category?.color ?? "var(--accent)";
            return (
              <button
                type="button"
                key={f.name}
                disabled={!resolved}
                onClick={() => onApply(f)}
                className={cn(
                  "relative flex min-h-20 min-w-0 flex-col items-start gap-1 rounded-xl border bg-surface p-2.5 text-left hover:border-accent focus-visible:outline-offset-[-3px] disabled:opacity-60",
                  selected && "border-accent bg-accent/5",
                )}
                title={
                  resolved
                    ? resolved.account.name
                    : "Account or category unavailable"
                }
              >
                {selected && (
                  <span className="absolute top-2 right-2 rounded-full bg-accent p-0.5 text-on-accent">
                    <Check className="size-3" />
                    <span className="sr-only">Matches draft</span>
                  </span>
                )}
                {createElement(
                  getLucideIcon(resolved?.category?.icon ?? "", Wallet),
                  {
                    className: "size-5",
                    style: {
                      color: `color-mix(in srgb, ${color} 74%, var(--foreground))`,
                    },
                  },
                )}
                <span className="w-full truncate text-sm font-semibold">
                  {f.name}
                </span>
                <span className="w-full truncate text-xs tabular-nums text-muted-foreground">
                  {!resolved
                    ? "Unavailable"
                    : f.amount
                      ? `${f.currency} ${formatAmount(Number(f.amount))}`
                      : "Any amount"}
                </span>
              </button>
            );
          })}
        </div>
      )}
      {favorites.length > 3 && (
        <button
          type="button"
          aria-expanded={showAll}
          className="w-full py-2 text-sm font-medium text-accent"
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? "Show fewer" : `Show all ${favorites.length} favorites`}
        </button>
      )}
      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
      >
        <DialogContent
          className="max-w-sm rounded-2xl"
          aria-describedby={undefined}
        >
          <DialogTitle>
            {dialog === "save" ? "Save favorite" : "Manage favorites"}
          </DialogTitle>
          {dialog === "save" ? (
            <form className="space-y-4" onSubmit={save}>
              <p className="text-sm text-muted-foreground">
                Reuse this expense on this device. You can edit it before saving
                a transaction.
              </p>
              <div className="space-y-2">
                <Label htmlFor="favorite-name">Favorite name</Label>
                <Input
                  id="favorite-name"
                  required
                  maxLength={32}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Lunch"
                />
                {duplicate && (
                  <p role="alert" className="text-sm text-destructive">
                    Choose a different name.
                  </p>
                )}
              </div>
              <p className="text-sm">
                {account?.name ?? "Select an account first"} ·{" "}
                {category?.name ?? "No category"}
              </p>
              {draft.amount && (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={includeAmount}
                    onChange={(e) => setIncludeAmount(e.target.checked)}
                    className="size-4 accent-accent"
                  />
                  Remember amount ({draft.currency} {formatAmount(Number(draft.amount))})
                </label>
              )}
              <Button
                className="w-full"
                type="submit"
                disabled={!account || !name.trim() || duplicate}
              >
                Save favorite
              </Button>
            </form>
          ) : (
            <div className="divide-y">
              {favorites.map((f) => (
                <div
                  key={f.name}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{f.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {resolveFavorite(f, accounts, categories)?.account.name ??
                        "Unavailable"}{" "}
                      · {f.amount ? f.currency + " " + formatAmount(Number(f.amount)) : "Any amount"}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${f.name}`}
                    className="shrink-0 text-destructive"
                    onClick={() => {
                      if (
                        store(
                          favorites.filter((item) => item.name !== f.name),
                        ) &&
                        favorites.length === 1
                      )
                        setDialog(null);
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
