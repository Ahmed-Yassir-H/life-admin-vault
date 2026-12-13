import type { HouseholdRole } from "@/types/db";

/**
 * Mirrors the database enum order (viewer < member < admin < owner).
 * The UI uses this only to hide buttons a user cannot use; the database
 * (RLS) is what actually enforces the rules.
 */
const ROLE_RANK: Record<HouseholdRole, number> = {
  viewer: 0,
  member: 1,
  admin: 2,
  owner: 3,
};

export function hasRole(role: HouseholdRole, minimum: HouseholdRole): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[minimum];
}

/** Members and above can add and edit documents and subscriptions. */
export const canEdit = (role: HouseholdRole) => hasRole(role, "member");

/** Admins and above can manage people and invites. */
export const canManage = (role: HouseholdRole) => hasRole(role, "admin");

export const ROLE_LABELS: Record<HouseholdRole, string> = {
  viewer: "Viewer",
  member: "Member",
  admin: "Admin",
  owner: "Owner",
};
