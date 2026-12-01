export function normalizeSearchText(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}

export function matchesSearch(searchTerm: string, ...values: (string | number | undefined | null)[]): boolean {
  const terms = normalizeSearchText(searchTerm).split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const searchableText = normalizeSearchText(values.filter((value) => value !== undefined && value !== null).join(' '));
  return terms.every((term) => searchableText.includes(term));
}

export function buildSearchTerms(...values: string[]): string[] {
  const terms = new Set<string>();
  values.forEach((value) => {
    const normalized = normalizeSearchText(value);
    if (!normalized) return;
    terms.add(normalized);
    normalized.split(/\s+/).forEach((word) => terms.add(word));
  });
  return Array.from(terms);
}
