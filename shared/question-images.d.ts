interface ImageKey {
  id: string;
  questionId: string;
  updatedAt: number;
}
export type QuestionImage = ImageKey & ({ src: string; name: string; deleted?: false } | { deleted: true; src?: never });
export const maxImageBytes: number;
export const maxSyncStateBytes: number;
export function validQuestionImages(images: unknown): boolean;
export function mergeQuestionImages(previous?: Record<string, QuestionImage>, incoming?: Record<string, QuestionImage>): Record<string, QuestionImage>;
