// Expected, user-facing validation / business rule errors.
// Server actions return these messages to the user instead of an HTTP 500 error.
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

// Next.js redirect() and notFound() work by throwing special errors.
export function isNextControlFlowError(e: unknown): boolean {
  if (!e || typeof e !== "object" || !("digest" in e)) return false;
  const digest = String((e as { digest?: unknown }).digest ?? "");
  return digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_NOT_FOUND");
}

// Returns a friendly message for permission / session errors thrown by assertRole().
export function permissionMessage(e: unknown, forbidden: string): string | null {
  if (!(e instanceof Error)) return null;
  if (e.message === "Forbidden") return forbidden;
  if (e.message === "Unauthorized") return "Your session has expired. Please sign in again.";
  return null;
}
