"use client";

import type { FormEventHandler, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function EditorDialog({
  title, submitLabel, pending, onSubmit, children, wide,
}: {
  title: string;
  submitLabel: string;
  pending: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <DialogContent
      aria-describedby={undefined}
      className={cn(
        "flex flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:rounded-2xl",
        wide && "max-w-2xl",
      )}
    >
      <DialogTitle className="border-b border-border py-4 pl-4 pr-12 sm:pl-6">
        {title}
      </DialogTitle>
      <form onSubmit={onSubmit} className="flex min-h-0 flex-col">
        <div className="space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-6">
          {children}
        </div>
        <footer className="flex shrink-0 justify-end gap-2 border-t border-border p-3 sm:px-6">
          <DialogClose asChild>
            <Button type="button" variant="ghost" disabled={pending}>Cancel</Button>
          </DialogClose>
          <Button type="submit" className="flex-1 sm:flex-none" disabled={pending}>
            {pending ? "Saving…" : submitLabel}
          </Button>
        </footer>
      </form>
    </DialogContent>
  );
}
