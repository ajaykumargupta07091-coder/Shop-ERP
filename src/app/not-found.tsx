import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="text-center space-y-4 max-w-md">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-surface-muted text-foreground-subtle">
          <FileQuestion className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">Page not found</h1>
        <p className="text-foreground-subtle">The page you requested does not exist or has moved.</p>
        <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}