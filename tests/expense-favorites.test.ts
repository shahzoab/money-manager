import assert from "node:assert/strict";
import test from "node:test";
import { parseFavorites, resolveFavorite } from "../src/lib/expense-favorites";

const favorite = {
  name: "Coffee",
  accountId: "cash",
  currency: "PKR",
  amount: "500.50",
  categoryId: "food",
  comment: "Coffee",
};
const cash = { id: "cash", currency: "PKR", isHidden: false, name: "Cash" };
const food = { id: "food", name: "Food", icon: "coffee", color: "#123456" };

test("favorites keep fixed or editable amounts without receipts or dates", () => {
  const variable = { ...favorite, amount: "" };
  assert.deepEqual(
    parseFavorites(
      JSON.stringify([
        { ...favorite, date: "2026-01-01", photoUrl: "private" },
        variable,
      ]),
    ),
    [favorite, variable],
  );
});

test("invalid persisted entries cannot break the form or supply invalid amounts", () => {
  assert.deepEqual(parseFavorites(null), []);
  assert.deepEqual(parseFavorites("{"), []);
  assert.deepEqual(
    parseFavorites(
      JSON.stringify([
        null,
        {},
        ...["-1", "0", "1.234", "NaN"].map((amount) => ({
          ...favorite,
          amount,
        })),
        favorite,
      ]),
    ),
    [favorite],
  );
});

test("missing or changed references never silently redirect an expense", () => {
  assert.equal(resolveFavorite(favorite, [], [food]), null);
  assert.equal(resolveFavorite(favorite, [cash], []), null);
  assert.equal(
    resolveFavorite(favorite, [{ ...cash, isHidden: true }], [food]),
    null,
  );
  assert.equal(
    resolveFavorite(favorite, [{ ...cash, currency: "USD" }], [food]),
    null,
  );
  assert.deepEqual(resolveFavorite(favorite, [cash], [food]), {
    account: cash,
    category: food,
  });
  assert.equal(
    resolveFavorite({ ...favorite, categoryId: "" }, [cash], [])?.account,
    cash,
  );
});
