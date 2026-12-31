import assert from "node:assert/strict";
import test from "node:test";
import { resolveTransactionDefaults, type TransactionDefaults } from "../src/lib/transaction-defaults";

const accounts = [
  { id: "bank", isDefault: false, isHidden: false },
  { id: "cash", isDefault: true, isHidden: false },
  { id: "old", isDefault: false, isHidden: true },
];
const categories = [
  { id: "food", type: "EXPENSE" },
  { id: "rent", type: "EXPENSE" },
  { id: "salary", type: "INCOME" },
];
const defaults: TransactionDefaults = {
  useLastAccount: true,
  useLastCategory: true,
  defaultExpenseCategoryId: "food",
  defaultIncomeCategoryId: "salary",
  recent: {
    EXPENSE: { fromAccountId: "bank", categoryId: "rent" },
    TRANSFER: { fromAccountId: "bank", toAccountId: "cash" },
  },
};

test("each last-used switch independently overrides its default", () => {
  for (const useLastAccount of [true, false]) {
    for (const useLastCategory of [true, false]) {
      const result = resolveTransactionDefaults("EXPENSE", accounts, categories, {
        ...defaults, useLastAccount, useLastCategory,
      });
      assert.equal(result.fromAccountId, useLastAccount ? "bank" : "cash");
      assert.equal(result.categoryId, useLastCategory ? "rent" : "food");
    }
  }
});

test("explicit filters take priority over recent selections", () => {
  const result = resolveTransactionDefaults("EXPENSE", accounts, categories, defaults, {
    categoryId: "food", fromAccountId: "cash",
  });
  assert.equal(result.categoryId, "food");
  assert.equal(result.fromAccountId, "cash");
});

test("income and transfer use their own accounts and applicable categories", () => {
  const income = resolveTransactionDefaults("INCOME", accounts, categories, defaults);
  assert.equal(income.categoryId, "salary");
  assert.equal(income.toAccountId, "cash");
  assert.deepEqual(resolveTransactionDefaults("TRANSFER", accounts, categories, defaults), {
    fromAccountId: "bank", toAccountId: "cash", categoryId: "",
  });
});

test("stale or incompatible choices fall back to available defaults", () => {
  const result = resolveTransactionDefaults("INCOME", accounts, categories, {
    ...defaults, recent: { INCOME: { toAccountId: "old", categoryId: "food" } },
  });
  assert.equal(result.categoryId, "salary");
  assert.equal(result.toAccountId, "cash");
  assert.equal(resolveTransactionDefaults("EXPENSE", accounts, [], defaults).categoryId, "");
  assert.equal(resolveTransactionDefaults("EXPENSE", accounts, categories).categoryId, "");
});
