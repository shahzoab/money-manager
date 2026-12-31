"use client";

import { Balance, BalanceToggle } from "@/components/balance-visibility";
import { useEffect, useState } from "react";
import { OfflineQueuePanel } from "@/components/offline/offline-queue-panel";
import { AppLockProvider } from "@/components/security/app-lock";
import { AddTransactionForm } from "@/components/transactions/add-transaction-form";
import { Button } from "@/components/ui/button";
import { formatAmount, formatMoney } from "@/lib/currency-format";
import { getOfflineSnapshot } from "@/lib/offline-data";

type Snapshot = Awaited<ReturnType<typeof getOfflineSnapshot>>;

export default function OfflinePage() {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    // The worker serves this document at the originally requested URL.
    const isForm = window.location.pathname === "/transactions/new";
    getOfflineSnapshot().then((data) => {
      setAdding(isForm);
      setSnapshot(data);
    }).catch(() => setSnapshot(null));

    // Return through the authenticated layout to sync. Preserve unfinished forms.
    if (isForm) return;
    let retry: number;
    function reconnect() {
      window.clearTimeout(retry);
      // The browser can report connectivity before the worker has network access.
      retry = window.setTimeout(() => {
        if (navigator.onLine) window.location.reload();
      }, 1000);
    }
    window.addEventListener("online", reconnect);
    return () => {
      window.clearTimeout(retry);
      window.removeEventListener("online", reconnect);
    };
  }, []);

  if (snapshot === undefined) return <p className="p-6">Opening offline data…</p>;
  if (!snapshot) {
    return (
      <main className="mx-auto max-w-lg space-y-4 p-6">
        <h1 className="text-xl font-semibold">Money Manager is offline</h1>
        <p>Connect and sign in to make your data available on this device.</p>
        <Button onClick={() => window.location.assign("/dashboard")}>Try again</Button>
      </main>
    );
  }

  const { accounts, categories, transactions, pinHash, lastSync } = snapshot;
  return (
    <AppLockProvider enabled={!!pinHash} pinHash={pinHash}>
      <main className="mx-auto max-w-lg space-y-6 px-4 pt-6 pb-28">
        <header>
          <div className="float-right"><BalanceToggle /></div>
          <h1 className="text-xl font-semibold">{adding ? "Add Transaction" : "Money Manager"}</h1>
          <p className="text-sm text-muted-foreground">
            Offline · Last updated {lastSync.toLocaleString()}
          </p>
        </header>
        {adding ? <AddTransactionForm offline userId={snapshot.userId} defaults={snapshot.defaults} /> : (
          <>
            <Button className="w-full" onClick={() => window.location.assign("/transactions/new")}>
              Add Transaction
            </Button>
            <OfflineQueuePanel />
            <section className="space-y-3">
              <h2 className="font-semibold">Last synced balances</h2>
              {accounts.map((account) => (
                <div key={account.id} className="flex justify-between gap-4">
                  <span>{account.name}</span>
                  <span><Balance>{formatMoney(account.balance, account.currency)}</Balance></span>
                </div>
              ))}
            </section>
            <section className="space-y-3">
              <h2 className="font-semibold">Recent transactions</h2>
              {transactions.length === 0 && <p>No recent transactions saved on this device.</p>}
              {transactions.map((tx) => {
                const account = accounts.find((a) => a.id === (tx.fromAccountId ?? tx.toAccountId));
                const category = categories.find((c) => c.id === tx.categoryId);
                return (
                  <div key={tx.id} className="flex justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate">{tx.comment || category?.name || tx.type}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(tx.date).toLocaleDateString()} · {tx.type}
                      </p>
                    </div>
                    <span>{account ? formatMoney(tx.amount, account.currency) : formatAmount(tx.amount)}</span>
                  </div>
                );
              })}
            </section>
            <Button variant="outline" onClick={() => window.location.assign("/dashboard")}>
              Retry connection
            </Button>
          </>
        )}
      </main>
    </AppLockProvider>
  );
}
