import assert from "node:assert/strict";
import test from "node:test";
import {
  getAddTransactionHref,
  getDuplicateTransactionHref,
  getReportCategoryHref,
  getSummaryLinks,
  getTransactionHref,
  getTransactionsReturnHref,
} from "../src/lib/transaction-navigation";

test("adding a transaction carries the full filtered list URL through its details", () => {
  const filters = new URLSearchParams({
    account: "bank",
    category: "food",
    type: "expense",
    period: "custom",
    from: "2026-10-01",
    to: "2026-10-30",
    search: "Lunch & coffee",
    sort: "amount",
    page: "2",
    perPage: "25",
  });
  const returnTo = `/transactions?${filters}`;
  const addUrl = new URL(getAddTransactionHref("/transactions", filters), "http://localhost");
  assert.equal(addUrl.searchParams.get("account"), "bank");
  assert.equal(addUrl.searchParams.get("category"), "food");
  assert.equal(addUrl.searchParams.get("type"), "expense");
  assert.equal(addUrl.searchParams.get("returnTo"), returnTo);

  const detailUrl = new URL(
    getTransactionHref("new-id", getTransactionsReturnHref(addUrl.searchParams.get("returnTo")!)),
    "http://localhost",
  );
  assert.equal(detailUrl.pathname, "/transactions/new-id");
  assert.equal(getTransactionsReturnHref(detailUrl.searchParams.get("returnTo")!), returnTo);
});

test("unfiltered and other pages keep the default Add destination", () => {
  assert.equal(getAddTransactionHref("/transactions", new URLSearchParams()), "/transactions/new");
  assert.equal(getAddTransactionHref("/dashboard", new URLSearchParams("account=bank")), "/transactions/new");
});

test("return destinations are restricted to the transactions list", () => {
  for (const value of ["https://example.com", "//example.com", "/transactions/new", "/transactions/123"]) {
    assert.equal(getTransactionsReturnHref(value), "/transactions");
    assert.equal(getTransactionHref("new-id", value), "/transactions/new-id");
  }
});

test("duplicate encodes the source separately from the original list filters", () => {
  const list = "/transactions?category=food&search=Lunch+%26+coffee";
  const url = new URL(getDuplicateTransactionHref("a&b", list), "https://example.com");
  assert.equal(url.pathname, "/transactions/new");
  assert.deepEqual(Object.fromEntries(url.searchParams), { duplicate: "a&b", returnTo: list });
  assert.equal(getDuplicateTransactionHref("123", "//example.com"), "/transactions/new?duplicate=123");
});

test("report links keep the account and custom dates through transaction details", () => {
  const filters = { account: "cash & bank", period: "custom", from: "2026-11-01", to: "2026-11-15" };
  const href = getReportCategoryHref("food+drink", filters);
  const url = new URL(href, "https://example.com");
  assert.equal(url.pathname, "/transactions");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    ...filters, category: "food+drink", type: "expense",
  });
  const detail = new URL(getTransactionHref("id", href), url);
  assert.equal(detail.searchParams.get("returnTo"), href);
});

test("all-time reports omit stale custom dates and leave all accounts selected", () => {
  const href = getReportCategoryHref("food", { period: "all", from: "2026-11-01" });
  assert.equal(href, "/transactions?category=food&type=expense&period=all");
});

test("uncategorized drill-down never prefills a synthetic category ID", () => {
  const url = new URL(getReportCategoryHref("uncategorized", { period: "month" }), "https://example.com");
  const add = new URL(getAddTransactionHref(url.pathname, url.searchParams), url);
  assert.equal(add.searchParams.has("category"), false);
  assert.equal(add.searchParams.get("returnTo"), url.pathname + url.search);
});

test("summary cards switch types and retain the selected account and date range", () => {
  const filters = {
    period: "custom", from: "2026-01-01", to: "2026-01-31",
    account: "cash & bank", search: "Lunch + tea", sort: "amount", perPage: "25",
  };
  const links = getSummaryLinks({ ...filters, category: "food", categoryType: "EXPENSE" });
  for (const type of ["income", "expense", "net"] as const) {
    const url = new URL(links[type], "https://example.com");
    assert.equal(url.pathname, "/transactions");
    assert.deepEqual(Object.fromEntries(url.searchParams), {
      ...filters, type, ...(type === "income" ? {} : { category: "food" }),
    });
  }
});

test("net is a list filter only and survives returning from Add", () => {
  const href = getSummaryLinks({ period: "year", from: "2026-01-01" }).net;
  const url = new URL(href, "https://example.com");
  assert.deepEqual(Object.fromEntries(url.searchParams), { period: "year", type: "net" });
  const add = new URL(getAddTransactionHref(url.pathname, url.searchParams), url);
  assert.equal(add.searchParams.has("type"), false);
  assert.equal(add.searchParams.get("returnTo"), href);
});
