export type CodingPlatform = 'leetcode' | 'hackerrank' | 'codeforces';
export type Difficulty = 'E' | 'M' | 'H';
export interface CustomProblem {
  id: string;
  url: string;
  platform: CodingPlatform;
  name: string;
  d: Difficulty;
  topic: string;
  number: string;
  rating?: number;
  updatedAt: number;
}
export const platforms: Record<CodingPlatform, string>;
export const difficulties: Record<Difficulty, string>;
export function parseProblemLink(raw: unknown): {
  id: string;
  url: string;
  platform: CodingPlatform;
  suggestedTitle: string;
  number: string;
} | null;
export function makeCustomProblem(fields: {
  link: string;
  platform: CodingPlatform;
  name: string;
  difficulty: Difficulty;
  topic: string;
  number: string;
  rating?: number;
}, updatedAt?: number): CustomProblem;
export function validCustomProblems(records: unknown): boolean;
export function mergeCustomProblems(previous?: Record<string, CustomProblem>, incoming?: Record<string, CustomProblem>): Record<string, CustomProblem>;
