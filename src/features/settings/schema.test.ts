import { describe, expect, it } from "vitest";

import {
  isTimeZone,
  offsetLabel,
  profileSchema,
  reminderSettingsSchema,
} from "./schema";

describe("reminderSettingsSchema", () => {
  it("removes duplicates, sorts largest first, and accepts its own output", () => {
    const once = reminderSettingsSchema.parse({
      emailEnabled: true,
      documentOffsets: [7, 90, 30, 7],
      subscriptionOffsets: [3],
    });
    expect(once.documentOffsets).toEqual([90, 30, 7]);
    expect(reminderSettingsSchema.parse(once)).toEqual(once);
  });

  it("needs between 1 and 6 reminders from the allowed list", () => {
    const base = { emailEnabled: true, subscriptionOffsets: [3] };
    expect(
      reminderSettingsSchema.safeParse({ ...base, documentOffsets: [] })
        .success,
    ).toBe(false);
    expect(
      reminderSettingsSchema.safeParse({
        ...base,
        documentOffsets: [180, 90, 60, 30, 14, 7, 3],
      }).success,
    ).toBe(false);
    expect(
      reminderSettingsSchema.safeParse({ ...base, documentOffsets: [45] })
        .success,
    ).toBe(false);
  });
});

describe("profileSchema", () => {
  it("only accepts real time zones", () => {
    expect(isTimeZone("Europe/London")).toBe(true);
    expect(isTimeZone("America/Argentina/Buenos_Aires")).toBe(true);
    expect(isTimeZone("Mars/Olympus_Mons")).toBe(false);
    expect(
      profileSchema.safeParse({ fullName: "Sam", timezone: "Not/AZone" })
        .success,
    ).toBe(false);
  });
});

describe("offsetLabel", () => {
  it("reads naturally", () => {
    expect(offsetLabel(0)).toBe("On the day");
    expect(offsetLabel(1)).toBe("1 day");
    expect(offsetLabel(30)).toBe("30 days");
  });
});
