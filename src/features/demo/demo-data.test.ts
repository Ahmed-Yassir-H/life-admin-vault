import { describe, expect, it } from "vitest";

import { documentSchema } from "@/features/documents/schema";
import { subscriptionSchema } from "@/features/subscriptions/schema";
import { fromMinorUnits } from "@/lib/domain/money";
import { getExpiryStatus } from "@/lib/domain/status";

import { buildDemoData } from "./demo-data";

const PERSON_ID = "6d3c1c1a-1b1a-4b6e-9a51-2c7f1d9e0a01";

describe("buildDemoData", () => {
  // Any day of the year must give the same picture.
  for (const today of ["2026-12-14", "2027-02-28", "2028-02-29"]) {
    it(`shows 1 expired and 2 expiring documents on ${today}`, () => {
      const { documents } = buildDemoData(today);
      const statuses = documents.map(
        (d) => getExpiryStatus(d.expiry_date, today).status,
      );
      expect(statuses.filter((s) => s === "expired")).toHaveLength(1);
      expect(statuses.filter((s) => s === "expiring_soon")).toHaveLength(2);
      expect(statuses).toContain("no_expiry");
    });
  }

  it("only contains rows the app's own validation accepts", () => {
    const { documents, subscriptions } = buildDemoData("2026-12-14");

    for (const doc of documents) {
      const result = documentSchema.safeParse({
        personId: PERSON_ID,
        type: doc.type,
        title: doc.title,
        documentNumber: doc.number_last4 ?? "",
        issuingCountry: doc.issuing_country ?? "",
        issueDate: doc.issue_date ?? "",
        expiryDate: doc.expiry_date ?? "",
        notes: doc.notes ?? "",
        remindersEnabled: true,
      });
      expect(result.success, doc.key).toBe(true);
    }

    for (const sub of subscriptions) {
      const result = subscriptionSchema.safeParse({
        name: sub.name,
        amount: fromMinorUnits(sub.amount_minor, sub.currency),
        currency: sub.currency,
        billingCycle: sub.billing_cycle,
        nextRenewalDate: sub.next_renewal_date,
        category: sub.category,
        personId: sub.person ? PERSON_ID : "",
        paymentMethodLabel: sub.payment_method_label ?? "",
        isActive: sub.is_active,
        remindersEnabled: true,
        notes: "",
      });
      expect(result.success, sub.name).toBe(true);
    }
  });

  it("keeps reminder history pointing at real demo documents", () => {
    const { documents, reminderHistory } = buildDemoData("2026-12-14");
    const keys = new Set(documents.map((d) => d.key));
    for (const entry of reminderHistory) {
      expect(keys.has(entry.document)).toBe(true);
    }
  });
});
