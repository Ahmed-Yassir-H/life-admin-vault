import { describe, expect, it } from "vitest";

import { smtpFrom, smtpOptions } from "./smtp";

const gmail = {
  SMTP_HOST: "smtp.gmail.com",
  SMTP_PORT: 587,
  SMTP_USER: "app@gmail.com",
  SMTP_PASSWORD: "app-password",
};

describe("smtpOptions", () => {
  it("is off when no host is set", () => {
    expect(smtpOptions({})).toBeNull();
  });

  it("uses STARTTLS on 587 and requires it for a remote server", () => {
    const options = smtpOptions(gmail);
    expect(options).toMatchObject({
      host: "smtp.gmail.com",
      port: 587,
      secure: false,
      requireTLS: true,
      auth: { user: "app@gmail.com", pass: "app-password" },
    });
  });

  it("uses TLS from the start on port 465", () => {
    expect(smtpOptions({ ...gmail, SMTP_PORT: 465 })).toMatchObject({
      secure: true,
      requireTLS: false,
    });
  });

  it("refuses a remote server without a login", () => {
    expect(smtpOptions({ SMTP_HOST: "smtp.gmail.com" })).toBeNull();
    expect(
      smtpOptions({ SMTP_HOST: "smtp.gmail.com", SMTP_USER: "a@gmail.com" }),
    ).toBeNull();
  });

  it("allows a local test server with no login or encryption", () => {
    const options = smtpOptions({ SMTP_HOST: "127.0.0.1", SMTP_PORT: 54325 });
    expect(options).toMatchObject({ requireTLS: false, secure: false });
    expect(options?.auth).toBeUndefined();
  });

  it("defaults to port 587", () => {
    expect(smtpOptions({ ...gmail, SMTP_PORT: undefined })?.port).toBe(587);
  });
});

describe("smtpFrom", () => {
  it("prefers EMAIL_FROM", () => {
    expect(smtpFrom("Me <me@gmail.com>", "other@gmail.com")).toBe(
      "Me <me@gmail.com>",
    );
  });

  it("falls back to the SMTP login with the app name", () => {
    expect(smtpFrom(undefined, "app@gmail.com")).toBe(
      "Life Admin Vault <app@gmail.com>",
    );
    expect(smtpFrom(undefined, undefined)).toBeUndefined();
  });
});
