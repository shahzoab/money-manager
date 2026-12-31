"use client";

import { ChevronDown } from "lucide-react";
import { ColorPickerField } from "@/components/ui/color-picker-field";
import { EntityIcon } from "@/components/ui/entity-icon";
import { IconPicker } from "@/components/ui/icon-picker";
import { ACCOUNT_ICON_GROUPS, CATEGORY_ICON_GROUPS } from "@/lib/icon-map";

export function AppearanceField({
  kind, icon, color, onChange,
}: {
  kind: "account" | "category";
  icon: string;
  color: string;
  onChange: (change: { icon: string } | { color: string }) => void;
}) {
  const fallback = kind === "account" ? "wallet" : "tag";
  return (
    <details className="group rounded-xl border border-border">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl p-3 text-sm font-medium hover:bg-surface-elevated [&::-webkit-details-marker]:hidden">
        <EntityIcon icon={icon} color={color} fallback={fallback} />
        Color and icon
        <ChevronDown className="ml-auto size-4 text-muted-foreground group-open:rotate-180" />
      </summary>
      <div className="space-y-4 px-3 pb-3">
        <ColorPickerField value={color} onChange={(color) => onChange({ color })} />
        <IconPicker
          groups={kind === "account" ? ACCOUNT_ICON_GROUPS : CATEGORY_ICON_GROUPS}
          value={icon}
          color={color}
          fallback={fallback}
          onChange={(icon) => onChange({ icon })}
        />
      </div>
    </details>
  );
}
