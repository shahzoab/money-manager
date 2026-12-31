"use client";

import type { TransactionDefaults } from "@/lib/transaction-defaults";
import { Suspense, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { TransactionType } from "@/generated/prisma/enums";
import { createTransaction } from "@/actions/transactions";
import { TransactionForm, type TransactionFormValues } from "@/components/transactions/transaction-form";
import { queuePendingTransaction } from "@/lib/offline-data";
import { toast } from "sonner";
import { getTransactionHref, getTransactionsReturnHref } from "@/lib/transaction-navigation";

function parseTypeParam(value: string | null): TransactionType | undefined {
  const map: Record<string, TransactionType> = {
    expense: TransactionType.EXPENSE,
    income: TransactionType.INCOME,
    transfer: TransactionType.TRANSFER,
  };
  if (!value) return undefined;
  return map[value.toLowerCase()];
}

type AddFormProps = {
  defaults?: TransactionDefaults;
  offline?: boolean;
  userId: string;
  draft?: Omit<TransactionFormValues, "date" | "photoUrl"> & { tagIds: string[] };
  cancelHref?: string;
};

function AddTransactionFormInner({ defaults, offline, userId, draft, cancelHref }: AddFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const returnTo = getTransactionsReturnHref(searchParams.get("returnTo") ?? undefined);

  if (offline && searchParams.has("duplicate")) {
    return <p>Reconnect to load the original transaction and try again.</p>;
  }

  const defaultType = parseTypeParam(searchParams.get("type"));
  const accountId = searchParams.get("account");
  const categoryId = searchParams.get("category");
  const selectedAccountId = accountId && accountId !== "all" ? accountId : undefined;

  return (
    <TransactionForm
      mode={draft ? "duplicate" : "create"}
      defaults={defaults}
      favoriteUserId={userId}
      submitLabel={draft ? "Save copy" : "Save Transaction"}
      pending={pending}
      autoFocusAmount={!draft}
      cancelHref={cancelHref ?? returnTo}
      initialValues={draft ?? {
        type: defaultType,
        categoryId: categoryId && categoryId !== "all" ? categoryId : undefined,
        fromAccountId: selectedAccountId,
        toAccountId: defaultType === TransactionType.TRANSFER ? undefined : selectedAccountId,
      }}
      onSubmit={(values) => {
        const data = { ...values, tagIds: draft?.tagIds };
        startTransition(async () => {
          if (offline || !navigator.onLine) {
            try {
              await queuePendingTransaction(data);
              toast.success("Saved offline — will sync when connected");
              window.location.assign(returnTo);
            } catch {
              toast.error("Failed to save transaction offline");
            }
            return;
          }

          try {
            const result = await createTransaction(data);
            toast.success("Transaction added");
            router.push(getTransactionHref(result.id, returnTo));
          } catch {
            toast.error("Failed to add transaction");
          }
        });
      }}
    />
  );
}

export function AddTransactionForm(props: AddFormProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6 animate-pulse">
          <div className="h-11 rounded-lg bg-surface-elevated" />
          <div className="h-32 rounded-2xl bg-surface-elevated" />
          <div className="space-y-3">
            <div className="h-4 w-16 rounded bg-surface-elevated" />
            <div className="h-10 rounded-lg bg-surface-elevated" />
            <div className="h-10 rounded-lg bg-surface-elevated" />
          </div>
        </div>
      }
    >
      <AddTransactionFormInner {...props} />
    </Suspense>
  );
}
