import type { ExampleFrame, SceneKind, WorkedExample } from './worked-examples.ts';
import type { StorySetting } from './story-context.ts';
import { frameStoryScene, renderStoryPicture } from './story-scenes.ts';

const namespace = 'http://www.w3.org/2000/svg';

function svgNode(tag: string, fields: Record<string, string | number>) {
  const el = document.createElementNS(namespace, tag);
  for (const [key, value] of Object.entries(fields)) el.setAttribute(key, String(value));
  return el;
}

function canvas(height: number, width = 360) {
  return svgNode('svg', { viewBox: `0 0 ${width} ${height}`, 'aria-hidden': 'true', focusable: 'false' });
}

function treatment(raw: string) {
  const text = raw.replace(/^[*!%~]/, '').replaceAll('_', ' ');
  const tone = ({ '*': ' selected', '!': ' excluded', '%': ' dependency', '~': ' visited' } as Record<string, string>)[raw[0]] ?? '';
  return { text, tone };
}

function line(svg: SVGElement, d: string) {
  svg.append(svgNode('path', { d, class: 'lesson-example-line' }));
}

function circleNode(svg: SVGElement, x: number, y: number, raw: string, radius = 15) {
  const { text, tone } = treatment(raw);
  const wrapper = svgNode('g', { transform: `translate(${x}, ${y})` });
  const mark = svgNode('g', { class: `lesson-example-token${tone}` });
  const label = svgNode('text', { x: 0, y: 0 });
  label.textContent = text;
  mark.append(svgNode('circle', { r: radius }), label);
  wrapper.append(mark);
  svg.append(wrapper);
}

function treeScene(rows: string[][]) {
  if (rows.length < 2 || rows.length > 4 || rows[0].length !== 1 ||
      rows.some((row, depth) => row.length > 2 ** depth || row.some(token => !/^[*!]?(?:-?\d+|[A-Z]|·)$/.test(token)))) return;
  const svg = canvas(rows.length * 48 + 10);
  const levels = rows.map((row, depth) => row.map((token, position) => ({
    token, x: (position + .5) * (360 / 2 ** depth), y: 24 + depth * 48,
  })));
  for (const [depth, level] of levels.entries()) {
    if (depth === 0) continue;
    level.forEach((child, position) => {
      const parent = levels[depth - 1][Math.floor(position / 2)];
      if (child.token !== '·' && parent.token !== '·') line(svg, `M${parent.x},${parent.y} L${child.x},${child.y}`);
    });
  }
  for (const level of levels) for (const { token, x, y } of level) {
    if (token !== '·') circleNode(svg, x, y, token);
  }
  return svg;
}

function graphScene(rows: string[][]) {
  const tokens = rows.flat();
  const pattern = /^([*!]?)([A-Z0-9]{1,3})(→|—|↔)([A-Z0-9]{1,3})(?::_?|_)?(\d+(?:\.\d+)?)?$/i;
  const edges = tokens.map(token => token.match(pattern));
  if (edges.length < 2 || edges.length > 8 || edges.some(edge => !edge)) return;
  const names = [...new Set(edges.flatMap(edge => [edge![2], edge![4]]))];
  const svg = canvas(158);
  const nodes = new Map(names.map((name, index) => {
    const angle = index * 2 * Math.PI / names.length - Math.PI / 2;
    return [name, { x: 180 + 96 * Math.cos(angle), y: 79 + 54 * Math.sin(angle) }];
  }));
  const highlighted = new Map<string, string>();
  for (const edge of edges) {
    const [, tone, source, direction, target, weight] = edge!;
    const from = nodes.get(source)!;
    const to = nodes.get(target)!;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (!length) return;
    const dx = (to.x - from.x) / length;
    const dy = (to.y - from.y) / length;
    const x1 = from.x + 15 * dx, y1 = from.y + 15 * dy;
    const x2 = to.x - 15 * dx, y2 = to.y - 15 * dy;
    const group = svgNode('g', { class: `lesson-example-token${treatment(tone).tone}` });
    const tip = (x: number, y: number, sign: number) =>
      ` M${x - sign * dx * 8 + dy * 4},${y - sign * dy * 8 - dx * 4} L${x},${y} L${x - sign * dx * 8 - dy * 4},${y - sign * dy * 8 + dx * 4}`;
    group.append(svgNode('path', { d: `M${x1},${y1} L${x2},${y2}${direction !== '—' ? tip(x2, y2, 1) : ''}${direction === '↔' ? tip(x1, y1, -1) : ''}` }));
    if (weight) {
      const label = svgNode('text', { x: (x1 + x2) / 2 - dy * 9, y: (y1 + y2) / 2 + dx * 9 });
      label.textContent = weight;
      group.append(label);
    }
    svg.append(group);
    if (tone) {
      highlighted.set(source, tone);
      highlighted.set(target, tone);
    }
  }
  for (const [name, { x, y }] of nodes) circleNode(svg, x, y, (highlighted.get(name) ?? '') + name);
  return svg;
}

function coordinateScene(rows: string[][]) {
  const tokens = rows.flat();
  const points = tokens.map(token => ({ token, match: token.match(/^[*!]?\((-?\d+),(-?\d+)\)$/) }));
  if (points.length < 2 || points.length > 14 || points.some(point => !point.match)) return;
  const domain = points.map(({ token, match }) => ({ token, x: Number(match![1]), y: Number(match![2]) }));
  const minX = Math.min(...domain.map(point => point.x));
  const minY = Math.min(...domain.map(point => point.y));
  const spread = Math.max(1, ...domain.map(point => Math.max(point.x - minX, point.y - minY)));
  const scale = 96 / spread;
  const svg = canvas(150);
  line(svg, 'M125,14 V126 H244');
  const plot = domain.map(({ token, x, y }) => ({ token, x: 128 + (x - minX) * scale, y: 123 - (y - minY) * scale }));
  const selected = plot.filter(point => point.token.startsWith('*'));
  if (selected.length > 1) line(svg, selected.map((point, index) => `${index ? 'L' : 'M'}${point.x},${point.y}`).join(' '));
  for (const { token, x, y } of plot) {
    const { text, tone } = treatment(token);
    const group = svgNode('g', { class: `lesson-example-token${tone}` });
    const label = svgNode('text', { x: x + 23, y: y - 8 });
    label.textContent = text;
    group.append(svgNode('circle', { cx: x, cy: y, r: 4.5 }), label);
    svg.append(group);
  }
  return svg;
}

function intervalScene(rows: string[][]) {
  const intervals = rows.flat().map(token => token.match(/^([*!]?)\[(-?\d+),(-?\d+)(\]|\))$/));
  if (intervals.length < 2 || intervals.length > 6 || intervals.some(interval => !interval)) return;
  const values = intervals.map(match => ({ tone: match![1], start: Number(match![2]), end: Number(match![3]), closed: match![4] === ']' }));
  const low = Math.min(...values.map(value => value.start));
  const high = Math.max(...values.map(value => value.end));
  const at = (value: number) => 54 + 252 * (value - low) / Math.max(1, high - low);
  const svg = canvas(values.length * 30 + 35);
  const axis = values.length * 30 + 7;
  line(svg, `M42,${axis} H318`);
  for (const [index, value] of values.entries()) {
    const y = 19 + index * 30;
    const group = svgNode('g', { class: `lesson-example-token${treatment(value.tone).tone}` });
    group.append(svgNode('path', { d: `M${at(value.start)},${y} H${at(value.end)}` }));
    group.append(svgNode('circle', { cx: at(value.start), cy: y, r: 3.5 }),
      svgNode('circle', { cx: at(value.end), cy: y, r: 3.5, class: value.closed ? '' : 'lesson-open-endpoint' }));
    const label = svgNode('text', { x: (at(value.start) + at(value.end)) / 2, y: y + 11 });
    label.textContent = `[${value.start}, ${value.end}${value.closed ? ']' : ')'}`;
    group.append(label);
    svg.append(group);
  }
  return svg;
}

function drawStoryCell(width: number, setting?: StorySetting) {
  if (setting === 'station' || setting === 'vault') {
    return svgNode('path', { d: `M5 1 H${width - 5} Q${width - 1} 1 ${width - 1} 5 V12 Q${width - 9} 16 ${width - 1} 20 V27 Q${width - 1} 31 ${width - 5} 31 H5 Q1 31 1 27 V20 Q9 16 1 12 V5 Q1 1 5 1Z`, class: 'story-cell-body' });
  }
  if (setting === 'route') {
    return svgNode('rect', { width, height: 32, rx: 16, class: 'story-cell-body' });
  }
  if (setting === 'shelf') {
    return svgNode('path', { d: `M5 1 H${width - 4} Q${width - 1} 1 ${width - 1} 4 V26 H5 Q-2 26 2 31 H${width - 4} V27 M5 1 Q1 1 1 5 V28`, class: 'story-cell-body' });
  }
  if (setting === 'desk') {
    return svgNode('path', { d: `M2 1 H${width - 8} L${width - 1} 8 V31 H2Z`, class: 'story-cell-body' });
  }
  return svgNode('rect', { width, height: 32, rx: setting === 'workshop' || setting === 'market' ? 2 : 5, class: setting ? 'story-cell-body' : '' });
}

export function drawScene(scene: string, kind: SceneKind = 'board', width = 360, setting?: StorySetting) {
  const rows = scene.split(';').map(row => row.trim().split(/\s+/));
  const sceneGraphic = (kind === 'tree' ? treeScene(rows) : undefined) || coordinateScene(rows) || graphScene(rows) || intervalScene(rows);
  if (sceneGraphic) return sceneGraphic;
  const svg = canvas(16 + rows.length * 48, width);
  const grid = rows.length > 1 && rows[0].length > 1 && rows.every(row =>
    row.length === rows[0].length && row.every(token => /^(?:[*!%~])?[-\w·.?]{1,4}$/u.test(token)));
  const gridWidth = 46;
  rows.forEach((row, y) => {
    const entries = row.map(raw => {
      const { text, tone } = treatment(raw);
      const object = /^-?\d+$/.test(text) ? kind : 'board';
      return { text, width: grid ? gridWidth : Math.max(object === 'board' ? 26 : 37, 12 + text.length * 7.8), tone, object };
    });
    const total = entries.reduce((sum, entry) => sum + entry.width + 5, -5);
    const scale = Math.min(1, (width - 12) / total);
    const lane = svgNode('g', { transform: `translate(${(width - total * scale) / 2}, ${12 + y * 48}) scale(${scale}, 1)` });
    let cursor = 0;
    for (const { text, width, tone, object } of entries) {
      const token = svgNode('g', { transform: `translate(${cursor}, 0)` });
      const appearance = svgNode('g', { class: `lesson-example-token${tone}${object === 'coins' ? ' coin' : ''}` });
      const middle = width / 2;
      if (['→', '←', '↔'].includes(text)) {
        const right = text !== '←' ? ` M${width - 10},12 L${width - 4},16 L${width - 10},20` : '';
        const left = text !== '→' ? ' M10,12 L4,16 L10,20' : '';
        appearance.append(svgNode('path', { d: `M4,16 H${width - 4}${right}${left}` }));
      } else if (object === 'coins') {
        appearance.append(svgNode('circle', { cx: middle, cy: 16, r: 15 }),
          svgNode('circle', { cx: middle, cy: 16, r: 11, class: 'lesson-example-coin-rim' }));
      } else if (object === 'houses') {
        appearance.append(svgNode('polygon', { points: `${middle - 17},14 ${middle},0 ${middle + 17},14 ${middle + 13},14 ${middle + 13},32 ${middle - 13},32 ${middle - 13},14` }));
      } else if (text !== '↓' && text !== '=') {
        appearance.append(drawStoryCell(width, grid || text.length > 10 ? undefined : setting));
      }
      if (!['→', '←', '↔'].includes(text)) {
        const label = svgNode('text', { x: middle, y: object === 'houses' ? 20 : 17 });
        label.textContent = text;
        appearance.append(label);
      }
      token.append(appearance);
      lane.append(token);
      cursor += width + 5;
    }
    svg.append(lane);
  });
  return svg;
}

interface TraceBoard {
  label: string;
  values: (string | number)[];
  columns: number;
  rowLabels?: (string | number)[];
  columnLabels?: (string | number)[];
  indices?: boolean;
  active: number;
  related: number[];
  visited: number[];
}

export function renderTraceBoards(boards: TraceBoard[]) {
  const wrapper = document.createElement('div');
  wrapper.className = 'lesson-walkthrough';
  const token = (value: string | number) => String(value).replace(/[;\s]/g, '_');
  for (const board of boards) {
    const rows: string[] = [];
    const entry = (index: number) => {
      const tone = index === board.active ? '*' : board.related.includes(index) ? '%' : board.visited.includes(index) ? '~' : '';
      return tone + token(board.values[index]);
    };
    const columns = board.columnLabels ?? (board.indices ? Array.from({ length: board.columns }, (_, index) => index) : []);
    if (columns.length) rows.push([...(board.rowLabels ? ['·'] : []), ...columns.map(token)].join(' '));
    for (let i = 0; i < board.values.length; i += board.columns) {
      const labels = board.rowLabels ? [token(board.rowLabels[i / board.columns])] : [];
      const values = board.values.slice(i, i + board.columns).map((_, offset) => entry(i + offset));
      rows.push([...labels, ...values].join(' '));
    }
    const figure = document.createElement('figure');
    figure.className = 'lesson-example';
    const scroller = document.createElement('div');
    scroller.className = 'lesson-engine-scroll';
    const width = Math.max(360, (board.columns + Number(Boolean(board.rowLabels))) * 49);
    if (width > 360) {
      scroller.tabIndex = 0;
      scroller.setAttribute('aria-label', board.label);
    }
    const svg = drawScene(rows.join(';'), 'board', width);
    svg.style.minWidth = `${width > 360 ? width : 0}px`;
    svg.removeAttribute('aria-hidden');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `${board.label}. ${rows.map(row =>
      row.replace(/\*/g, 'current ').replace(/%/g, 'dependency ').replace(/~/g, 'visited ').replaceAll('_', ' ')).join('. ')}`);
    const title = document.createElement('figcaption');
    title.textContent = board.label;
    scroller.append(svg);
    figure.append(scroller, title);
    wrapper.append(figure);
  }
  return wrapper;
}

function accessibleScene(frame: ExampleFrame, kind?: SceneKind) {
  if (frame.picture) return renderStoryPicture(frame.picture, frame.scene);
  const svg = drawScene(frame.scene, kind, 360, frame.context?.setting);
  const alt = frame.scene.replace(/(^|[\s;])\*([^\s;])/g, '$1selected $2')
    .replace(/(^|[\s;])!([^\s;])/g, '$1excluded $2').replaceAll('_', ' ').replaceAll(';', '. ');
  if (frame.context && frame.chapter) return frameStoryScene(svg, alt, frame.context, frame.chapter);
  svg.removeAttribute('aria-hidden');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', alt);
  return svg;
}

export function exampleOpening(frame: ExampleFrame, kind?: SceneKind) {
  const figure = document.createElement('figure');
  figure.className = frame.picture || frame.context ? 'lesson-example lesson-story-example' : 'lesson-example';
  const caption = document.createElement('figcaption');
  caption.textContent = frame.explanation;
  figure.append(accessibleScene(frame, kind), caption);
  return figure;
}

export function renderWalkthrough(example: WorkedExample, onComplete: () => void) {
  const wrapper = document.createElement('div');
  wrapper.className = 'lesson-walkthrough';
  const stage = exampleOpening(example.frames[0], example.kind);
  const caption = stage.querySelector('figcaption')!;
  const controls = document.createElement('div');
  controls.className = 'learning-actions lesson-walkthrough-actions';
  const position = document.createElement('p');
  position.className = 'learning-muted';
  const answer = document.createElement('p');
  answer.className = 'lesson-example-answer';
  const last = example.frames.length - 1;
  let index = 0;
  let timer: ReturnType<typeof setInterval> | undefined;

  function control(text: string, handler: () => void) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'learning-button';
    button.textContent = text;
    button.addEventListener('click', handler);
    controls.append(button);
    return button;
  }

  function stop() {
    clearInterval(timer);
    timer = undefined;
    play.textContent = 'Play steps';
    caption.setAttribute('aria-live', 'polite');
  }

  function select(next: number) {
    index = next;
    const frame = example.frames[index];
    stage.replaceChild(accessibleScene(frame, example.kind), stage.firstChild!);
    caption.textContent = frame.explanation;
    position.textContent = `Step ${index + 1} of ${last + 1}`;
    answer.textContent = index === last ? `Answer: ${example.answer}` : '';
    previous.disabled = index === 0;
    nextButton.disabled = index === last;
    if (index === last) {
      stop();
      onComplete();
    }
  }

  const previous = control('‹ Previous step', () => { stop(); select(index - 1); });
  const play = control('Play steps', () => {
    if (timer !== undefined) { stop(); return; }
    if (index === last) select(0);
    play.textContent = 'Pause';
    caption.setAttribute('aria-live', 'off');
    timer = setInterval(() => {
      if (!wrapper.isConnected) { stop(); return; }
      select(index + 1);
    }, 2800);
  });
  const nextButton = control('Next step ›', () => { stop(); select(index + 1); });
  nextButton.classList.add('learning-primary');
  const reset = control('Restart', () => { stop(); select(0); });
  reset.setAttribute('aria-label', 'Restart example');
  caption.setAttribute('aria-live', 'polite');
  answer.setAttribute('role', 'status');
  wrapper.append(position, stage, controls, answer);
  select(0);
  return wrapper;
}
