/**
 * Converts a display name into a URL-safe slug.
 */
function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

/**
 * Generates a unique slug in the target MySQL table by appending a numeric suffix if needed.
 */
async function generateUniqueSlug(db, table, baseText, excludeId = null) {
  const baseSlug = slugify(baseText);
  let candidate = baseSlug;
  let counter = 1;

  while (true) {
    const query = excludeId
      ? `SELECT id FROM \`${table}\` WHERE slug = ? AND id != ? LIMIT 1`
      : `SELECT id FROM \`${table}\` WHERE slug = ? LIMIT 1`;
    const params = excludeId ? [candidate, excludeId] : [candidate];
    const [rows] = await db.execute(query, params);

    if (rows.length === 0) {
      return candidate;
    }
    counter += 1;
    candidate = `${baseSlug}-${counter}`;
  }
}

module.exports = {
  slugify,
  generateUniqueSlug,
};
