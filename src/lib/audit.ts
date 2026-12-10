import { prisma } from "./prisma";

export type AuditAction =
  | "auth.login"
  | "document.create"
  | "document.import"
  | "document.delete"
  | "share.create"
  | "share.revoke";

export type LogAuditInput = {
  actorUserId: string;
  action: AuditAction | string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
};

/** Persist an audit row. Never throws — logging must not break the request. */
export async function logAudit(event: LogAuditInput): Promise<void> {
  try {
    await prisma.auditEvent.create({
      data: {
        actorUserId: event.actorUserId,
        action: event.action,
        targetType: event.targetType,
        targetId: event.targetId,
        metadata: JSON.stringify(event.metadata ?? {}),
      },
    });
  } catch (error) {
    console.error("audit log failed", error);
  }
}
