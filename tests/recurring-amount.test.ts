import assert from "node:assert/strict";
import test from "node:test";
import { recurringAmountForStorage, recurringAmountFromStorage } from "../src/lib/recurring-amount";
import { serializeRecurringPayment } from "../src/lib/serialize";

test("notify-only reminders round-trip without displaying a zero amount", () => {
  const date = new Date();
  for (const input of [undefined, null]) {
    const amount = recurringAmountForStorage(input, false);
    const payment = serializeRecurringPayment({
      amount: String(amount),
      nextDueDate: date,
      reminderAt: null,
      createdAt: date,
      updatedAt: date,
    });
    assert.equal(payment.amount, null);
    assert.throws(() => recurringAmountForStorage(payment.amount, true));
  }
});

test("automatic payments require an amount and both modes reject invalid amounts", () => {
  assert.throws(() => recurringAmountForStorage(undefined, true));
  for (const automatic of [true, false]) {
    for (const amount of [0, -1, NaN, Infinity]) {
      assert.throws(() => recurringAmountForStorage(amount, automatic));
    }
    assert.equal(recurringAmountFromStorage(recurringAmountForStorage(15.6, automatic)), 15.6);
  }
});
