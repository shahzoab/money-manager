import { loadTransactionDefaults } from "@/lib/data-loaders";
import { notFound } from "next/navigation";
import { getTransaction } from "@/actions/transactions";
import { requireSession } from "@/lib/auth-server";
import { AddTransactionForm } from "@/components/transactions/add-transaction-form";
import { TransactionPageHeader } from "@/components/transactions/transaction-page-header";
import { TransactionPageShell } from "@/components/transactions/transaction-page-shell";
import { getTransactionHref, getTransactionsReturnHref } from "@/lib/transaction-navigation";

export default async function NewTransactionPage({
  searchParams,
}: {
  searchParams: Promise<{ duplicate?: string | string[]; returnTo?: string | string[] }>;
}) {
  const { user } = await requireSession();
  const params = await searchParams;
  const returnTo = getTransactionsReturnHref(params.returnTo);
  let draft;
  if (params.duplicate !== undefined) {
    if (typeof params.duplicate !== "string" || !params.duplicate) notFound();
    const source = await getTransaction(params.duplicate).catch(() => notFound());
    if (source.isReconciliation) notFound();
    draft = {
      type: source.type,
      amount: String(source.amount),
      toAmount: source.toAmount == null ? "" : String(source.toAmount),
      categoryId: source.categoryId ?? "",
      fromAccountId: source.fromAccountId ?? "",
      toAccountId: source.toAccountId ?? "",
      comment: source.comment ?? "",
      tagIds: source.tags.map(({ tag }) => tag.id),
    };
  }
  const backHref = typeof params.duplicate === "string"
    ? getTransactionHref(params.duplicate, returnTo)
    : returnTo;
  return (
    <TransactionPageShell>
      <TransactionPageHeader
        title={draft ? "Duplicate transaction" : "Add Transaction"}
        subtitle={draft ? "Review the details before saving your copy." : "Record income, expense, or transfer"}
        backLabel={draft ? "Details" : "Transactions"}
        backHref={backHref}
      />
      <AddTransactionForm
        key={backHref}
        userId={user.id}
        defaults={draft ? undefined : await loadTransactionDefaults(user.id)}
        draft={draft}
        cancelHref={backHref}
      />
    </TransactionPageShell>
  );
}
