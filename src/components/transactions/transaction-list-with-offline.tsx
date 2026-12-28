"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { OFFLINE_QUEUE_CHANGED_EVENT } from "@/lib/offline-db";
import { getPendingTransactionRows, type PendingFilters } from "@/lib/offline-data";
import {
  TransactionList,
  type TransactionRow,
} from "@/components/transactions/transaction-list";

type TransactionListWithOfflineProps = {
  transactions: TransactionRow[];
  filters: PendingFilters;
  currency: string;
  showYear?: boolean;
};

export function TransactionListWithOffline({
  transactions,
  filters,
  currency,
  showYear,
}: TransactionListWithOfflineProps) {
  const [pendingRows, setPendingRows] = useState<TransactionRow[]>([]);

  const loadPending = useCallback(async () => {
    const rows = await getPendingTransactionRows(filters);
    setPendingRows(rows);
  }, [filters]);

  useEffect(() => {
    const refresh = () => {
      void loadPending();
    };
    const timer = window.setTimeout(refresh, 0);
    window.addEventListener(OFFLINE_QUEUE_CHANGED_EVENT, refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(OFFLINE_QUEUE_CHANGED_EVENT, refresh);
    };
  }, [loadPending]);

  const mergedTransactions = useMemo(() => {
    const serverIds = new Set(transactions.map((tx) => tx.id));
    const uniquePending = pendingRows.filter((tx) => !serverIds.has(tx.id));
    return [...uniquePending, ...transactions].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  }, [transactions, pendingRows]);

  return (
    <TransactionList
      transactions={mergedTransactions}
      currency={currency}
      showYear={showYear}
    />
  );
}
