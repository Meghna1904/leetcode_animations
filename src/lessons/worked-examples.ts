import { arrays } from './examples/arrays.ts';
import { structures } from './examples/structures.ts';
import { graphs } from './examples/graphs.ts';
import { dynamic } from './examples/dynamic.ts';
import { additional } from './examples/additional.ts';
import { stories } from './stories.ts';
import type { StoryPicture } from './stories.ts';
import { storyContext } from './story-context.ts';
import type { StoryContext } from './story-context.ts';

export interface ExampleFrame {
  scene: string;
  explanation: string;
  picture?: StoryPicture;
  context?: StoryContext;
  chapter?: string;
}

export type SceneKind = 'board' | 'tree' | 'coins' | 'houses';

export interface WorkedExample {
  statement: string;
  frames: ExampleFrame[];
  answer: string;
  kind: SceneKind;
  story?: string;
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
      const story = stories[slug];
      examples.set(slug, {
        statement,
        frames: story?.frames.map(({ picture, alt, explanation }) => ({ picture, scene: alt, explanation })) ?? frames,
        answer: story?.answer ?? answer,
        kind: sceneKind(slug),
        story: story?.setup,
      });
    }
  }
}

export function getWorkedExample(slug: string, pattern?: string): WorkedExample | undefined {
  const example = examples.get(slug);
  if (!example || example.story) return example;
  const context = storyContext(slug, pattern);
  return {
    ...example,
    story: context.opening,
    frames: example.frames.map((frame, index, frames) => ({
      ...frame,
      context,
      chapter: index === 0 ? 'Set up the example' : index === frames.length - 1 ? 'Read the result' : 'Make a choice',
    })),
  };
}
