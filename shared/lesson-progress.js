export function validLessonProgress(progress) {
  if (progress === undefined) return true;
  const isMap = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const isKey = value => typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(value);
  return isMap(progress) && Object.keys(progress).length <= 500 &&
    Object.entries(progress).every(([slug, record]) => isKey(slug) && isMap(record) &&
      isKey(record.section) && Number.isFinite(record.updatedAt) && record.updatedAt > 0 &&
      Array.isArray(record.completed) && record.completed.length <= 40 && record.completed.every(isKey));
}

export function mergeLessonProgress(previous = {}, incoming = {}) {
  const merged = { ...previous };
  for (const [slug, record] of Object.entries(incoming)) {
    const existing = Object.hasOwn(merged, slug) ? merged[slug] : undefined;
    merged[slug] = {
      ...(existing && existing.updatedAt > record.updatedAt ? existing : record),
      completed: [...new Set([...(existing?.completed || []), ...record.completed])].sort(),
    };
  }
  return merged;
}
