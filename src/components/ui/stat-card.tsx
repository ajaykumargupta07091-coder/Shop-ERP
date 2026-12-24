import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import Card from "./card";

export default function StatCard({
  label,
  value,
  icon,
  hint,
  accent = "primary",
}: {
  label: string;
  value: string | number;
  icon?: ReactNode;
  hint?: string;
  accent?: "primary" | "success" | "warning" | "danger" | "info";
}) {
  const accentBg = {
    primary: "bg-primary-soft text-primary",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-danger",
    info: "bg-info-soft text-info",
  }[accent];

  return (
    <Card padding="md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-foreground-subtle">{label}</p>
          <p className="mt-2 text-2xl font-bold text-foreground">{value}</p>
          {hint && <p className="mt-1 text-xs text-foreground-subtle">{hint}</p>}
        </div>
        {icon && (
          <div className={cn("rounded-lg p-2.5", accentBg)}>{icon}</div>
        )}
      </div>
    </Card>
  );
}