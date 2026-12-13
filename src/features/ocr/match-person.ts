import type { ScannedDetails } from "./parse-document";

type PersonLike = { id: string; display_name: string };

const normalise = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{M}/gu, "") // strip accents: "Zoë" -> "Zoe"
    .toLowerCase()
    .replace(/[^a-z ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Picks the household member the scanned document probably belongs to.
 * Prefers a full name match, then a unique first name match. Returns null
 * when it is unclear (two "Sam"s), so we never guess between people.
 */
export function matchPerson(
  people: PersonLike[],
  holder: ScannedDetails["holderName"],
): string | null {
  if (!holder) return null;
  const given = normalise(holder.given).split(" ")[0] ?? "";
  const full = normalise(`${holder.given} ${holder.surname ?? ""}`);
  if (!given) return null;

  const exact = people.filter((p) => normalise(p.display_name) === full);
  if (exact.length === 1) return exact[0]!.id;

  const byFirstName = people.filter(
    (p) => normalise(p.display_name).split(" ")[0] === given,
  );
  return byFirstName.length === 1 ? byFirstName[0]!.id : null;
}
