/**
 * Supabase returns at most 1000 rows per request (the API's max-rows
 * setting). Keep asking for the next page until a short page comes back.
 *
 *   const rows = await fetchAll((from, to) =>
 *     db.from("documents").select("id").order("id").range(from, to));
 *
 * Always order by a unique column, or pages can overlap or skip rows.
 */
export async function fetchAll<T>(
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const size = 1000;
  const rows: T[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await page(from, from + size - 1);
    if (error) throw new Error("Could not read data.");
    rows.push(...(data ?? []));
    if (!data || data.length < size) return rows;
  }
}
