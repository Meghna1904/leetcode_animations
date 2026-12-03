import { arrays } from './examples/arrays.ts';
import { structures } from './examples/structures.ts';
import { graphs } from './examples/graphs.ts';
import { dynamic } from './examples/dynamic.ts';
import { additional } from './examples/additional.ts';

export interface ExampleFrame {
  scene: string;
  explanation: string;
}

export type SceneKind = 'board' | 'tree' | 'coins' | 'houses';

export interface WorkedExample {
  statement: string;
  frames: ExampleFrame[];
  answer: string;
  kind: SceneKind;
}

function sceneKind(slug: string): SceneKind {
  if (slug === 'coin-change' || slug === 'coin-change-ii') return 'coins';
  if (slug === 'house-robber' || slug === 'house-robber-ii') return 'houses';
  if (/binary-tree|binary-search-tree|n-ary-tree|(?:^|-)bst(?:-|$)|populating-next-right/.test(slug)) return 'tree';
  return 'board';
}

// Each row describes one authored example. The text after ^ narrates the
// corresponding SVG state. Asterisks mark the values involved in the decision.
const examples = new Map<string, WorkedExample>();
for (const text of [arrays, structures, graphs, dynamic, additional]) {
  for (const raw of text.trim().split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const [slug, statement, timeline, answer] = line.split('|');
    const frames = timeline.split('~').map(frame => {
      const [scene, explanation] = frame.split('^');
      return { scene, explanation };
    });
    if (answer && frames.length > 1 && frames.every(frame => frame.scene && frame.explanation)) {
      examples.set(slug, { statement, frames, answer, kind: sceneKind(slug) });
    }
  }
}

export const getWorkedExample = (slug: string) => examples.get(slug);
