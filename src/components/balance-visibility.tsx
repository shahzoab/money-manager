"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";

const key = "money-manager:hide-balances";
let fallback: boolean | undefined;

function readHidden() {
  if (fallback !== undefined) return fallback;
  try {
    return localStorage.getItem(key) === "true";
  } catch {
    return false;
  }
}

function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(key, update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(key, update);
  };
}

function setHidden(hidden: boolean) {
  try {
    localStorage.setItem(key, String(hidden));
    fallback = undefined;
  } catch {
    // Storage may be disabled or full. Keep the toggle usable in this tab.
    fallback = hidden;
  }
  window.dispatchEvent(new Event(key));
}

export function useBalancesHidden() {
  // Mask server-rendered amounts until the device preference is available.
  return useSyncExternalStore(subscribe, readHidden, () => true);
}

export function Balance({ children }: { children: ReactNode }) {
  return useBalancesHidden() ? (
    <span className="tracking-wider text-muted-foreground">
      <span aria-hidden="true">••••••</span>
      <span className="sr-only">Amount hidden</span>
    </span>
  ) : children;
}

export function BalanceToggle() {
  const hidden = useBalancesHidden();
  const label = hidden ? "Show balances" : "Hide balances";
  const Icon = hidden ? EyeOff : Eye;
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      className="shrink-0 rounded-full text-muted-foreground"
      onClick={() => setHidden(!hidden)}
    >
      <Icon className="size-[18px]" />
    </Button>
  );
}
