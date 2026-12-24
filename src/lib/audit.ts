import { prisma } from "./prisma";

export async function logAudit(input: {
  userId?: number | null;
  action: string;
  entity: string;
  entityId?: number | string | null;
  details?: string;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: input.userId ?? null,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId != null ? String(input.entityId) : null,
        details: input.details ?? null,
      },
    });
  } catch {
    // Audit logging must not break business operations.
  }
}
