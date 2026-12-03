export const maxImageBytes = 384 * 1024;
export const maxSyncStateBytes = 4 * 1024 * 1024;
const maxDataLength = Math.ceil(maxImageBytes / 3) * 4 + 40;
const rasterDataUrl = /^data:image\/(?:png|jpeg|webp|gif);base64,[a-z0-9+/]+={0,2}$/i;

export function validQuestionImages(images) {
  if (images === undefined) return true;
  if (!images || typeof images !== 'object' || Array.isArray(images)) return false;
  return Object.entries(images).every(([id, image]) => {
    if (!/^[a-z0-9-]{1,80}$/i.test(id) || !image || image.id !== id ||
        typeof image.questionId !== 'string' || !image.questionId || image.questionId.length > 500 ||
        !Number.isFinite(image.updatedAt) || image.updatedAt <= 0) return false;
    if (image.deleted === true) return image.src === undefined;
    return typeof image.name === 'string' && image.name.length <= 160 &&
      typeof image.src === 'string' && image.src.length <= maxDataLength && rasterDataUrl.test(image.src);
  });
}

export function mergeQuestionImages(previous = {}, incoming = {}) {
  const merged = { ...previous };
  for (const [id, image] of Object.entries(incoming)) {
    const existing = Object.hasOwn(merged, id) ? merged[id] : undefined;
    if (!existing || image.updatedAt > existing.updatedAt || (image.updatedAt === existing.updatedAt && image.deleted)) {
      merged[id] = image;
    }
  }
  return merged;
}
