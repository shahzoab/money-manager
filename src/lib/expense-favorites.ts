import { z } from "zod";

export const expenseFavoriteSchema = z.object({
  name: z.string().trim().min(1).max(32),
  accountId: z.string().min(1),
  currency: z.string().length(3),
  categoryId: z.string(),
  comment: z.string(),
  amount: z
    .string()
    .refine(
      (s) =>
        !s ||
        (/^\d+(\.\d{1,2})?$/.test(s) &&
          Number.isFinite(Number(s)) &&
          Number(s) > 0),
    ),
});

export type ExpenseFavorite = z.infer<typeof expenseFavoriteSchema>;

export function parseFavorites(raw: string | null): ExpenseFavorite[] {
  if (!raw) return [];
  try {
    const items = JSON.parse(raw);
    if (!Array.isArray(items)) return [];
    return items.flatMap((item) => {
      const result = expenseFavoriteSchema.safeParse(item);
      return result.success ? [result.data] : [];
    });
  } catch {
    return [];
  }
}

export function resolveFavorite(
  favorite: ExpenseFavorite,
  accounts: { id: string; currency: string; isHidden: boolean; name: string }[],
  categories: { id: string; icon: string; color: string; name: string }[],
) {
  const account = accounts.find(
    (a) =>
      a.id === favorite.accountId &&
      !a.isHidden &&
      a.currency === favorite.currency,
  );
  const category = categories.find((c) => c.id === favorite.categoryId);
  if (!account || (favorite.categoryId && !category)) return null;
  return { account, category };
}
