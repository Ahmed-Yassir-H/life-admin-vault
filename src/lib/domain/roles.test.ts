import { describe, expect, it } from "vitest";

import { canEdit, canManage, hasRole } from "./roles";

describe("roles", () => {
  it("ranks viewer < member < admin < owner", () => {
    expect(hasRole("owner", "admin")).toBe(true);
    expect(hasRole("admin", "owner")).toBe(false);
    expect(hasRole("member", "member")).toBe(true);
  });

  it("only lets members and above edit", () => {
    expect(canEdit("viewer")).toBe(false);
    expect(canEdit("member")).toBe(true);
  });

  it("only lets admins and above manage the household", () => {
    expect(canManage("member")).toBe(false);
    expect(canManage("admin")).toBe(true);
    expect(canManage("owner")).toBe(true);
  });
});
