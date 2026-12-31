"use client";

import { forwardRef, type ComponentPropsWithoutRef } from "react";
import { NumericFormat } from "react-number-format";
import { Input } from "@/components/ui/input";

type AmountInputProps = Omit<
  ComponentPropsWithoutRef<typeof Input>,
  "type" | "value" | "onChange" | "defaultValue" | "inputMode"
> & {
  value: string;
  onValueChange: (value: string) => void;
  allowNegative?: boolean;
  fixedDecimals?: boolean;
  prominent?: boolean;
};

export const AmountInput = forwardRef<HTMLInputElement, AmountInputProps>(
  ({ value, onValueChange, allowNegative = false, prominent = false, fixedDecimals, ...props }, ref) => (
    <NumericFormat
      {...props}
      value={value}
      customInput={Input}
      style={
        prominent && value.length > 9
          ? { fontSize: `clamp(1rem, calc((100cqi - 2rem) / ${value.length * 0.74}), 3rem)` }
          : props.style
      }
      getInputRef={ref}
      inputMode="decimal"
      thousandSeparator=","
      decimalSeparator="."
      decimalScale={fixedDecimals ? 2 : undefined}
      fixedDecimalScale={fixedDecimals}
      pattern="-?[0-9,]*[.]?[0-9]{0,2}"
      title="Enter an amount with up to two decimal places"
      allowNegative={allowNegative}
      valueIsNumericString
      onValueChange={({ value }, source) => {
        // Ignore formatting triggered by a prefill or exchange-rate update.
        if (source.source === "event") onValueChange(value);
      }}
    />
  ),
);
AmountInput.displayName = "AmountInput";
