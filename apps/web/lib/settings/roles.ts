import type { MemberRole } from "@/lib/onboarding/steps";

const ROLES: Record<MemberRole, { label: string; can: string }> = {
  owner: { label: "Owner", can: "Changes settings, approves and edits replies." },
  approver: { label: "Can approve", can: "Approves and edits replies. Can't change settings." },
  suggester: { label: "Can suggest", can: "Edits and suggests replies. The owner approves them." },
};

/** "Owner · Changes settings, approves and edits replies." */
export function roleLabel(role: MemberRole): string {
  const entry = ROLES[role];
  return `${entry.label} · ${entry.can}`;
}

export const ROLE_LIST = (Object.keys(ROLES) as MemberRole[]).map((role) => ({ role, ...ROLES[role] }));
