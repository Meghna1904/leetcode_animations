import type { Prop, PropGroup, StoryPicture } from './stories.ts';
import type { StoryContext, StorySetting } from './story-context.ts';

const ns = 'http://www.w3.org/2000/svg';
const width = 360;

function node<K extends keyof SVGElementTagNameMap>(name: K, attrs: Record<string, number | string> = {}) {
  const el = document.createElementNS(ns, name);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
  return el;
}

const line = (d: string, className = 'story-line') => node('path', { d, class: className });

function text(x: number, y: number, content: string | number, className = 'story-label') {
  const label = node('text', { x, y, class: className });
  label.textContent = String(content);
  return label;
}

function icon(name: Prop, x: number, y: number, scale = 1) {
  const placement = node('g', { transform: `translate(${x} ${y}) scale(${scale})` });
  const shape = node('g', { class: `story-prop story-prop-${name}`, 'data-prop': name });
  const paint = (d: string, fill: string) => node('path', { d, fill });
  const dot = (cx: number, cy: number, r: number, fill: string) => node('circle', { cx, cy, r, fill });

  switch (name) {
    case 'person':
      shape.append(dot(0, -12, 5, '#ffd2a2'), paint('M-5 -15 Q0 -21 6 -15 L6 -13 H-6Z', '#dfff78'),
        paint('M-3 -6 H3 L5 5 H-5Z', '#c4e96d'), line('M-4 -4 L-9 2 M4 -4 L9 1 M-2 4 L-5 12 H-8 M2 4 L6 12 H9', 'story-person-limbs'));
      break;
    case 'monkey':
      shape.append(paint('M5 9 C23 17 26 3 17 5', 'none'), dot(-8, 1, 8, '#a56749'),
        dot(-11, -8, 4.5, '#a96e4d'), dot(10, -8, 4.5, '#a96e4d'), dot(0, -7, 12, '#a96e4d'),
        paint('M-9 -8 Q-8 -15 0 -10 Q8 -15 9 -8 Q11 3 0 4 Q-11 3 -9 -8Z', '#ffd7a7'),
        dot(-3, -7, 1.2, '#332019'), dot(3, -7, 1.2, '#332019'), line('M-3 -2 Q0 1 3 -2', 'story-prop-detail'),
        paint('M-10 6 Q-1 14 8 8 L6 13 H-10Z', '#8e583e'));
      break;
    case 'brick':
      shape.append(node('rect', { x: -12, y: -6, width: 24, height: 12, rx: 2, fill: '#dd7958' }),
        line('M-12 0 H12 M-3 -6 V0 M4 0 V6', 'story-prop-detail'));
      break;
    case 'ladder':
      shape.append(line('M-7 -13 V13 M7 -13 V13 M-7 -9 H7 M-7 -3 H7 M-7 3 H7 M-7 9 H7', 'story-ladder'));
      break;
    case 'banana':
      shape.append(paint('M-11 -7 Q-8 8 4 4 Q10 1 12 -9 L15 -7 Q14 7 5 10 Q-8 15 -14 -5Z', '#f6c952'),
        paint('M-10 -8 Q-4 3 5 0 Q9 -2 10 -11 L13 -9 Q13 3 6 6 Q-3 11 -13 -6Z', '#ffde7a'));
      break;
    case 'orange':
    case 'rotten':
      shape.append(dot(0, 1, 13, name === 'orange' ? '#f5a64b' : '#8c9860'),
        paint('M0 -9 Q1 -18 10 -16 Q10 -9 0 -9Z', '#a7c76d'), line('M0 -9 L-2 -15', 'story-prop-detail'));
      if (name === 'rotten') shape.append(dot(-4, -1, 2.3, '#554d39'), dot(4, 5, 2, '#554d39'), dot(6, -4, 1.5, '#554d39'));
      else shape.append(line('M-8 0 Q-8 -5 -3 -7', 'story-fruit-shine'));
      break;
    case 'boat':
      shape.append(paint('M-18 3 H18 L10 13 H-11Z', '#68bccb'), paint('M0 -15 V2 H-1 V-15Z', '#e3c18e'),
        paint('M1 -15 L14 1 H1Z', '#fff1c2'), paint('M-2 -10 L-11 1 H-2Z', '#94dce2'),
        line('M-20 16 Q-15 12 -10 16 T0 16 T10 16 T20 16', 'story-water'));
      break;
    case 'coin':
      shape.append(dot(0, 0, 14, '#f3c65c'), node('circle', { r: 10.5, class: 'story-coin-rim' }));
      break;
    case 'house':
      shape.append(paint('M-13 -1 H13 V13 H-13Z', '#8eafc9'), paint('M-16 -1 L0 -14 L16 -1Z', '#e19175'),
        paint('M-4 4 H3 V13 H-4Z', '#445d77'), paint('M6 3 H10 V7 H6Z', '#fff1ab'));
      break;
    case 'stone':
      shape.append(paint('M-17 5 -11 -5 8 -8 17 1 15 8 -11 9Z', '#869bad'),
        line('M-11 1 L-4 -3 H6', 'story-fruit-shine'));
      break;
  }
  placement.append(shape);
  return placement;
}

function canvas(height: number, theme: string, alt: string) {
  const svg = node('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': alt, class: `story-scene story-scene-${theme}`, focusable: 'false' });
  svg.append(node('rect', { width, height, rx: 10, class: 'story-sky' }));
  return svg;
}

function animatedPerson(x: number, y: number, fromX?: number, fromY?: number) {
  const actor = icon('person', x, y, 1.2);
  if (fromX !== undefined && fromY !== undefined) {
    const shape = actor.firstElementChild as SVGGElement;
    shape.classList.add('story-move');
    shape.style.setProperty('--story-from-x', `${(fromX - x) / 1.2}px`);
    shape.style.setProperty('--story-from-y', `${(fromY - y) / 1.2}px`);
  }
  return actor;
}

function cityScene(picture: Extract<StoryPicture, { kind: 'city' }>, alt: string) {
  const svg = canvas(234, 'city', alt);
  const ground = 172;
  const heights = [1, 3, 7, 8];
  const roofs = heights.map((height, i) => ({ x: 53 + 83 * i, y: ground - height * 12 }));
  svg.append(node('circle', { cx: 47, cy: 36, r: 13, class: 'story-moon' }),
    line('M19 61h38m47-25h51m48 13h32m73-9h24', 'story-cloud'),
    line(`M16 ${ground}H344`, 'story-ground'));
  roofs.forEach(({ x, y }, index) => {
    const chosen = index === picture.at;
    svg.append(node('rect', { x: x - 25, y, width: 50, height: ground - y, rx: 2, class: chosen ? 'story-building story-building-current' : 'story-building' }));
    for (let row = y + 10; row + 3 < ground; row += 13) {
      for (const offset of [-12, 0, 12]) svg.append(node('rect', { x: x + offset - 2, y: row, width: 5, height: 5, rx: 1, class: 'story-window' }));
    }
    svg.append(text(x, ground + 11, `Height ${heights[index]}`, 'story-small'));
  });
  picture.used.forEach((tool, index) => {
    const left = roofs[index];
    const right = roofs[index + 1];
    if (tool === 'brick') {
      const count = heights[index + 1] - heights[index];
      for (let i = 0; i < count; i++) svg.append(icon('brick', left.x + 31 + i * 10, left.y - 6 - i * 10, .5));
    } else {
      const start = { x: left.x + 23, y: left.y - 2 };
      const end = { x: right.x - 23, y: right.y - 2 };
      const slope = Math.atan2(end.y - start.y, end.x - start.x) * 180 / Math.PI;
      const rail = node('g', { transform: `translate(${start.x} ${start.y}) rotate(${slope})` });
      const length = Math.hypot(end.x - start.x, end.y - start.y);
      rail.append(line(`M0 -5 H${length} M0 5 H${length}`, 'story-ladder'));
      for (let x = 5; x < length; x += 8) rail.append(line(`M${x} -5 V5`, 'story-ladder'));
      svg.append(rail);
    }
  });
  const roof = roofs[picture.at];
  const previous = roofs[picture.at - 1];
  svg.append(animatedPerson(roof.x, roof.y - 15, previous?.x, previous && previous.y - 15));
  svg.append(node('rect', { x: 19, y: 196, width: 322, height: 28, rx: 6, class: 'story-supply' }),
    icon('brick', 52, 210, .76), text(106, 210, `Bricks left: ${picture.bricks}`),
    icon('ladder', 205, 210, .7), text(269, 210, `Ladders left: ${picture.ladder}`));
  return svg;
}

function stairsScene(picture: Extract<StoryPicture, { kind: 'stairs' }>, alt: string) {
  const svg = canvas(221, 'stairs', alt);
  const x = (step: number) => 56 + step * 82;
  const y = (step: number) => 168 - step * 38;
  svg.append(node('path', { d: 'M16 168 H97 V130 H179 V92 H261 V54 H344 V187 H16Z', class: 'story-stair-block' }),
    line('M16 168 H97 V130 H179 V92 H261 V54 H344', 'story-stair-edge'));
  for (let step = 0; step < 4; step++) {
    const label = picture.fees ? (step === 3 ? 'Free landing' : `Toll ${picture.fees[step]}`)
      : (step === 0 ? 'Ground' : `Stair ${step}`);
    svg.append(text(x(step), y(step) + 11, label, 'story-small'));
  }
  function route(steps: number[], style: string) {
    for (let index = 1; index < steps.length; index++) {
      const from = steps[index - 1];
      const to = steps[index];
      const mx = (x(from) + x(to)) / 2;
      const endX = x(to) - 8;
      const endY = y(to) - 15;
      svg.append(line(`M${x(from) + 4} ${y(from) - 13} Q${mx} ${y(to) - 37} ${endX} ${endY} m-6 -7 l6 7 -8 1`, style));
    }
  }
  if (picture.alternative) route(picture.alternative, 'story-route-alternative');
  if (picture.route) route(picture.route, 'story-route');
  const at = picture.route?.at(-1) ?? 0;
  const previous = picture.route?.at(-2);
  svg.append(animatedPerson(x(at), y(at) - 15, previous === undefined ? undefined : x(previous), previous === undefined ? undefined : y(previous) - 15),
    text(width / 2, 205, picture.tag));
  return svg;
}

function bananaScene(picture: Extract<StoryPicture, { kind: 'bananas' }>, alt: string) {
  const svg = canvas(206, 'bananas', alt);
  svg.append(icon('monkey', 47, 47, 1.65), text(117, 41, 'Koko', 'story-title'),
    text(153, 63, picture.rate ? `Tries ${picture.rate} bananas per hour` : 'Has 8 hours'));
  const piles = [3, 6, 7, 11];
  piles.forEach((count, index) => {
    const x = 60 + 80 * index;
    svg.append(node('rect', { x: x - 28, y: 95, width: 56, height: 43, rx: 5, class: 'story-crate' }),
      icon('banana', x, 100, 1.1), text(x, 127, count, 'story-label'));
    if (picture.hours) svg.append(text(x, 151, `${picture.hours[index]} h`, 'story-small'));
  });
  if (picture.hours) {
    const total = picture.hours.reduce((sum, hours) => sum + hours, 0);
    svg.append(text(width / 2, 182, `${total} hours • ${total <= 8 ? 'within the deadline' : 'past the deadline'}`, total <= 8 ? 'story-success' : 'story-warning'));
  } else svg.append(text(width / 2, 181, 'Four piles · one pile per hour'));
  return svg;
}

function stickScene(picture: Extract<StoryPicture, { kind: 'stick' }>, alt: string) {
  const svg = canvas(158, 'stick', alt);
  svg.append(text(width / 2, 26, picture.cuts.length ? 'Pieces on the workbench' : 'Pencil marks on the stick'));
  const start = 30;
  const unit = 42.8;
  const edges = [0, ...[...picture.cuts].sort((a, b) => a - b), 7];
  for (let index = 1; index < edges.length; index++) {
    const a = edges[index - 1];
    const b = edges[index];
    const x = start + a * unit + (a ? 3 : 0);
    const end = start + b * unit - (b === 7 ? 0 : 3);
    svg.append(node('rect', { x, y: 57, width: end - x, height: 25, rx: 4, class: 'story-wood' }),
      line(`M${x + 5} 71 Q${(x + end) / 2} 63 ${end - 5} 70`, 'story-wood-grain'));
    if (picture.cuts.length) svg.append(text((x + end) / 2, 70, b - a, 'story-wood-length'));
  }
  for (const mark of [0, 1, 3, 5, 7]) {
    const cut = picture.cuts.includes(mark);
    const x = start + mark * unit;
    if (mark !== 0 && mark !== 7) svg.append(line(`M${x} 48V88`, cut ? 'story-cut-made' : 'story-cut-mark'));
    svg.append(text(x, 101, mark, 'story-small'));
  }
  svg.append(text(width / 2, 132, `Total paid: ${picture.cost}`, 'story-success'));
  return svg;
}

function objectsScene(groups: PropGroup[], alt: string) {
  const svg = canvas(20 + 77 * groups.length, 'objects', alt);
  groups.forEach(({ label, items }, row) => {
    const y = 54 + row * 77;
    svg.append(text(width / 2, y - 28, label));
    const step = Math.min(78, 280 / Math.max(1, items.length));
    items.forEach(({ prop, value, dimmed }, index) => {
      const x = width / 2 + (index - (items.length - 1) / 2) * step;
      if (dimmed && prop === 'orange') svg.append(node('rect', { x: x - 15, y: y - 15, width: 30, height: 30, rx: 4, class: 'story-empty' }));
      else {
        const object = icon(prop, x, y, 1.1);
        if (dimmed) object.setAttribute('opacity', '.35');
        svg.append(object);
      }
      if (value) svg.append(text(x, y + (prop === 'coin' ? 0 : 22), value, prop === 'coin' ? 'story-coin-value' : 'story-small'));
    });
  });
  return svg;
}

function stonesScene(route: number[], alt: string) {
  const svg = canvas(156, 'objects', alt);
  const y = 100;
  const x = (index: number) => 52 + 85 * index;
  svg.append(node('rect', { x: 0, y: 100, width, height: 28, class: 'story-stream' }),
    line('M12 116q8-7 16 0t16 0m44 0q8-7 16 0t16 0m54 0q8-7 16 0t16 0m54 0q8-7 16 0t16 0m30 0q8-7 16 0', 'story-water'));
  for (const [index, value] of [2, 2, 0, 0].entries()) {
    svg.append(icon('stone', x(index), y, 1.4), text(x(index), 134, index === 3 ? '0 · Finish' : value));
  }
  for (let i = 1; i < route.length; i++) {
    const left = x(route[i - 1]);
    const right = x(route[i]);
    const bend = (left + right) / 2;
    svg.append(line(`M${left} 81 Q${bend} 29 ${right - 5} 76 m-8 -3 l8 3 -5 -8`, 'story-route'));
  }
  svg.append(text(width / 2, 25, 'Maximum jump length is printed below each stone', 'story-small'));
  const previous = route.at(-2);
  svg.append(animatedPerson(x(route.at(-1)!), y - 23, previous === undefined ? undefined : x(previous), previous === undefined ? undefined : y - 23));
  return svg;
}

function waterScene(walls: [number, number] | undefined, alt: string) {
  const svg = canvas(172, 'objects', alt);
  const ground = 132;
  const heights = [1, 4, 3, 2];
  const x = (index: number) => 57 + 82 * index;
  const y = (height: number) => ground - 22 * height;
  svg.append(line(`M23 ${ground}H337`, 'story-ground'));
  if (walls) {
    const [left, right] = walls;
    const level = Math.min(heights[left], heights[right]);
    const top = y(level);
    svg.append(node('rect', { x: x(left), y: top, width: x(right) - x(left), height: ground - top, class: 'story-stream' }),
      line(`M${x(left)} ${top}H${x(right)}`, 'story-water'),
      text((x(left) + x(right)) / 2, top + 12, `Water height ${level}`));
  }
  for (const [index, height] of heights.entries()) {
    const wallClass = !walls ? 'story-wall' : walls.includes(index) ? 'story-active-wall' : 'story-wall story-wall-muted';
    svg.append(line(`M${x(index)} ${ground}V${y(height)}`, wallClass),
      text(x(index), ground + 13, height));
  }
  return svg;
}

function booksScene(picture: Extract<StoryPicture, { kind: 'books' }>, alt: string) {
  const svg = canvas(188, 'books', alt);
  const colors = ['#e28d6e', '#94aacc', '#c393b6', '#d8b56d', '#79ae9f'];
  const x = (index: number) => 62 + 59 * index;
  svg.append(text(width / 2, 22, 'Find book 13'), line('M27 136 H333', 'story-shelf'));
  for (const [index, value] of [2, 5, 9, 13, 20].entries()) {
    const group = node('g', { opacity: index < picture.from || index > picture.to ? .35 : 1 });
    const top = index === picture.at ? 63 : 76;
    group.append(node('rect', { x: x(index) - 17, y: top, width: 34, height: 57, rx: 4, fill: colors[index] }),
      node('path', { d: `M${x(index) - 11} ${top + 8}h22 m-22 40h22`, class: 'story-book-detail' }),
      text(x(index), top + 29, value, 'story-coin-value'), text(x(index), 150, index, 'story-small'));
    svg.append(group);
  }
  if (picture.at !== undefined) {
    const middle = x(picture.at);
    svg.append(node('circle', { cx: middle, cy: 47, r: 10, class: 'story-magnifier' }),
      line(`M${middle + 7} 54 l8 8`, 'story-magnifier'));
  }
  svg.append(text(width / 2, 172, `Candidate indices: ${picture.from} to ${picture.to}`, 'story-small'));
  return svg;
}

export function renderStoryPicture(picture: StoryPicture, alt: string) {
  switch (picture.kind) {
    case 'city': return cityScene(picture, alt);
    case 'stairs': return stairsScene(picture, alt);
    case 'bananas': return bananaScene(picture, alt);
    case 'stick': return stickScene(picture, alt);
    case 'objects': return objectsScene(picture.groups, alt);
    case 'stones': return stonesScene(picture.route, alt);
    case 'water': return waterScene(picture.walls, alt);
    case 'books': return booksScene(picture, alt);
  }
}

function settingProp(setting: StorySetting) {
  const shape = node('g', { class: `story-setting-prop story-setting-prop-${setting}`, 'data-story-setting': setting, transform: 'translate(30 28)' });
  switch (setting) {
    case 'shelf':
      shape.append(node('rect', { x: -12, y: -11, width: 10, height: 22, rx: 2 }),
        node('rect', { x: 1, y: -8, width: 11, height: 19, rx: 2 }), line('M-15 13H15 M-8 -6H-5 M5 -3H9', 'story-setting-detail'));
      break;
    case 'route':
      shape.append(line('M-13 8 C-1 13 -7 -12 4 -9 L13 2', 'story-setting-detail'),
        node('circle', { cx: -13, cy: 8, r: 3 }), node('circle', { cx: 13, cy: 2, r: 3 }));
      break;
    case 'workshop':
      shape.append(node('rect', { x: -13, y: -6, width: 26, height: 16, rx: 3 }),
        line('M-6 -6V-10H6V-6 M-13 1H13 M0 0V4', 'story-setting-detail'));
      break;
    case 'market':
      shape.append(node('path', { d: 'M-12 -4H12L9 11H-9Z' }), line('M-6 -4Q0 -19 6 -4 M-5 1V7 M0 1V7 M5 1V7', 'story-setting-detail'));
      break;
    case 'field':
      shape.append(node('path', { d: 'M-14 10 L-3 -8 L3 1 L8 -4 L15 10Z' }),
        node('circle', { cx: 8, cy: -10, r: 3 }), line('M-7 -1L-3 -8 1 -2', 'story-setting-detail'));
      break;
    case 'station':
      shape.append(node('circle', { r: 12 }), line('M0 -6V1L5 4', 'story-setting-detail'));
      break;
    case 'desk':
      shape.append(node('rect', { x: -10, y: -13, width: 20, height: 26, rx: 3 }),
        line('M-5 -7H5 M-5 -2H5 M-5 3H2 M-5 8H5', 'story-setting-detail'));
      break;
    case 'vault':
      shape.append(node('path', { d: 'M-14 -7H14V-3 Q7 0 14 4V8H-14V4 Q-7 0 -14 -3Z' }),
        line('M-5 -3H5 M-5 2H2', 'story-setting-detail'));
      break;
  }
  return shape;
}

export function frameStoryScene(art: SVGElement, alt: string, context: StoryContext, chapter: string) {
  const [, , , height] = (art.getAttribute('viewBox') ?? '0 0 360 100').split(' ').map(Number);
  const svg = canvas(66 + height * .94, context.setting, alt);
  const board = node('g', { transform: 'translate(11 53) scale(.94)' });
  board.append(...art.children);
  svg.append(settingProp(context.setting),
    text(53, 22, context.title, 'story-context-title'),
    text(53, 38, chapter, 'story-context-chapter'),
    node('rect', { x: 10, y: 50, width: 340, height: height * .94 + 5, rx: 7, class: 'story-board-inset' }),
    board);
  return svg;
}
