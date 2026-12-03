import { mergeLessonProgress, validLessonProgress } from '../../shared/lesson-progress.js';
import * as customProblems from '../../shared/custom-problems.js';
import * as questionImages from '../../shared/question-images.js';
import { createGallery, encodeImage } from './problem-attachments.ts';
import type { LessonProgress } from '../../shared/lesson-progress.js';
import { coinChange } from './coin-change.ts';
import { climbingStairs, minCostClimbingStairs } from './stair-lessons.ts';
import { houseRobber, houseRobberII } from './house-lessons.ts';
import { coinChangeII, partition } from './sum-lessons.ts';
import { jumpGame, uniquePaths } from './path-lessons.ts';
import { renderIllustrations } from './illustrations.ts';
import { exampleOpening, renderTraceBoards, renderWalkthrough } from './walkthrough.ts';
import { getWorkedExample } from './worked-examples.ts';
import type { WorkedExample } from './worked-examples.ts';
import type { JavaLine, Lesson, Question } from './schema.ts';

const lessons: Record<string, Lesson> = {
  'coin-change': coinChange,
  'climbing-stairs': climbingStairs,
  'min-cost-climbing-stairs': minCostClimbingStairs,
  'house-robber': houseRobber,
  'house-robber-ii': houseRobberII,
  'coin-change-ii': coinChangeII,
  'partition-equal-subset-sum': partition,
  'unique-paths': uniquePaths,
  'jump-game': jumpGame,
};

type Mode = 'guided' | 'independent';
interface Options {
  lesson?: Lesson;
  example: WorkedExample;
  initialMode?: Mode;
  getProgress: () => LessonProgress | undefined;
  saveProgress: (section: string, complete?: boolean) => boolean;
  setMode: (mode: Mode) => void;
  launch: () => void;
  tryInput?: (root: HTMLElement) => void;
  stopInput: () => void;
}

function node<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function action(text: string, onClick?: () => void, primary = false) {
  const button = node('button', text, `learning-button${primary ? ' learning-primary' : ''}`);
  button.type = 'button';
  if (onClick) button.addEventListener('click', onClick);
  return button;
}

function list(entries: string[]) {
  const container = node('ul', '', 'lesson-list');
  container.append(...entries.map(entry => node('li', entry)));
  return container;
}

function focusHeading(heading: HTMLElement) {
  heading.tabIndex = -1;
  heading.focus();
}

function normalize(value: string) {
  return value.normalize('NFKC').trim().toLowerCase().replace(/−/g, '-').replace(/\s+/g, ' ');
}

export function renderJava(lines: JavaLine[], phases: string[] = []) {
  const source = node('pre', '', 'lesson-code');
  source.tabIndex = 0;
  source.setAttribute('aria-label', 'Java implementation');
  const code = node('code');
  lines.forEach((line, index) => {
    const row = node('span', '', 'lesson-code-line');
    const number = node('span', String(index + 1), 'lesson-code-number');
    number.setAttribute('aria-hidden', 'true');
    row.append(number, document.createTextNode(line.code));
    if (line.phase && phases.includes(line.phase)) {
      row.classList.add('lesson-code-active');
      row.setAttribute('aria-current', 'step');
    }
    code.append(row, document.createTextNode('\n'));
  });
  source.append(code);
  return source;
}

function takeaways(lesson: Lesson) {
  const content = node('div', '', 'lesson-copy');
  content.append(node('h3', 'Time and space'), node('p', lesson.complexity),
    node('h3', 'Common mistakes and edge cases'), list(lesson.mistakes));
  return content;
}

function related(lesson: Lesson) {
  const items = node('ul', '', 'lesson-related');
  for (const entry of lesson.related) {
    const link = node('a', entry.title);
    link.href = `#problem/${entry.slug}`;
    const item = node('li');
    item.append(link, node('p', entry.prompt, 'learning-muted'));
    items.append(item);
  }
  const practice = node('section', '', 'lesson-copy');
  practice.append(node('h3', 'Practice on your own'), items);
  return practice;
}

function ask(question: Question, onResolve: (message: string) => void) {
  const form = node('form', '', 'lesson-question');
  const field = node('fieldset');
  field.append(node('legend', question.prompt));
  let input: HTMLInputElement | null = null;
  if (question.options) {
    for (const option of question.options) {
      const label = node('label', '', 'lesson-option');
      const radio = node('input');
      radio.type = 'radio';
      radio.name = 'answer';
      radio.value = option;
      label.append(radio, document.createTextNode(option));
      field.append(label);
    }
  } else {
    input = node('input', '', 'lesson-answer');
    input.name = 'answer';
    input.autocomplete = 'off';
    input.maxLength = 100;
    input.setAttribute('aria-label', 'Your answer');
    if (/^\d+$/.test(question.answer)) input.inputMode = 'numeric';
    field.append(input);
  }
  const feedback = node('p', '', 'lesson-feedback');
  feedback.setAttribute('role', 'status');
  const hints = node('ol', '', 'lesson-hints');
  hints.setAttribute('aria-label', 'Hints');
  hints.setAttribute('aria-live', 'polite');
  let hintCount = 0;
  const hint = action('Show hint 1', () => {
    hints.append(node('li', question.hints[hintCount++]));
    if (hintCount === question.hints.length) {
      reveal.focus();
      hint.disabled = true;
    } else hint.textContent = `Show hint ${hintCount + 1}`;
  });
  const reveal = action('Reveal answer', () => onResolve('Answer walkthrough'));
  const check = action('Check answer', undefined, true);
  check.type = 'submit';
  const actions = node('div', '', 'learning-actions');
  actions.append(check, hint, reveal);
  form.append(field, actions, feedback, hints);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const answer = String(new FormData(form).get('answer') ?? '');
    if (!answer.trim()) {
      feedback.textContent = 'Enter or choose an answer first.';
      (input || field.querySelector('input'))?.focus();
    } else if (normalize(answer) === normalize(question.answer)) {
      onResolve('Correct');
    } else {
      const misconception = Object.entries(question.misconceptions ?? {}).find(([value]) => normalize(value) === normalize(answer));
      feedback.textContent = misconception?.[1] ?? question.feedback;
    }
  });
  return form;
}

function create(options: Options) {
  const { lesson, example, getProgress, saveProgress, setMode, launch } = options;
  const statement = lesson?.statement ?? example.statement;
  const route = [...(lesson?.sections ?? [{ id: 'concept', title: 'Understand the problem' }]),
    { id: 'example', title: 'Worked example' }];
  let current: string | undefined;
  let mode: Mode = options.initialMode ?? 'guided';
  let independentRevealed = false;
  let activeRoot: HTMLElement;
  let feedbackLabel = '';

  function optionalInput() {
    if (!options.tryInput) return;
    const details = node('details', '', 'lesson-details lesson-custom-input');
    const mount = node('div', '', 'learning-panel');
    details.append(node('summary', 'Try an animation with your own input'), mount);
    details.addEventListener('toggle', () => {
      if (details.open && !mount.childElementCount) options.tryInput?.(mount);
      if (!details.open) options.stopInput();
    });
    return details;
  }

  function navigate(id: string) {
    current = id;
    feedbackLabel = '';
    saveProgress(id);
    draw(true);
  }

  function draw(focus = false) {
    options.stopInput();
    const area = node('div', '', 'lesson-shell');
    const modes = node('div', '', 'lesson-modes');
    modes.setAttribute('role', 'group');
    modes.setAttribute('aria-label', 'Learning mode');
    for (const [value, title] of [['guided', 'Guided Learning'], ['independent', 'Independent Practice']] as const) {
      const button = action(title, () => {
        if (mode === value) return;
        mode = value;
        independentRevealed = false;
        setMode(mode);
        draw(true);
      });
      button.setAttribute('aria-pressed', String(mode === value));
      modes.append(button);
    }
    area.append(modes);
    activeRoot.replaceChildren(area);
    if (mode === 'independent') {
      const heading = node('h2', 'Solve it independently');
      const work = node('div', '', 'lesson-copy lesson-independent');
      work.append(heading, node('p', statement), node('p', 'Try a small example by hand. Use the Notes tab to save your approach.'));
      if (independentRevealed) {
        for (const step of lesson?.sections ?? []) {
          work.append(node('h3', step.title), ...step.body.map(paragraph => node('p', paragraph)));
          if (step.illustrations) work.append(renderIllustrations(step.illustrations));
          work.append(node('p', step.question.explanation),
            ...(step.after ?? []).map(paragraph => node('p', paragraph)));
          if (step.afterIllustrations) work.append(renderIllustrations(step.afterIllustrations));
        }
        work.append(node('h3', 'Worked example'), renderWalkthrough(example, () => {}));
        const input = optionalInput();
        if (input) work.append(input);
        if (lesson) work.append(takeaways(lesson), related(lesson));
      } else {
        work.append(action('Reveal the worked example', () => {
          independentRevealed = true;
          draw(true);
        }));
      }
      area.append(work);
      if (focus) focusHeading(heading);
      return;
    }

    const progress = getProgress();
    const completed = new Set(progress?.completed ?? []);
    if (completed.has('java')) completed.add('example');
    const complete = route.every(step => completed.has(step.id));
    const available = current ?? (progress?.section === 'java' ? 'example' : progress?.section);
    const index = Math.max(0, route.findIndex(step => step.id === available));
    const active = route[index];
    const layout = node('div', '', 'lesson-layout');
    const navigation = node('nav', '', 'lesson-path');
    navigation.setAttribute('aria-label', 'Learning path');
    const sections = node('ol');
    const pathHeading = node('strong', 'Learning path');
    navigation.append(pathHeading, sections);
    for (const step of route) {
      const item = node('li');
      const link = action(step.title, () => navigate(step.id));
      if (step.id === active.id) link.setAttribute('aria-current', 'step');
      if (completed.has(step.id)) {
        const tick = node('span', '✓', 'lesson-tick');
        tick.setAttribute('aria-hidden', 'true');
        link.setAttribute('aria-label', `${step.title}, complete`);
        link.append(tick);
      }
      item.append(link);
      sections.append(item);
    }
    const completion = node('p', complete ? 'Lesson complete' : '', 'lesson-complete');
    completion.setAttribute('role', 'status');
    navigation.append(completion);

    const article = node('article', '', 'lesson-copy');
    const heading = node('h2', active.title);
    article.append(heading);
    if (index === 0) {
      if (example.story) {
        article.append(node('p', example.story, 'lesson-story-setup'));
      }
      article.append(node('p', statement, 'lesson-intro'));
      if (!lesson) article.append(exampleOpening(example.frames[0], example.kind));
    }
    if (index === 0 && lesson) {
      const definitions = node('details', '', 'lesson-details');
      definitions.append(node('summary', 'Concepts to know'));
      const terms = node('dl');
      for (const concept of lesson.prerequisites) terms.append(node('dt', concept.term), node('dd', concept.explanation));
      definitions.append(terms);
      article.append(definitions);
    }
    const section = lesson?.sections[index];
    if (section) {
      article.append(...section.body.map(paragraph => node('p', paragraph)));
      if (section.illustrations) article.append(renderIllustrations(section.illustrations));
      const review = node('div', '', 'lesson-question-area');
      article.append(review);
      const explain = (label: string, moveFocus: boolean) => {
        const answerHeading = node('h3', label);
        review.replaceChildren(answerHeading, node('p', section.question.explanation),
          ...(section.after ?? []).map(paragraph => node('p', paragraph)));
        if (section.afterIllustrations) review.append(renderIllustrations(section.afterIllustrations));
        if (section.launch) review.append(action('Open the visualization', launch));
        if (moveFocus) focusHeading(answerHeading);
      };
      if (completed.has(section.id)) explain(feedbackLabel || 'Walkthrough', false);
      else review.append(ask(section.question, label => {
        feedbackLabel = label;
        if (saveProgress(section.id, true)) {
          draw();
          const nextHeading = activeRoot.querySelector<HTMLElement>('.lesson-question-area h3');
          if (nextHeading) focusHeading(nextHeading);
        } else explain(label, true);
      }));
    } else if (active.id === 'example') {
      article.append(renderWalkthrough(example, () => {
        if (completed.has('example') || !saveProgress('example', true)) return;
        completed.add('example');
        const currentStep = navigation.querySelector('[aria-current="step"]');
        currentStep?.setAttribute('aria-label', 'Worked example, complete');
        if (route.every(step => completed.has(step.id))) completion.textContent = 'Lesson complete';
      }));
      const input = optionalInput();
      if (input) article.append(input);
      if (lesson) article.append(takeaways(lesson), related(lesson));
    }

    const controls = node('div', '', 'learning-actions lesson-controls');
    if (index > 0) controls.append(action('‹ Previous section', () => navigate(route[index - 1].id)));
    if (section && completed.has(section.id)) controls.append(action('Next section ›', () => navigate(route[index + 1].id), true));
    if (active.id === 'concept') controls.append(action('See how to solve it', () => {
      saveProgress('concept', true);
      navigate('example');
    }, true));
    if (controls.childElementCount) article.append(controls);
    layout.append(navigation, article);
    area.append(layout);
    if (focus) focusHeading(heading);
  }

  return { render(root: HTMLElement) { activeRoot = root; current = undefined; draw(); } };
}

Object.assign(globalThis, {
  DsaCustomProblems: customProblems,
  DsaQuestionImages: { ...questionImages, createGallery, encodeImage },
  DsaLessons: {
    get: (slug: string) => Object.hasOwn(lessons, slug) ? lessons[slug] : undefined,
    getExample: getWorkedExample,
    create, renderJava, renderTraceBoards, renderWalkthrough, mergeLessonProgress, validLessonProgress,
  },
});

const app = document.createElement('script');
app.src = '/app.js';
document.body.append(app);
