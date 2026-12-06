export const PRIVILEGED_PROFILE_FIELDS = [
  "role",
  "account_status",
  "reputation_score",
  "is_founding_mentor",
  "mentor_status",
  "mentor_eligible_at",
  "mentor_granted_at",
  "mentor_granted_by",
] as const;

export type ProfilePrivilegeRow = {
  role: "user" | "admin";
  account_status: "active" | "warned" | "suspended" | "banned";
  reputation_score?: number | null;
  is_founding_mentor?: boolean;
  mentor_status?: "builder" | "mentor_eligible" | "mentor";
  mentor_eligible_at?: string | null;
  mentor_granted_at?: string | null;
  mentor_granted_by?: string | null;
};

export function isServiceRoleActor(role: string | null | undefined) {
  return role === "service_role";
}

/**
 * Mirrors protect_profile_privileges() so application code and tests share
 * the same lock. The database trigger remains the source of truth.
 */
export function applyProfilePrivilegeLock(input: {
  op: "INSERT" | "UPDATE";
  actorRole: string | null | undefined;
  oldRow?: ProfilePrivilegeRow | null;
  newRow: ProfilePrivilegeRow;
}): ProfilePrivilegeRow {
  if (isServiceRoleActor(input.actorRole)) {
    return { ...input.newRow };
  }

  if (input.op === "INSERT") {
    return {
      role: "user",
      account_status: "active",
      reputation_score: input.newRow.reputation_score ?? null,
      is_founding_mentor: false,
      mentor_status: "builder",
      mentor_eligible_at: null,
      mentor_granted_at: null,
      mentor_granted_by: null,
    };
  }

  return {
    role: input.oldRow?.role ?? "user",
    account_status: input.oldRow?.account_status ?? "active",
    reputation_score: input.oldRow?.reputation_score ?? null,
    is_founding_mentor: input.oldRow?.is_founding_mentor ?? false,
    mentor_status: input.oldRow?.mentor_status ?? "builder",
    mentor_eligible_at: input.oldRow?.mentor_eligible_at ?? null,
    mentor_granted_at: input.oldRow?.mentor_granted_at ?? null,
    mentor_granted_by: input.oldRow?.mentor_granted_by ?? null,
  };
}

export function stripPrivilegedProfileFields<T extends Record<string, unknown>>(
  payload: T,
): Omit<T, (typeof PRIVILEGED_PROFILE_FIELDS)[number]> {
  const next = { ...payload };
  for (const field of PRIVILEGED_PROFILE_FIELDS) {
    delete next[field];
  }
  return next;
}

export function payloadEscalatesRole(payload: Record<string, unknown>) {
  return payload.role === "admin";
}
