import { SkeletonTable } from "@/components/ui/skeleton";
export default function Loading() {
  return (
    <div className="space-y-6">
      <div className="h-8 w-40 rounded bg-surface-muted animate-pulse" />
      <SkeletonTable rows={6} cols={5} />
    </div>
  );
}
