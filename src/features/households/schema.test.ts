import { describe, expect, it } from "vitest";

import {
  dependentSchema,
  householdSettingsSchema,
  inviteSchema,
  inviteTokenSchema,
  roleChangeSchema,
} from "./schema";

describe("household schemas", () => {
  it("cleans household settings and accepts their own output", () => {
    const once = householdSettingsSchema.parse({
      name: "  The Taylors ",
      baseCurrency: "gbp",
    });
    expect(once).toEqual({ name: "The Taylors", baseCurrency: "GBP" });
    expect(householdSettingsSchema.parse(once)).toEqual(once);
  });

  it("never lets an invite or role change grant ownership", () => {
    expect(
      inviteSchema.safeParse({ email: "a@example.com", role: "owner" }).success,
    ).toBe(false);
    expect(
      roleChangeSchema.safeParse({
        userId: "0b5c4c43-8a8f-4d43-9a1e-2f6f8f0c9d11",
        role: "owner",
      }).success,
    ).toBe(false);
  });

  it("normalises the invited email", () => {
    expect(
      inviteSchema.parse({ email: " Sam@Example.COM ", role: "viewer" }).email,
    ).toBe("sam@example.com");
  });

  it("accepts a dependent with an optional relationship", () => {
    const once = dependentSchema.parse({
      displayName: " Zoë ",
      relationship: "",
      color: "rose",
    });
    expect(once).toEqual({
      displayName: "Zoë",
      relationship: null,
      color: "rose",
    });
    expect(dependentSchema.parse(once)).toEqual(once);
  });

  it("only accepts invite tokens of the expected shape", () => {
    expect(inviteTokenSchema.safeParse("a".repeat(43)).success).toBe(true);
    expect(inviteTokenSchema.safeParse("short").success).toBe(false);
    expect(inviteTokenSchema.safeParse(`${"a".repeat(40)}/../x`).success).toBe(
      false,
    );
  });
});
