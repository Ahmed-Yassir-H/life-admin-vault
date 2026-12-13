import { describe, expect, it } from "vitest";

import { loginSchema, newPasswordSchema, signUpSchema } from "./schema";

describe("newPasswordSchema", () => {
  it("accepts a password with letters and numbers", () => {
    expect(newPasswordSchema.safeParse("correct horse 42").success).toBe(true);
  });

  it.each([
    ["too short", "abc123"],
    ["no number", "onlyletters"],
    ["no letter", "1234567890"],
    ["over bcrypt's 72 byte limit", `a1${"x".repeat(71)}`],
  ])("rejects a password that is %s", (_reason, password) => {
    expect(newPasswordSchema.safeParse(password).success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("trims and lowercases the email", () => {
    const result = loginSchema.parse({
      email: "  Someone@Example.COM ",
      password: "x",
    });
    expect(result.email).toBe("someone@example.com");
  });
});

describe("signUpSchema", () => {
  const valid = {
    fullName: "Sam Taylor",
    email: "sam@example.com",
    password: "family2026",
    confirmPassword: "family2026",
  };

  it("accepts valid input", () => {
    expect(signUpSchema.safeParse(valid).success).toBe(true);
  });

  it("reports mismatched passwords on the confirm field", () => {
    const result = signUpSchema.safeParse({
      ...valid,
      confirmPassword: "different1",
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["confirmPassword"]);
  });
});
