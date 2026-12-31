export const UNCATEGORIZED = "uncategorized";

export function getAddTransactionHref(
  pathname: string,
  searchParams: { get(name: string): string | null; toString(): string },
): string {
  const params = new URLSearchParams();
  if (pathname === "/transactions") {
    for (const key of ["type", "account", "category"]) {
      const value = searchParams.get(key);
      if (key === "type" && value === "net") continue;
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
  { period, account, from, to, unit }: {
    period: string;
    unit?: string;
    account?: string;
    from?: string;
    to?: string;
  },
): string {
  const params = new URLSearchParams({ category, type: "expense", period });
  if (account) params.set("account", account);
  if (period === "custom") {
    if (unit) params.set("unit", unit);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
  }
  return `/transactions?${params}`;
}

export function getSummaryLinks(filters: {
  unit?: string;
  period: string;
  account?: string;
  from?: string;
  to?: string;
  search?: string;
  sort?: string;
  perPage?: string;
  category?: string;
  categoryType?: string;
}) {
  const params = new URLSearchParams({ period: filters.period });
  for (const key of ["account", "search", "sort", "perPage"] as const) {
    const value = filters[key];
    if (value) params.set(key, value);
  }
  if (filters.period === "custom") {
    if (filters.unit) params.set("unit", filters.unit);
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);
  }
  function href(type: "income" | "expense" | "net") {
    const query = new URLSearchParams(params);
    query.set("type", type);
    if (filters.category && (type === "net" || filters.categoryType?.toLowerCase() === type)) {
      query.set("category", filters.category);
    }
    return `/transactions?${query}`;
  }
  return { income: href("income"), expense: href("expense"), net: href("net") };
}
