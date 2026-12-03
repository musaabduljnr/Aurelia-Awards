import "server-only";

import { createServiceRoleClient } from "@/server/db/server";
import type { UserRole } from "@/types/domain.types";

export interface WriteAuditLogInput {
  actorId: string | null;
  actorRole: UserRole | "system";
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}

export async function writeAuditLog(input: WriteAuditLogInput): Promise<void> {
  const adminClient = createServiceRoleClient();
  const { error } = await adminClient.from("audit_logs").insert({
    actor_id: input.actorId,
    actor_role: input.actorRole,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    metadata: input.metadata ?? {},
  });

  if (error) {
    console.error("[AUDIT_LOG_ERROR]", error);
    throw new Error(`Failed to write audit log: ${error.message}`);
  }
}
