export const UNCATEGORIZED = "uncategorized";

export function getAddTransactionHref(
  pathname: string,
  searchParams: { get(name: string): string | null; toString(): string },
): string {
  const params = new URLSearchParams();
  if (pathname === "/transactions") {
    for (const key of ["type", "account", "category"]) {
      const value = searchParams.get(key);
      if (key === "category" && value === UNCATEGORIZED) continue;
      if (value && value !== "all") params.set(key, value);
    }
    const query = searchParams.toString();
    if (query) params.set("returnTo", `/transactions?${query}`);
  }
  const query = params.toString();
  return `/transactions/new${query ? `?${query}` : ""}`;
}

export function getTransactionsReturnHref(value?: string | string[]): string {
  if (typeof value === "string" && /^\/transactions(?:\?|$)/.test(value)) {
    return value;
  }
  return "/transactions";
}

export function getTransactionHref(
  id: string,
  returnTo = "/transactions",
  edit = false,
): string {
  const path = `/transactions/${encodeURIComponent(id)}${edit ? "/edit" : ""}`;
  const returnHref = getTransactionsReturnHref(returnTo);
  return returnHref === "/transactions"
    ? path
    : `${path}?${new URLSearchParams({ returnTo: returnHref })}`;
}

export function getDuplicateTransactionHref(id: string, returnTo?: string): string {
  const params = new URLSearchParams({ duplicate: id });
  const list = getTransactionsReturnHref(returnTo);
  if (list !== "/transactions") params.set("returnTo", list);
  return `/transactions/new?${params}`;
}

export function getReportCategoryHref(
  category: string,
  { period, account, from, to }: {
    period: string;
    account?: string;
    from?: string;
    to?: string;
  },
): string {
  const params = new URLSearchParams({ category, type: "expense", period });
  if (account) params.set("account", account);
  if (period === "custom") {
    if (from) params.set("from", from);
    if (to) params.set("to", to);
  }
  return `/transactions?${params}`;
}
