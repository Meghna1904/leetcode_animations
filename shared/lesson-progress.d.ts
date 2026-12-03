export interface LessonProgress {
  section: string;
  updatedAt: number;
  completed: string[];
}
export type LessonProgressMap = Record<string, LessonProgress>;
export function validLessonProgress(progress: unknown): boolean;
export function mergeLessonProgress(previous?: LessonProgressMap, incoming?: LessonProgressMap): LessonProgressMap;
