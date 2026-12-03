globalThis.DsaLearningWorkspace = (() => {
  const panels = ['Overview', 'Learn', 'Visualize', 'Practice', 'Notes', 'History'];
  const modeKey = 'dsa_learning_mode';
  const prompts = [
    ['understanding', 'My understanding', 'What is the problem asking me to find?'],
    ['approach', 'My initial approach', 'Write down your thinking before looking at the solution.'],
    ['observations', 'Mistakes and observations', 'What went wrong? What did I learn?'],
  ];

  function element(tag, className = '', text = '') {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }

  function button(label, action, emphasized = false) {
    const node = element('button', `learning-button${emphasized ? ' learning-primary' : ''}`, label);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }

  function renderBoards(boards) {
    const wrapper = element('div', 'learning-boards');
    for (const board of boards) {
      const section = element('section', 'learning-board');
      section.append(element('h3', '', board.label));
      const scroller = element('div', 'learning-board-scroll');
      scroller.tabIndex = 0;
      scroller.setAttribute('aria-label', board.label);
      scroller.setAttribute('role', 'group');
      const grid = element('div', 'learning-cells');
      grid.style.setProperty('--learning-columns', board.columns + (board.rowLabels ? 1 : 0));
      if (board.columnLabels) {
        if (board.rowLabels) grid.append(element('span', 'learning-axis'));
        for (const label of board.columnLabels) grid.append(element('span', 'learning-axis', String(label)));
      }
      board.values.forEach((value, index) => {
        if (board.rowLabels && index % board.columns === 0) grid.append(element('span', 'learning-axis', String(board.rowLabels[index / board.columns])));
        const cell = element('div', 'learning-cell');
        const display = element('span', 'learning-value', String(value));
        const state = index === board.active ? 'current' : board.related.includes(index) ? 'related' : board.visited.includes(index) ? 'visited'
          : board.type === 'state' ? (value === '?' ? 'pending' : 'computed') : 'input-value';
        display.classList.add(`learning-${state}`);
        cell.append(display);
        if (board.indices && index < board.columns) cell.append(element('small', '', String(index)));
        grid.append(cell);
      });
      scroller.append(grid);
      section.append(scroller);
      wrapper.append(section);
    }
    return wrapper;
  }

  function stateLegend() {
    const legend = element('ul', 'learning-legend');
    for (const [role, label] of [['current', 'Current cell'], ['dependency', 'Dependency'], ['visited', 'Visited']]) {
      const item = element('li', '', label);
      const swatch = element('span', `learning-svg-key learning-svg-key-${role}`);
      swatch.setAttribute('aria-hidden', 'true');
      item.prepend(swatch);
      legend.append(item);
    }
    return legend;
  }

  function getMode() {
    try {
      return sessionStorage.getItem(modeKey);
    } catch {
      return null;
    }
  }

  function mount(root, options) {
    const { problem, pattern, definition, lesson, example, getLessonProgress, saveLessonProgress, getNotes, saveNotes,
      getHistory, logAttempt, listAnimations, addAnimation, imageOptions, initialPanel } = options;
    const number = problem.number || definition?.number;
    const title = number ? `${number}. ${problem.name}` : problem.name;
    const heading = element('h1', '', title);
    heading.tabIndex = -1;
    const difficulty = { E: 'Easy', M: 'Medium', H: 'Hard' }[problem.d] || problem.d;
    const badge = element('span', `diff-badge diff-${problem.d}`, difficulty);
    const header = element('header', 'learning-header');
    const headerLine = element('div', 'learning-header-line');
    headerLine.append(heading, badge);
    const platform = problem.platform ? DsaCustomProblems.platforms[problem.platform] : 'LeetCode';
    const classification = [...new Set((problem.platform ? [platform, problem.topic, problem.rating && `Rating ${problem.rating}`]
      : [pattern.name, definition?.pattern]).filter(Boolean))].join(' · ');
    const classificationLabel = element('p', 'learning-muted', classification);
    header.append(headerLine, classificationLabel);

    const tabList = element('div', 'learning-tabs');
    tabList.setAttribute('role', 'tablist');
    tabList.setAttribute('aria-label', 'Problem workspace');
    const panel = element('div', 'learning-panel');
    panel.id = 'learning-panel';
    panel.setAttribute('role', 'tabpanel');
    panel.tabIndex = 0;
    const tabs = panels.map((name, index) => {
      const tab = button(name, () => show(name));
      tab.id = `learning-tab-${index}`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      tabList.append(tab);
      return tab;
    });
    tabList.addEventListener('keydown', event => {
      const index = tabs.indexOf(event.target);
      const offset = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      const target = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
        : offset ? (index + offset + tabs.length) % tabs.length : -1;
      if (index < 0 || target < 0) return;
      event.preventDefault();
      show(panels[target]);
      tabs[target].focus();
    });

    const draft = {};
    let revealed = false;
    let independent = Boolean(example && getMode() === 'independent');
    classificationLabel.hidden = independent;
    let independentTraceRevealed = false;
    const canShowTrace = () => independent ? independentTraceRevealed : revealed;
    const moveTo = name => {
      show(name);
      tabs[panels.indexOf(name)].focus();
    };
    const tutorial = example && DsaLessons.create({
      lesson, example, initialMode: independent ? 'independent' : 'guided', getProgress: getLessonProgress, saveProgress: saveLessonProgress,
      setMode: mode => {
        independent = mode === 'independent';
        independentTraceRevealed = false;
        classificationLabel.hidden = independent;
        try { sessionStorage.setItem(modeKey, mode); } catch { /* Apply the mode for this view. */ }
      },
      launch: () => {
        if (independent) independentTraceRevealed = true;
        else revealed = true;
        moveTo('Visualize');
      },
      tryInput: definition ? root => algorithmTrace(root, true) : undefined,
      stopInput: () => stop(),
    });
    let trace = definition?.run(new Map(definition.fields.map(field => [field.name, String(field.value)])));
    let inputs = new Map(definition?.fields.map(field => [field.name, String(field.value)]));
    let activePanel = '';
    let refreshSavedAnimations;
    let refreshImages;
    let step = 0;
    let practiceStep = 0;
    let practiceAnswer = '';
    let timer = null;
    let speed = 1;

    const stop = () => {
      clearInterval(timer);
      timer = null;
    };

    const solveLink = element('a', 'learning-button', `Solve on ${platform} ↗`);
    solveLink.href = problem.url;
    solveLink.target = '_blank';
    solveLink.rel = 'noopener';

    function notesForm(fields, message, withImages = false) {
      const form = element('form', 'learning-form');
      const note = getNotes();
      if (message) form.append(element('p', 'learning-muted', message));
      for (const [key, label, placeholder] of fields) {
        const field = element('label', 'learning-note');
        const input = element('textarea');
        input.rows = 3;
        input.name = key;
        input.maxLength = key === 'text' ? 20000 : 6000;
        input.placeholder = placeholder;
        input.value = draft[key] ?? (key === 'text' ? note.text : note.workspace?.[key]) ?? '';
        input.addEventListener('input', () => { draft[key] = input.value; });
        field.append(element('strong', '', label), input);
        form.append(field);
      }
      const save = element('button', 'learning-button learning-primary', 'Save notes');
      save.type = 'submit';
      const status = element('span', 'learning-muted');
      status.setAttribute('role', 'status');
      const actions = element('div', 'learning-actions');
      actions.append(save, status);
      if (withImages) {
        const gallery = DsaQuestionImages.createGallery(form, imageOptions);
        form.append(gallery.root);
        refreshImages = gallery.refresh;
      }
      form.append(actions);
      form.addEventListener('submit', event => {
        event.preventDefault();
        const data = new FormData(form);
        const changes = Object.fromEntries(fields.filter(([key]) => Object.hasOwn(draft, key)).map(([key]) => [key, data.get(key)]));
        if (Object.keys(changes).length && !saveNotes(changes)) return;
        for (const key of Object.keys(changes)) delete draft[key];
        status.textContent = 'Notes saved.';
      });
      return form;
    }

    function reveal() {
      if (independent) independentTraceRevealed = true;
      else revealed = true;
      show(activePanel);
      panel.focus();
    }

    function overview() {
      panel.append(element('h2', '', 'Problem-solving workspace'));
      if (example) panel.append(element('p', '', lesson?.statement || example.statement), button('Open the lesson', () => moveTo('Learn'), true));
      panel.append(notesForm(prompts));
      const actions = element('div', 'learning-actions');
      actions.append(solveLink, button('Log solve', () => logAttempt('solve')));
      if (trace && !canShowTrace()) actions.append(button('Reveal explanation', reveal));
      panel.append(actions);
      if (!trace || !canShowTrace()) return;
      const explanation = element('section', 'learning-explanation');
      explanation.append(element('h2', '', 'Approach'), element('p', '', trace.explanation), button('Open visualization', () => moveTo('Visualize')));
      panel.append(explanation);
    }

    function inputForm(onSuccess) {
      const form = element('form', 'learning-inputs');
      for (const field of definition.fields) {
        const label = element('label', 'learning-input');
        const input = element(field.options ? 'select' : 'input');
        if (field.options) {
          for (const [value, caption] of Object.entries(field.options)) {
            const option = element('option', '', caption);
            option.value = value;
            input.append(option);
          }
        } else {
          input.type = field.type || 'text';
          input.required = !field.optional;
          if (field.type === 'number') {
            input.min = field.min;
            input.max = field.max;
          } else {
            input.maxLength = 240;
            input.autocomplete = 'off';
          }
        }
        input.name = field.name;
        input.value = inputs.get(field.name);
        const caption = element('span', '', field.label);
        caption.id = `learning-input-${field.name}`;
        input.setAttribute('aria-labelledby', caption.id);
        label.append(caption, input);
        form.append(label);
      }
      const run = element('button', 'learning-button', 'Apply input');
      run.type = 'submit';
      const error = element('p', 'learning-error');
      error.setAttribute('role', 'status');
      form.append(run, error);
      form.addEventListener('submit', event => {
        event.preventDefault();
        const next = new FormData(form);
        try {
          trace = definition.run(next);
        } catch (failure) {
          error.textContent = failure.message;
          return;
        }
        inputs = new Map(next);
        practiceStep = step = 0;
        practiceAnswer = '';
        error.textContent = '';
        stop();
        onSuccess();
      });
      return form;
    }

    function algorithmTrace(target, inline = false) {
      const screen = element('div', 'learning-visualizer');
      const stage = element('div');
      const java = element('div');
      const withJava = !inline && lesson && trace.steps.some(frame => frame.phase || frame.phases);
      const explanation = element('div', 'learning-explanation learning-step-explanation');
      const actions = element('div', 'learning-playback');
      const slider = element('input', 'learning-scrubber');
      slider.type = 'range';
      slider.min = '0';
      slider.setAttribute('aria-label', 'Visualization step');
      const counter = element('span', 'learning-step-count');
      counter.setAttribute('role', 'status');
      const previous = button('‹ Previous', () => go(step - 1));
      const next = button('Next ›', () => go(step + 1), true);
      const play = button('Play', () => {
        if (timer !== null) stop();
        else {
          if (step === trace.steps.length) step = 0;
          start();
        }
        draw();
      });
      const speedLabel = element('label', 'learning-speed', 'Speed');
      const speedSelect = element('select');
      for (const value of [0.5, 1, 1.5, 2]) {
        const option = element('option', '', `${value}×`);
        option.value = value;
        speedSelect.append(option);
      }
      speedSelect.value = speed;
      speedSelect.addEventListener('change', () => {
        speed = Number(speedSelect.value);
        if (timer !== null) start();
      });
      speedLabel.append(speedSelect);
      actions.append(button('Reset', () => go(0)), previous, play, next, speedLabel);
      function draw() {
        const frame = trace.steps[step - 1];
        const lines = frame ? [...frame.lines] : [trace.explanation];
        if (step === trace.steps.length) lines.push(`Answer: ${trace.answer}. ${trace.summary}`);
        const boards = frame?.boards || trace.initial;
        stage.replaceChildren(DsaLessons.renderTraceBoards(boards));
        for (const scroller of stage.querySelectorAll('.lesson-engine-scroll')) {
          const current = scroller.querySelector('.lesson-example-token.selected');
          if (!current || scroller.scrollWidth <= scroller.clientWidth) continue;
          const bounds = scroller.getBoundingClientRect();
          const cell = current.getBoundingClientRect();
          if (cell.right > bounds.right) scroller.scrollLeft += cell.right - bounds.right + 8;
        }
        explanation.replaceChildren(...lines.map(line => element('p', '', line)));
        if (withJava) {
          const phases = frame?.phases ?? (frame?.phase ? [frame.phase] : []);
          const finishing = step === trace.steps.length && !frame?.returns;
          const codeLines = java.querySelectorAll('.lesson-code-line');
          codeLines.forEach((line, index) => {
            const phase = lesson.java[index].phase;
            const active = phases.includes(phase) || (finishing && phase === 'return');
            line.classList.toggle('lesson-code-active', active);
            if (active) line.setAttribute('aria-current', 'step');
            else line.removeAttribute('aria-current');
          });
        }
        slider.max = trace.steps.length;
        slider.value = step;
        slider.setAttribute('aria-valuetext', `${step} of ${trace.steps.length}`);
        counter.textContent = `${step} / ${trace.steps.length}`;
        previous.disabled = step === 0;
        next.disabled = step === trace.steps.length;
        play.textContent = timer === null ? 'Play' : 'Pause';
      }
      function go(index) {
        stop();
        step = index;
        draw();
      }
      function start() {
        stop();
        timer = setInterval(() => {
          if (!screen.isConnected) { stop(); return; }
          step++;
          if (step === trace.steps.length) stop();
          draw();
        }, 1000 / speed);
      }
      slider.addEventListener('input', () => go(Number(slider.value)));
      screen.append(stateLegend());
      screen.append(stage, explanation, slider, counter, actions);
      if (withJava) {
        const details = element('details', 'lesson-details');
        details.append(element('summary', '', 'Java code alongside the trace'), java);
        java.append(DsaLessons.renderJava(lesson.java));
        screen.append(details);
      }
      target.append(inputForm(draw), screen);
      draw();
    }

    function savedAnimationGallery() {
      const section = element('section', 'learning-saved-animations');
      const header = element('div', 'learning-saved-header');
      header.append(element('h2', '', 'Saved animations'), button('Add an animation', addAnimation));
      const list = element('ul', 'learning-animation-list');
      const player = element('div');
      const empty = element('p', 'learning-muted', 'No saved animations for this problem yet.');
      section.append(header, empty, list, player);
      let current;
      let snapshot;

      function refresh() {
        const saved = listAnimations();
        const version = saved.map(animation => `${animation.id}:${animation.ts}`).join(',');
        if (version === snapshot) return;
        snapshot = version;
        if (!saved.some(animation => animation.id === current)) {
          current = undefined;
          player.replaceChildren();
        }
        empty.hidden = saved.length > 0;
        list.replaceChildren();
        for (const animation of saved) {
          const item = element('li');
          const play = button(animation.title, () => {
            if (current === animation.id) return;
            stop();
            current = animation.id;
            const frame = element('iframe', 'learning-animation-frame');
            frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals allow-popups');
            frame.setAttribute('referrerpolicy', 'no-referrer');
            frame.title = animation.title;
            frame.srcdoc = animation.html;
            player.replaceChildren(frame);
            list.querySelectorAll('button').forEach(other => {
              other.setAttribute('aria-pressed', String(other === play));
            });
          });
          play.setAttribute('aria-pressed', String(animation.id === current));
          item.append(play);
          if (animation.desc) item.append(element('p', 'learning-muted', animation.desc));
          list.append(item);
        }
      }
      refreshSavedAnimations = refresh;
      refresh();
      return section;
    }

    function visualize() {
      if (independent && !canShowTrace() && (example || trace || listAnimations().length)) {
        const locked = element('section', 'learning-locked');
        locked.append(element('h2', '', 'Visualization is hidden'), element('p', '', 'Try solving the problem before viewing the animation.'),
          button('Reveal visualizations', reveal, true), button('Add an animation', addAnimation));
        panel.append(locked);
        return;
      }
      if (example) panel.append(element('h2', '', 'Worked example'), DsaLessons.renderWalkthrough(example, () => {}));
      if (trace) {
        const details = element('details', 'lesson-details lesson-custom-input');
        const mount = element('div', 'learning-panel');
        details.append(element('summary', '', 'Animate with your own input'), mount);
        details.open = revealed;
        if (details.open) algorithmTrace(mount);
        details.addEventListener('toggle', () => {
          if (details.open && !mount.childElementCount) algorithmTrace(mount);
          if (!details.open) stop();
        });
        panel.append(details);
      }
      panel.append(savedAnimationGallery());
    }

    function practice() {
      if (independent && !canShowTrace()) {
        panel.append(element('h2', '', 'Independent practice'), notesForm(prompts, 'Try a solution by hand and record your reasoning.'), button('Reveal step predictions', reveal));
        return;
      }
      panel.append(element('h2', '', 'Predict the next step'));
      if (!trace) {
        panel.append(element('p', 'learning-muted', 'Prediction exercises are available for problems with a built-in visualization.'));
        return;
      }
      const exercise = element('section', 'learning-visualizer');
      panel.append(inputForm(draw), exercise);
      function draw() {
        if (practiceStep === trace.steps.length) {
          exercise.replaceChildren(element('h3', '', 'Practice complete'), button('Start again', () => {
            practiceStep = 0;
            practiceAnswer = '';
            draw();
            exercise.querySelector('button')?.focus();
          }));
          return;
        }
        const frame = trace.steps[practiceStep];
        const previous = frame.before || trace.steps[practiceStep - 1]?.boards || trace.initial;
        const { challenge } = frame;
        const correct = practiceAnswer === challenge.answer;
        const choices = element('div', 'learning-choices');
        const feedback = element('p', correct ? 'learning-correct' : 'learning-muted', correct ? 'Correct.' : practiceAnswer ? 'Try again.' : '');
        feedback.setAttribute('role', 'status');
        feedback.tabIndex = -1;
        for (const choice of challenge.options) {
          const option = button(choice, () => {
            practiceAnswer = choice;
            draw();
            exercise.querySelector('[role="status"]')?.focus();
          }, correct && choice === challenge.answer);
          option.disabled = correct;
          choices.append(option);
        }
        const heading = element('h3', '', challenge.prompt);
        heading.tabIndex = -1;
        exercise.replaceChildren(element('p', 'learning-muted', `Step ${practiceStep + 1} of ${trace.steps.length}`), heading, renderBoards(previous));
        if (frame.context) exercise.append(element('p', 'learning-muted', frame.context));
        exercise.append(choices, feedback);
        if (correct) exercise.append(button(practiceStep + 1 === trace.steps.length ? 'Finish practice' : 'Next question', () => {
          practiceStep++;
          practiceAnswer = '';
          draw();
          (exercise.querySelector('[tabindex="-1"]') || exercise.querySelector('button'))?.focus();
        }, true));
      }
      draw();
    }

    function history() {
      const { attempts, status, due } = getHistory();
      panel.append(element('h2', '', 'Attempt history'));
      const summary = element('div', 'learning-history-summary');
      summary.append(element('strong', '', status));
      if (due) summary.append(element('span', 'learning-muted', `Next review ${due}`));
      panel.append(summary, element('p', 'learning-muted', 'Mastery requires two consecutive reviews solved without help.'));
      if (attempts.length === 0) panel.append(element('p', 'learning-muted', 'No attempts logged for this problem yet.'));
      else {
        const list = element('ol', 'learning-history');
        for (const attempt of attempts) {
          const row = element('li');
          row.append(element('strong', '', `${attempt.kind} · ${attempt.outcome}`), element('span', 'learning-muted', attempt.detail));
          list.append(row);
        }
        panel.append(list);
      }
      const actions = element('div', 'learning-actions');
      actions.append(button('Log solve', () => logAttempt('solve')));
      if (attempts.length) actions.append(button('Log review', () => logAttempt('review')));
      panel.append(actions);
    }

    function show(name) {
      stop();
      refreshSavedAnimations = undefined;
      refreshImages = undefined;
      activePanel = name;
      const activeIndex = panels.indexOf(name);
      tabs.forEach((tab, index) => {
        tab.tabIndex = index === activeIndex ? 0 : -1;
        tab.setAttribute('aria-selected', String(index === activeIndex));
      });
      panel.setAttribute('aria-labelledby', tabs[activeIndex].id);
      panel.replaceChildren();
      if (name === 'Overview') overview();
      if (name === 'Learn') {
        if (tutorial) tutorial.render(panel);
        else {
          panel.append(element('h2', '', 'No curated lesson yet'), element('p', 'learning-muted', 'Use Notes to save your reasoning and worked examples.'));
          if (listAnimations().length) panel.append(button('View saved animations', () => moveTo('Visualize')));
        }
      }
      if (name === 'Visualize') visualize();
      if (name === 'Practice') practice();
      if (name === 'Notes') panel.append(element('h2', '', 'Problem notes'), notesForm([['text', 'Additional notes', 'Save an edge case, alternative approach, or reminder.']], '', true));
      if (name === 'History') history();
    }

    root.replaceChildren(header, tabList, panel);
    show(initialPanel || 'Overview');
    return {
      dispose: stop,
      show: name => { if (name !== activePanel) show(name); },
      focus: () => heading.focus({ preventScroll: true }),
      refreshHistory: () => { if (activePanel === 'History') show('History'); },
      refreshAnimations: () => refreshSavedAnimations?.(),
      refreshImages: () => refreshImages?.(),
    };
  }

  return { mount };
})();
