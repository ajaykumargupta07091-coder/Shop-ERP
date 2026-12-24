import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export default function Card({
  className,
  children,
  padding = "md",
  id,
}: {
  className?: string;
  children: ReactNode;
  padding?: "none" | "sm" | "md" | "lg";
  id?: string;
}) {
  const paddingClass = { none: "", sm: "p-3", md: "p-5", lg: "p-6" }[padding];
  return (
    <div id={id} className={cn("ui-card", paddingClass, className)}>{children}</div>
  );
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4 mb-4", className)}>
      <div>
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        {description && (
          <p className="mt-1 text-sm text-foreground-subtle">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}