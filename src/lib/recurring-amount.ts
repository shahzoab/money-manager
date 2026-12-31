// The required Decimal column reserves zero for reminders without an amount.
export function recurringAmountForStorage(
  amount: number | null | undefined,
  autoCreate: boolean,
): number {
  if (amount == null && !autoCreate) return 0;
  if (amount == null || !Number.isFinite(amount) || amount <= 0) {
    throw new Error("Enter a positive amount");
  }
  return amount;
}

export function recurringAmountFromStorage(amount: number): number | null {
  return amount === 0 ? null : amount;
}
