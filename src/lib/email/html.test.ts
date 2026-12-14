import { describe, expect, it } from "vitest";

import { escapeHtml, renderEmail } from "./html";

describe("renderEmail", () => {
  it("escapes user-provided text so it cannot inject HTML", () => {
    const { html } = renderEmail({
      heading: "Reminder",
      intro: "Hello",
      rows: [
        { title: '<img src=x onerror="alert(1)">', detail: "Tom & Jerry" },
      ],
      footer: [],
    });
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(html).toContain("Tom &amp; Jerry");
  });

  it("builds a readable plain text version", () => {
    const { text } = renderEmail({
      heading: "2 things need attention",
      intro: "Hi Sam",
      rows: [{ title: "Passport", detail: "expires in 30 days" }],
      button: {
        label: "Open your vault",
        url: "https://example.com/dashboard",
      },
      footer: ['<a href="https://example.com/u">Unsubscribe</a>'],
    });
    expect(text).toContain("- Passport: expires in 30 days");
    expect(text).toContain("Open your vault: https://example.com/dashboard");
    // Text-only readers must still get the address to unsubscribe.
    expect(text).toContain("Unsubscribe (https://example.com/u)");
    expect(text).not.toContain("<a");
  });
});

describe("escapeHtml", () => {
  it("escapes quotes for use inside attributes", () => {
    expect(escapeHtml(`"'`)).toBe("&quot;&#39;");
  });
});
