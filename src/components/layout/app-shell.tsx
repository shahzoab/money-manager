"use client";

import { Balance, BalanceToggle } from "@/components/balance-visibility";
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
  Ellipsis,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Brand } from "@/components/brand";
import { cn } from "@/lib/utils";
import { mobileNavLinkClass } from "@/lib/form-field-styles";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { PwaInstallPrompt } from "@/components/pwa/install-prompt";
import { formatAmount, wholeNumberFormat } from "@/lib/currency-format";
import { getAddTransactionHref } from "@/lib/transaction-navigation";

const dashboard = {
  href: "/dashboard",
  label: "Dashboard",
  icon: LayoutDashboard,
};
const transactions = {
  href: "/transactions",
  label: "Transactions",
  icon: ArrowLeftRight,
};
const reports = { href: "/charts", label: "Reports", icon: BarChart3 };
const accounts = { href: "/accounts", label: "Accounts", icon: Wallet };
const secondary = [
  { href: "/recurring", label: "Recurring", icon: Repeat },
  { href: "/categories", label: "Categories", icon: Tags },
  { href: "/settings", label: "Settings", icon: Settings },
];
const extra = [accounts, ...secondary];
const navItems = [dashboard, transactions, accounts, reports, ...secondary];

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
      {(mobile ? extra : navItems).map((item) => {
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

function MobileNavigation({
  pathname,
  addHref,
}: {
  pathname: string;
  addHref: string;
}) {
  const [open, setOpen] = useState(false);
  const itemClass =
    "flex min-w-0 flex-col items-center justify-center gap-1 text-[11px] max-[360px]:text-[10px] font-medium tracking-tight text-muted-foreground aria-[current=page]:font-semibold aria-[current=page]:text-accent";
  const moreActive = extra.some(({ href }) => pathname.startsWith(href));

  function navLink({ href, label, icon: Icon }: (typeof navItems)[number]) {
    const active = pathname.startsWith(href);
    return (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={itemClass}
      >
        <Icon className="size-[21px]" strokeWidth={active ? 2.5 : 1.8} />
        {label}
      </Link>
    );
  }

  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-surface pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_#102f2308] lg:hidden"
    >
      <div className="mx-auto grid h-[72px] max-w-xl grid-cols-[1fr_1.2fr_1fr_1.2fr_1fr]">
        {navLink(dashboard)}
        {navLink(transactions)}
        <Link
          href={addHref}
          aria-label="Add transaction"
          className="flex flex-col items-center gap-1 text-[11px] font-semibold text-accent"
        >
          <span className="-mt-3 grid size-14 place-items-center rounded-full border-4 border-surface bg-accent text-on-accent shadow-md">
            <Plus className="size-6" />
          </span>
          Add
        </Link>
        {navLink(reports)}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            className={cn(
              itemClass,
              (open || moreActive) && "font-semibold text-accent",
            )}
          >
            <Ellipsis className="size-[21px]" />
            More
          </SheetTrigger>
          <SheetContent
            side="bottom"
            aria-describedby={undefined}
            className="max-h-[85dvh] overflow-y-auto rounded-t-3xl px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
          >
            <div className="mx-auto max-w-lg">
              <SheetTitle className="px-4 py-5">More</SheetTitle>
              <NavLinks
                pathname={pathname}
                onNavigate={() => setOpen(false)}
                mobile
              />
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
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

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex min-h-[calc(4rem+env(safe-area-inset-top))] items-center justify-between gap-2 border-b bg-surface px-3 pt-[env(safe-area-inset-top)] lg:min-h-20 lg:px-8">
          <Link
            href="/dashboard"
            aria-label="Money Manager home"
            className="mr-1 size-9 shrink-0 bg-[url('/icons/icon.svg')] bg-cover lg:hidden"
          />
          {totalBalance !== undefined && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-muted-foreground">
                Total balance
              </p>
              <p className="truncate text-lg font-semibold tracking-tight tabular-nums lg:text-xl">
                <Balance>{formatAmount(totalBalance, wholeNumberFormat)}</Balance>
              </p>
            </div>
          )}
          <div className="flex items-center gap-2 lg:gap-4">
            <BalanceToggle />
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
          <MobileNavigation pathname={pathname} addHref={addTransactionHref} />
        )}
      </div>
    </div>
  );
}
