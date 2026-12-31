import type { TransactionType } from "@/generated/prisma/enums";

type Selection = {
  categoryId?: string | null;
  fromAccountId?: string | null;
  toAccountId?: string | null;
};

export type TransactionDefaults = {
  useLastAccount: boolean;
  useLastCategory: boolean;
  defaultExpenseCategoryId: string | null;
  defaultIncomeCategoryId: string | null;
  recent: Partial<Record<TransactionType, Selection>>;
};

export function resolveTransactionDefaults(
  type: TransactionType,
  accounts: { id: string; isDefault: boolean; isHidden: boolean }[],
  categories: { id: string; type: string }[],
  defaults?: TransactionDefaults,
  initial?: Selection,
) {
  const recent = defaults?.recent[type];
  const visible = accounts.filter((a) => !a.isHidden);
  const fallback = (visible.find((a) => a.isDefault) ?? visible[0])?.id ?? "";
  function account(field: "fromAccountId" | "toAccountId") {
    const explicit = initial?.[field];
    if (explicit && accounts.some((a) => a.id === explicit)) return explicit;
    const last = defaults?.useLastAccount && recent?.[field];
    return visible.find((a) => a.id === last)?.id ?? fallback;
  }

  const preferred = type === "INCOME"
    ? defaults?.defaultIncomeCategoryId
    : defaults?.defaultExpenseCategoryId;
  const categoryId = type === "TRANSFER" ? "" : [
    initial?.categoryId,
    defaults?.useLastCategory && recent?.categoryId,
    preferred,
  ].find((id) => categories.some((c) => c.type === type && c.id === id)) || "";

  const fromAccountId = account("fromAccountId");
  const toAccountId = account("toAccountId");
  return { categoryId, fromAccountId, toAccountId };
}
