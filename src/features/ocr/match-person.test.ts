import { describe, expect, it } from "vitest";

import { matchPerson } from "./match-person";

const people = [
  { id: "me", display_name: "Ahmed Abdelrahim" },
  { id: "kid", display_name: "Zoë" },
  { id: "sam1", display_name: "Sam Taylor" },
  { id: "sam2", display_name: "Sam Jones" },
];

describe("matchPerson", () => {
  it("matches a full name", () => {
    expect(matchPerson(people, { given: "Ahmed", surname: "Abdelrahim" })).toBe(
      "me",
    );
  });

  it("matches a unique first name, ignoring accents", () => {
    expect(matchPerson(people, { given: "Zoe", surname: "Smith" })).toBe("kid");
  });

  it("does not guess when two people share a first name", () => {
    expect(matchPerson(people, { given: "Sam", surname: "Brown" })).toBeNull();
    expect(matchPerson(people, { given: "Sam", surname: "Jones" })).toBe(
      "sam2",
    );
  });

  it("returns null when nobody matches or there is no name", () => {
    expect(matchPerson(people, { given: "Maria", surname: null })).toBeNull();
    expect(matchPerson(people, null)).toBeNull();
  });
});
