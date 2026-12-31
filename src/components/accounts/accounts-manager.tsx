"use client";

import { Balance, BalanceToggle, useBalancesHidden } from "@/components/balance-visibility";
import { useState, useTransition } from "react";
import { Plus, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AmountInput } from "@/components/ui/amount-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { EditorDialog } from "@/components/ui/editor-dialog";
import { AppearanceField } from "@/components/ui/appearance-field";
import { PickerField } from "@/components/ui/picker-field";
import {
  createAccount,
  updateAccount,
  deleteAccount,
  reconcileAccountBalance,
} from "@/actions/accounts";
import { AccountsReorderSheet } from "@/components/accounts/accounts-reorder-sheet";
import { EntityBadge } from "@/components/ui/entity-badge";
import { EntityActionsSheet } from "@/components/ui/entity-actions-sheet";
import { formatAmount, formatMoney, SUPPORTED_CURRENCIES } from "@/lib/currency-format";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const currencyOptions = SUPPORTED_CURRENCIES.map((c) => ({ value: c, label: c }));

type Account = {
  id: string;
  name: string;
  currency: string;
  color: string;
  icon: string;
  balance: number;
  startingBalance: number;
  isHidden: boolean;
  isDefault: boolean;
  notes: string | null;
};

function createEmptyForm(defaultCurrency: string) {
  return {
    name: "",
    currency: defaultCurrency,
    startingBalance: "",
    color: "#635BFF",
    icon: "wallet",
    isHidden: false,
    isDefault: false,
    notes: "",
  };
}

function balanceInput(balance: number) {
  return formatAmount(balance).replaceAll(",", "");
}

function parseStartingBalance(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === "" || trimmed === "-" || trimmed === ".") return 0;
  const parsed = parseFloat(trimmed);
  return Number.isNaN(parsed) ? null : parsed;
}

export function AccountsManager({
  accounts: initial,
  defaultCurrency = "USD",
}: {
  accounts: Account[];
  defaultCurrency?: string;
}) {
  const [accounts, setAccounts] = useState(initial);
  const [open, setOpen] = useState(false);
  const hidden = useBalancesHidden();
  const [editing, setEditing] = useState<Account | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null);
  const [reorderOpen, setReorderOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [deleting, startDeleteTransition] = useTransition();

  const BALANCE_EPSILON = 0.0001;

  const [form, setForm] = useState(() => createEmptyForm(defaultCurrency));
  const [reconcileTarget, setReconcileTarget] = useState("");
  const [reconcileDate, setReconcileDate] = useState(() =>
    new Date().toISOString().split("T")[0],
  );
  const [reconcileNote, setReconcileNote] = useState("");

  function resetReconcileForm(account?: Account) {
    setReconcileTarget(account ? balanceInput(account.balance) : "");
    setReconcileDate(new Date().toISOString().split("T")[0]);
    setReconcileNote("");
  }

  function resetForm() {
    setForm(createEmptyForm(defaultCurrency));
    setEditing(null);
    resetReconcileForm();
  }

  function openEdit(account: Account) {
    setEditing(account);
    resetReconcileForm(account);
    setForm({
      name: account.name,
      currency: account.currency,
      startingBalance: String(account.startingBalance),
      color: account.color,
      icon: account.icon,
      isHidden: account.isHidden,
      isDefault: account.isDefault,
      notes: account.notes ?? "",
    });
    setOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const startingBalance = parseStartingBalance(form.startingBalance);
    if (startingBalance === null) {
      toast.error("Enter a valid starting balance");
      return;
    }

    const accountPayload = { ...form, startingBalance };

    startTransition(async () => {
      try {
        if (editing) {
          const targetBalance = parseFloat(reconcileTarget);
          if (Number.isNaN(targetBalance)) {
            toast.error("Enter a valid target balance");
            return;
          }

          await updateAccount(editing.id, accountPayload);

          if (needsReconcile) {
            await reconcileAccountBalance({
              accountId: editing.id,
              targetBalance,
              date: new Date(reconcileDate),
              comment: reconcileNote || undefined,
            });
            toast.success("Account updated and balance reconciled");
          } else {
            toast.success("Account updated");
          }
        } else {
          await createAccount(accountPayload);
          toast.success("Account created");
        }
        setOpen(false);
        resetForm();
        window.location.reload();
      } catch {
        toast.error("Failed to save account");
      }
    });
  }

  const reconcileDelta =
    editing && reconcileTarget !== ""
      ? parseFloat(reconcileTarget) - Number(balanceInput(editing.balance))
      : null;
  // Display rounding alone must never create a balance adjustment.
  const needsReconcile = reconcileDelta != null && Math.abs(reconcileDelta) >= BALANCE_EPSILON;
  const reconcilePreview =
    editing && reconcileDelta != null && !Number.isNaN(reconcileDelta)
      ? needsReconcile
        ? reconcileDelta > 0
          ? `Will add +${formatMoney(reconcileDelta, editing.currency)} income`
          : `Will add -${formatMoney(Math.abs(reconcileDelta), editing.currency)} expense`
        : "Balance already matches target"
      : null;

  const visibleAccounts = accounts.filter((a) => !a.isHidden);
  const hiddenAccounts = accounts.filter((a) => a.isHidden);

  function applyAccountOrder(orderedIds: string[]) {
    const byId = new Map(accounts.map((account) => [account.id, account]));
    setAccounts(orderedIds.flatMap((id) => {
      const account = byId.get(id);
      return account ? [account] : [];
    }));
  }

  function renderAccountCard(account: Account, hidden = false) {
    return (
      <Card
        key={account.id}
        className={cn(
          "border-border/60 bg-surface",
          hidden && "border-dashed border-border/80 opacity-80",
        )}
      >
        <CardContent className="flex gap-2 p-5">
          <div
            className="min-w-0 flex-1 cursor-pointer space-y-2 rounded-lg transition-colors hover:bg-surface-elevated/50 active:bg-surface-elevated"
            role="button"
            tabIndex={0}
            onClick={() => openEdit(account)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openEdit(account);
              }
            }}
          >
            <EntityBadge
              icon={account.icon}
              color={account.color}
              size="field"
              fallback="wallet"
            >
              {account.name}
            </EntityBadge>
            <p className="text-xs text-muted-foreground">{account.currency}</p>
            <p className="mt-4 text-2xl font-semibold tabular-nums">
              <Balance>{formatMoney(account.balance, account.currency)}</Balance>
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {account.isDefault && (
                <span className="inline-block rounded bg-accent/10 px-2 py-0.5 text-xs text-accent">
                  Default
                </span>
              )}
              {hidden && (
                <span className="inline-block rounded bg-muted/20 px-2 py-0.5 text-xs text-muted-foreground">
                  Hidden
                </span>
              )}
            </div>
            {account.notes && (
              <p className="mt-2 text-xs text-muted-foreground">{account.notes}</p>
            )}
          </div>
          <EntityActionsSheet
            entityName={account.name}
            icon={account.icon}
            color={account.color}
            iconFallback="wallet"
            editLabel="Edit account"
            deleteLabel="Delete account"
            onEdit={() => openEdit(account)}
            onDelete={() => setPendingDelete({ id: account.id, name: account.name })}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="flex justify-end gap-2">
        <Button variant="outline" className="gap-2" onClick={() => setReorderOpen(true)}>
          <ArrowUpDown className="h-4 w-4" />
          Reorder
        </Button>
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="gap-2" onClick={resetForm}>
              <Plus className="h-4 w-4" />
              Add Account
            </Button>
          </DialogTrigger>
          <EditorDialog
            title={editing ? "Edit Account" : "New Account"}
            submitLabel={editing ? "Save changes" : "Create account"}
            pending={pending}
            onSubmit={handleSubmit}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="account-name">Name</Label>
                <Input
                  id="account-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Currency</Label>
                <PickerField
                  value={form.currency}
                  onValueChange={(v) => setForm({ ...form, currency: v })}
                  options={currencyOptions}
                  placeholder="Select currency"
                  title="Select currency"
                />
              </div>
            </div>
            <AppearanceField
              kind="account"
              icon={form.icon}
              color={form.color}
              onChange={(change) => setForm({ ...form, ...change })}
            />
            {editing && hidden ? (
              <div className="flex items-center justify-between text-sm">
                Balances hidden
                <BalanceToggle />
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="account-startingBalance">Starting Balance</Label>
                <AmountInput
                  id="account-startingBalance"
                  allowNegative
                  value={form.startingBalance}
                  onValueChange={(value) => setForm({ ...form, startingBalance: value })}
                />
              </div>
            )}
            {editing && !hidden && (
              <div className="space-y-3 rounded-xl bg-surface-elevated/60 p-4">
                <div>
                  <h3 className="text-sm font-medium">Reconcile balance</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Changing the target adds a one-time adjustment to your history.
                    Your starting balance and income/expense reports stay the same.
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Current balance</Label>
                    <p className="break-words text-lg font-semibold tabular-nums">
                      {formatMoney(editing.balance, editing.currency)}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="account-target">Target balance</Label>
                    <AmountInput
                      id="account-target"
                      fixedDecimals
                      className="font-semibold tabular-nums"
                      allowNegative
                      value={reconcileTarget}
                      onValueChange={setReconcileTarget}
                    />
                  </div>
                </div>
                {needsReconcile && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="account-date">Date</Label>
                      <Input
                        id="account-date"
                        type="date"
                        value={reconcileDate}
                        onChange={(e) => setReconcileDate(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="account-note">Note (optional)</Label>
                      <Input
                        id="account-note"
                        value={reconcileNote}
                        onChange={(e) => setReconcileNote(e.target.value)}
                        placeholder="e.g. Bank statement Mar 2026"
                      />
                    </div>
                  </div>
                )}
                {reconcilePreview && (
                  <p className="text-sm text-muted-foreground">{reconcilePreview}</p>
                )}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="account-notes">Notes</Label>
              <Input
                id="account-notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="account-default">Default account</Label>
              <Switch
                id="account-default"
                checked={form.isDefault}
                onCheckedChange={(v) => setForm({ ...form, isDefault: v })}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="account-hidden">Hidden</Label>
              <Switch
                id="account-hidden"
                checked={form.isHidden}
                onCheckedChange={(v) => setForm({ ...form, isHidden: v })}
              />
            </div>
          </EditorDialog>
        </Dialog>
      </div>

      <div className="space-y-6">
        {visibleAccounts.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleAccounts.map((account) => renderAccountCard(account))}
          </div>
        ) : hiddenAccounts.length > 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No visible accounts</p>
        ) : null}

        {hiddenAccounts.length > 0 && (
          <div className="space-y-3">
            <div>
              <h2 className="text-sm font-medium text-muted-foreground">Hidden accounts</h2>
              <p className="text-xs text-muted-foreground">
                Excluded from dashboard totals and account filters
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {hiddenAccounts.map((account) => renderAccountCard(account, true))}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete Account"
        description={
          pendingDelete
            ? `Delete account "${pendingDelete.name}"? Linked recurring payments will be deactivated.`
            : undefined
        }
        loading={deleting}
        onConfirm={() => {
          if (!pendingDelete) return;
          startDeleteTransition(async () => {
            await deleteAccount(pendingDelete.id);
            setAccounts(accounts.filter((a) => a.id !== pendingDelete.id));
            setPendingDelete(null);
            toast.success("Account deleted");
          });
        }}
      />

      <AccountsReorderSheet
        open={reorderOpen}
        onOpenChange={setReorderOpen}
        accounts={accounts}
        onReordered={applyAccountOrder}
      />
    </>
  );
}
