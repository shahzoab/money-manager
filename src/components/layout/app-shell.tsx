"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  BarChart3,
  Repeat,
  Tags,
  Settings,
  Plus,
  Menu,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Brand } from "@/components/brand";
import { cn } from "@/lib/utils";
import { mobileNavLinkClass } from "@/lib/form-field-styles";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { PwaInstallPrompt } from "@/components/pwa/install-prompt";
import { formatAmount, wholeNumberFormat } from "@/lib/currency-format";
import { getAddTransactionHref } from "@/lib/transaction-navigation";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/accounts", label: "Accounts", icon: Wallet },
  { href: "/charts", label: "Reports", icon: BarChart3 },
  { href: "/recurring", label: "Recurring", icon: Repeat },
  { href: "/categories", label: "Categories", icon: Tags },
  { href: "/settings", label: "Settings", icon: Settings },
];

function NavLinks({
  pathname,
  onNavigate,
  mobile = false,
}: {
  pathname: string;
  onNavigate?: () => void;
  mobile?: boolean;
}) {
  return (
    <>
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 transition-colors",
              mobile
                ? mobileNavLinkClass
                : "rounded-xl px-4 py-3 text-sm font-medium",
              !mobile && "text-[#c0d5cd] hover:bg-white/10 hover:text-white",
              !mobile &&
                active &&
                "bg-[#d5f1de] text-[#133f34] hover:bg-[#c7ead3] hover:text-[#133f34]",
              mobile &&
                (active
                  ? "bg-accent/10 text-accent"
                  : "text-muted-foreground hover:bg-surface-elevated hover:text-foreground"),
            )}
          >
            <Icon className={mobile ? "h-5 w-5" : "size-[18px]"} />
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

function isTransactionFormPage(pathname: string) {
  if (pathname === "/transactions/new") return true;
  return /^\/transactions\/[^/]+\/edit$/.test(pathname);
}

export function AppShell({
  children,
  totalBalance,
}: {
  children: React.ReactNode;
  totalBalance?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const addTransactionHref = getAddTransactionHref(pathname, searchParams);
  const [navOpen, setNavOpen] = useState(false);

  const isForm = isTransactionFormPage(pathname);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.key === "n" || e.key === "N") && !e.metaKey && !e.ctrlKey) {
        const tag = (e.target as HTMLElement).tagName;
        if (tag !== "INPUT" && tag !== "TEXTAREA") {
          if (!isTransactionFormPage(pathname)) {
            router.push(addTransactionHref);
          }
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [pathname, router, addTransactionHref]);

  return (
    <div className="flex min-h-dvh min-w-0 overflow-x-clip bg-background">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col overflow-y-auto bg-[#103d33] text-white lg:flex dark:bg-[#0b211c]">
        <div className="flex h-20 shrink-0 items-center px-6">
          <Link href="/dashboard" className="text-lg font-bold tracking-tight">
            <Brand />
          </Link>
        </div>
        <nav className="space-y-1 p-4">
          <NavLinks pathname={pathname} />
        </nav>
        <div
          aria-hidden
          className="mt-auto h-[32vh] max-h-72 shrink bg-[url('/lake.webp')] bg-cover bg-center opacity-55 [mask-image:linear-gradient(transparent,black)]"
        />
      </aside>

      <Sheet open={navOpen} onOpenChange={setNavOpen}>
        <SheetContent
          side="left"
          aria-describedby={undefined}
          className="w-72 overflow-y-auto px-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
          showClose={false}
        >
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <div className="flex h-16 items-center justify-between border-b border-border px-6">
            <Link
              href="/dashboard"
              className="text-lg font-bold tracking-tight"
              onClick={() => setNavOpen(false)}
            >
              <Brand />
            </Link>
            <SheetClose className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-accent">
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </SheetClose>
          </div>
          <nav className="flex-1 space-y-2 p-4">
            <NavLinks
              pathname={pathname}
              onNavigate={() => setNavOpen(false)}
              mobile
            />
          </nav>
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex min-h-[calc(4rem+env(safe-area-inset-top))] items-center justify-between gap-2 border-b bg-surface px-3 pt-[env(safe-area-inset-top)] lg:min-h-20 lg:px-8">
          <div className="flex items-center gap-2 lg:hidden">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setNavOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="size-5" />
            </Button>
          </div>
          {totalBalance !== undefined && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-muted-foreground">
                Total balance
              </p>
              <p className="truncate text-lg font-semibold tracking-tight tabular-nums lg:text-xl">
                {formatAmount(totalBalance, wholeNumberFormat)}
              </p>
            </div>
          )}
          <div className="flex items-center gap-2 lg:gap-4">
            <ThemeToggle />
            {!isForm && (
              <Button
                className="hidden gap-1 rounded-xl lg:inline-flex"
                asChild
              >
                <Link href={addTransactionHref}>
                  <Plus className="size-4" />
                  Add transaction
                </Link>
              </Button>
            )}
          </div>
        </header>

        <main
          className={cn(
            "min-w-0 flex-1 p-4 pb-8 lg:p-8",
            !isForm && "max-lg:pb-[calc(6rem+env(safe-area-inset-bottom))]",
          )}
        >
          {!isForm && (
            <div className="mb-4 empty:hidden lg:hidden">
              <PwaInstallPrompt />
            </div>
          )}
          <div className="mx-auto max-w-[1500px]">{children}</div>
        </main>

        {!isForm && (
          <Button
            asChild
            className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 z-30 h-14 -translate-x-1/2 rounded-full px-8 shadow-lg lg:hidden"
          >
            <Link href={addTransactionHref} aria-label="Add transaction">
              <Plus className="size-5" />
              Add
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
