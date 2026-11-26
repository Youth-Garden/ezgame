/**
 * Common text normalization and search utilities across EzGame.
 */

/**
 * Strips Vietnamese diacritics / accents, converts special characters like 'đ' to 'd',
 * and trims lowercase for accent-insensitive search comparisons.
 */
export function normalizeSearchText(input: string): string {
  if (!input) return "";
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .trim();
}

/**
 * Checks whether the target string matches the search query,
 * supporting both exact substring matching and accent-stripped fuzzy matching.
 */
export function matchesSearch(
  target: string | undefined | null,
  query: string,
): boolean {
  if (!query) return true;
  if (!target) return false;

  const normalizedTarget = normalizeSearchText(target);
  const normalizedQuery = normalizeSearchText(query);

  return (
    target
      .normalize("NFC")
      .toLowerCase()
      .includes(query.normalize("NFC").toLowerCase()) ||
    normalizedTarget.includes(normalizedQuery)
  );
}
