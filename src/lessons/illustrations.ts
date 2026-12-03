import type { Illustration, Mark, Tone } from './schema.ts';

export const path = (d: string, tone?: Tone): Mark => ({ kind: 'path', d, tone });
export const label = (x: number, y: number, text: string, tone?: Tone): Mark =>
  ({ kind: 'text', x, y, label: text, tone });

export function coins(description: string, values: number[], footer?: string): Illustration {
  const marks: Mark[] = values.map((value, i) => ({
    kind: 'coin', x: 180 + (i - (values.length - 1) / 2) * 46,
    y: 33, label: String(value), tone: 'choice',
  }));
  if (footer) marks.push(label(180, 74, footer));
  return { description, marks, height: 90 };
}

export function houses(description: string, values: number[], tones: (Tone | undefined)[], circular = false): Illustration {
  const positions = values.map((_, i) => 180 + (i - (values.length - 1) / 2) * 65);
  const marks: Mark[] = [path(`M${positions[0]} 53 H${positions.at(-1)}`, 'muted')];
  if (circular) marks.push(path(`M${positions[0]} 66 V95 H${positions.at(-1)} V66`, 'blocked'));
  values.forEach((value, i) => marks.push({ kind: 'house', x: positions[i], y: 51, label: String(value), tone: tones[i] }));
  if (circular) marks.push(label(180, 116, 'The ends are neighbors too', 'blocked'));
  return { description, marks, height: circular ? 131 : 84 };
}

function svgNode(name: string, attributes: Record<string, string | number> = {}) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

export function renderIllustrations(illustrations: Illustration[]) {
  const wrapper = document.createElement('div');
  wrapper.className = 'lesson-figures';
  for (const illustration of illustrations) {
    const figure = document.createElement('figure');
    const svg = svgNode('svg', { viewBox: `0 0 360 ${illustration.height ?? 125}`, 'aria-hidden': 'true', focusable: 'false' });
    for (const mark of illustration.marks) {
      const group = svgNode('g', { class: `lesson-mark lesson-tone-${mark.tone ?? 'neutral'}` });
      if (mark.kind === 'path') {
        group.append(svgNode('path', { d: mark.d }));
      } else {
        const { x, y } = mark;
        group.setAttribute('transform', `translate(${x} ${y})`);
        if (mark.kind === 'coin') {
          group.append(svgNode('circle', { r: 19 }), svgNode('circle', { r: 15, class: 'lesson-coin-rim' }));
        }
        if (mark.kind === 'tile') group.append(svgNode('rect', { x: -21, y: -17, width: 42, height: 34, rx: 5 }));
        if (mark.kind === 'house') group.append(svgNode('polygon', { points: '-23,-3 0,-26 23,-3 18,-3 18,19 -18,19 -18,-3' }));
        const text = svgNode('text', { y: mark.kind === 'house' ? 5 : 0 });
        text.textContent = mark.label;
        group.append(text);
      }
      svg.append(group);
    }
    const caption = document.createElement('figcaption');
    caption.textContent = illustration.description;
    figure.append(svg, caption);
    wrapper.append(figure);
  }
  return wrapper;
}


export const tile = (x: number, y: number, value: string | number, tone?: Tone): Mark =>
  ({ kind: 'tile', x, y, label: String(value), tone });

export function tiles(description: string, values: (string | number)[], tones: (Tone | undefined)[], caption: string): Illustration {
  return {
    description, height: 84,
    marks: [...values.map((value, i) => tile(180 + (i - (values.length - 1) / 2) * 52, 29, value, tones[i])),
      label(180, 66, caption)],
  };
}

export function stairs(description: string, labels: string[], routes: Mark[]): Illustration {
  const marks: Mark[] = [
    path('M38 130 H116 V101 H194 V72 H272 V43 H325', 'muted'),
    ...labels.map((value, index) => label(77 + index * 78, 145 - index * 29, value)),
    ...routes,
  ];
  return { description, marks, height: 158 };
}
