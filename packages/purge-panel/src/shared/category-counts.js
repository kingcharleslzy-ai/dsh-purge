import { translate } from "./locale.js";

export const validCount = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : null);

export function categoryCounts(files) {
  const fileCount = validCount(files.total);
  const rows = Array.isArray(files.byCategory) ? files.byCategory : [];
  const counts = new Map();
  let conflict = false;
  for (const row of rows) {
    if (!row?.code) continue;
    const n = validCount(row.n);
    if (
      (fileCount != null && n != null && n > fileCount) ||
      (counts.has(row.code) && counts.get(row.code) !== n)
    ) {
      conflict = true;
      counts.set(row.code, null);
    } else {
      counts.set(row.code, n);
    }
  }

  // A missing category is known to be empty only for an empty source.
  const localCount = ({ code }) =>
    counts.has(code) ? counts.get(code) : fileCount === 0 ? 0 : null;
  const catShown = (category) => {
    const local = localCount(category);
    const stored = validCount(category.n);
    if (local == null || stored == null)
      return stored ? translate("drill.counts.stored", { n: stored }) : "—";
    return String(stored + local);
  };
  return { fileCount, localCount, catShown, conflict };
}
