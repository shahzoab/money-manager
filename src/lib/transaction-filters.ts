import { TransactionType } from "@/generated/prisma/client";

export type TransactionTypeFilter = TransactionType | "NET";

export function parseTransactionTypeParam(
  value?: string,
): TransactionTypeFilter | undefined {
  if (!value || value === "all") return undefined;

  const map: Record<string, TransactionTypeFilter> = {
    net: "NET",
    expense: TransactionType.EXPENSE,
    income: TransactionType.INCOME,
    transfer: TransactionType.TRANSFER,
  };

  return map[value.toLowerCase()];
}
