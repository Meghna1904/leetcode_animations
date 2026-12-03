export type Tone = 'choice' | 'active' | 'blocked' | 'muted';

export type Mark =
  | { kind: 'coin' | 'house' | 'tile'; x: number; y: number; label: string; tone?: Tone }
  | { kind: 'text'; x: number; y: number; label: string; tone?: Tone }
  | { kind: 'path'; d: string; tone?: Tone };

export interface Illustration {
  description: string;
  marks: Mark[];
  height?: number;
}

export interface Question {
  prompt: string;
  answer: string;
  options?: string[];
  feedback: string;
  misconceptions?: Record<string, string>;
  hints: [string, string, string];
  explanation: string;
}

export interface Section {
  id: string;
  title: string;
  body: string[];
  illustrations?: Illustration[];
  question: Question;
  after?: string[];
  afterIllustrations?: Illustration[];
  launch?: boolean;
}

export interface JavaLine {
  code: string;
  why?: string;
  phase?: string;
}

export interface Lesson {
  statement: string;
  prerequisites: { term: string; explanation: string }[];
  sections: Section[];
  java: JavaLine[];
  complexity: string;
  mistakes: string[];
  related: { slug: string; title: string; prompt: string }[];
}
