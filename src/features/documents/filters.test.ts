import { describe, expect, it } from "vitest";

import { filterDocuments, parseDocumentFilters } from "./filters";

const sam = {
  id: "6d3c1c1a-1b1a-4b6e-9a51-2c7f1d9e0a01",
  display_name: "Sam Taylor",
};
const zoe = { id: "6d3c1c1a-1b1a-4b6e-9a51-2c7f1d9e0a02", display_name: "Zoë" };

const docs = [
  {
    title: "Sam's passport",
    type: "passport",
    number_last4: "6789",
    issuing_country: "GB",
    status: "valid",
    person: sam,
  },
  {
    title: "Driving licence",
    type: "driving_licence",
    number_last4: null,
    issuing_country: "GB",
    status: "expired",
    person: sam,
  },
  {
    title: "Zoë's passport",
    type: "passport",
    number_last4: "1234",
    issuing_country: "SD",
    status: "expiring_soon",
    person: zoe,
  },
  {
    title: "Fridge warranty",
    type: "warranty",
    number_last4: null,
    issuing_country: null,
    status: "no_expiry",
    person: sam,
  },
] as const;
const all = [...docs];
const titles = (list: readonly { title: string }[]) => list.map((d) => d.title);

describe("filterDocuments", () => {
  it("returns everything with no filters", () => {
    expect(filterDocuments(all, {})).toHaveLength(4);
  });

  it("searches name, person, type, last 4 digits and country", () => {
    expect(titles(filterDocuments(all, { q: "fridge" }))).toEqual([
      "Fridge warranty",
    ]);
    expect(titles(filterDocuments(all, { q: "zoe" }))).toEqual([
      "Zoë's passport",
    ]);
    expect(titles(filterDocuments(all, { q: "6789" }))).toEqual([
      "Sam's passport",
    ]);
    expect(titles(filterDocuments(all, { q: "sudan" }))).toEqual([
      "Zoë's passport",
    ]);
    expect(filterDocuments(all, { q: "PASSPORT" })).toHaveLength(2);
  });

  it("requires every word to match", () => {
    expect(titles(filterDocuments(all, { q: "sam passport" }))).toEqual([
      "Sam's passport",
    ]);
  });

  it("combines person, type and status filters", () => {
    expect(filterDocuments(all, { person: sam.id })).toHaveLength(3);
    expect(
      titles(filterDocuments(all, { person: sam.id, type: "passport" })),
    ).toEqual(["Sam's passport"]);
    expect(titles(filterDocuments(all, { status: "expired" }))).toEqual([
      "Driving licence",
    ]);
  });
});

describe("parseDocumentFilters", () => {
  it("reads valid URL parameters", () => {
    expect(
      parseDocumentFilters({
        q: " pass ",
        type: "passport",
        status: "expired",
      }),
    ).toEqual({ q: "pass", type: "passport", status: "expired" });
  });

  it("ignores invalid or tampered values instead of failing", () => {
    expect(
      parseDocumentFilters({
        type: "<script>",
        status: "everything",
        person: "not-a-uuid",
      }),
    ).toEqual({});
  });
});
