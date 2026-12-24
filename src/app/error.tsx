"use client";

import { AlertTriangle } from "lucide-react";
import Button from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="text-center space-y-4 max-w-md">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-danger-soft text-danger">
          <AlertTriangle className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">Something went wrong</h1>
        <p className="text-foreground-subtle">{error?.message || "An unexpected error occurred. Please try again."}</p>
        <Button onClick={() => reset()}>Retry</Button>
      </div>
    </div>
  );
}