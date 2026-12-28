"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border bg-surface text-foreground transition-colors hover:bg-surface-elevated"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <span className="dark:hidden">
        <Moon size={18} />
        <span className="sr-only">Switch to dark mode</span>
      </span>
      <span className="hidden dark:block">
        <Sun size={18} />
        <span className="sr-only">Switch to light mode</span>
      </span>
    </button>
  );
}
