globalThis.DsaLearningEngines = (() => {
  function integers(value, { min, max, limit, name }) {
    const tokens = value.trim().split(/[,\s]+/);
    const integer = min < 0 ? /^-?\d+$/ : /^\d+$/;
    if (!value.trim() || tokens.length > limit || tokens.some(token => !integer.test(token))) {
      throw new Error(`${name} needs 1–${limit} whole numbers.`);
    }
    const values = tokens.map(Number);
    if (values.some(number => number < min || number > max)) {
      throw new Error(`${name} values must be between ${min} and ${max}.`);
    }
    return values;
  }

  function matrix(value, min, max) {
    const rows = value.trim().split(/[;\n]+/).map(row => integers(row, { min, max, limit: 8, name: 'Each row' }));
    if (rows.length > 6 || rows.some(row => row.length !== rows[0].length)) {
      throw new Error('Use at most 6 rows with the same number of values in each row. Separate rows with semicolons or new lines.');
    }
    return rows;
  }

  function numberField(name, label, value, min, max) {
    return { name, label, value, min, max, type: 'number' };
  }

  function readNumber(values, field) {
    return integers(values.get(field.name), { ...field, limit: 1, name: field.label })[0];
  }

  function board(label, values, columns, active = -1, related = [], visited = [], indices = false, type = 'input') {
    return { label, values: values.map(value => value ?? '?'), columns, active: active < values.length ? active : -1, related, visited, indices, type };
  }

  function stateBoard(label, values, columns, active = -1, related = [], indices = false) {
    return board(label, values.map(displayState), columns, active, related, [], indices, 'state');
  }

  function displayState(value) {
    if (value === true) return 'Yes';
    if (value === false) return 'No';
    if (value === Infinity || value === -Infinity) return '–';
    return value;
  }

  function trace(initial, title, explanation, summary) {
    return { initial, steps: [], title, explanation, summary };
  }

  function question(prompt, answer, alternatives = []) {
    const options = [...new Set([answer, ...alternatives].map(String))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    return { prompt, answer: String(answer), options };
  }

  const houseValues = { name: 'houses', label: 'House values', value: '2, 7, 9, 3, 1' };
  const ringValues = { ...houseValues, value: '2, 3, 2, 8' };

  function robberyRange(nums, first, last, label) {
    const dp = [0, ...Array(last - first + 1).fill(null)];
    const available = nums.map((value, i) => i < first || i > last ? '×' : value);
    const rows = (k = -1, dependencies = []) => [
      board('House values · × means excluded', available, nums.length, k > 0 ? first + k - 1 : -1, [], [], true),
      stateBoard(label, dp, dp.length, k, dependencies, true),
    ];
    return { rows, dp };
  }

  function solveRobberyRange(result, nums, first, last, range, phaseForFirst) {
    for (let index = first; index <= last; index++) {
      const k = index - first + 1;
      const older = Math.max(0, k - 2);
      const take = nums[index] + range.dp[older];
      const skip = range.dp[k - 1];
      const before = k === 1 ? range.rows() : undefined;
      range.dp[k] = Math.max(take, skip);
      result.steps.push({
        phase: k === 1 ? phaseForFirst : 'update',
        before,
        boards: range.rows(k, [...new Set([older, k - 1])]),
        lines: [
          `Taking house ${index} excludes its immediate predecessor. Add ${nums[index]} to the best eligible earlier total ${range.dp[older]} to get ${take}.`,
          `Skipping it keeps the previous prefix total ${skip}. Keep the larger total, ${range.dp[k]}.`,
        ],
        challenge: question(`What is the best total for the first ${k} house(s) in this range?`, range.dp[k], [take, skip, range.dp[k] + 1]),
      });
    }
    return range.dp.at(-1);
  }

  function houseRobber(values) {
    const nums = sequence(values, houseValues, { max: 100 });
    const range = robberyRange(nums, 0, nums.length - 1, 'Best total by prefix length');
    const result = trace(range.rows(), 'House Robber', 'The last house is either taken or skipped. Compare the best legal total in both cases.', 'The last prefix covers the whole street.');
    result.answer = solveRobberyRange(result, nums, 0, nums.length - 1, range, 'base');
    return result;
  }

  function houseRobberII(values) {
    const nums = sequence(values, ringValues, { max: 100 });
    const last = nums.length - 1;
    const withoutLast = robberyRange(nums, 0, Math.max(0, last - 1), 'Best total without the last house');
    const result = trace(last ? withoutLast.rows() : inputArray('Single house', nums, -1), 'House Robber II',
      'The first and last houses are neighbors. Run the straight-street calculation once with each endpoint excluded.',
      'Keep the larger range total. A single house can be taken directly.');
    if (!last) {
      result.answer = nums[0];
      result.steps.push({ phase: 'single', returns: true, boards: inputArray('Single house', nums, 0),
        lines: ['With one house there is no other house to conflict with it. Take its value.'],
        challenge: question('What is the best total for the single house?', nums[0], [0, nums[0] + 1]) });
      return result;
    }
    const withoutFirst = robberyRange(nums, 1, last, 'Best total without the first house');
    const firstTotal = solveRobberyRange(result, nums, 0, last - 1, withoutLast, 'update');
    const secondTotal = solveRobberyRange(result, nums, 1, last, withoutFirst, 'update');
    result.answer = Math.max(firstTotal, secondTotal);
    result.steps.push({
      phase: 'return', boards: [stateBoard('Exclude last · Exclude first', [firstTotal, secondTotal], 2)],
      lines: [`The ranges are alternative cases. Compare ${firstTotal} and ${secondTotal} rather than adding them.`],
      challenge: question('Which total works best on the circular street?', result.answer, [firstTotal, secondTotal, firstTotal + secondTotal]),
    });
    return result;
  }

  const coinAmount = numberField('amount', 'Target amount', 11, 0, 24);

  function coinChange(values) {
    const coins = [...new Set(integers(values.get('coins'), { min: 1, max: 24, limit: 8, name: 'Coin values' }))];
    const amount = readNumber(values, coinAmount);
    const dp = [0, ...Array(amount).fill(null)];
    const rows = (active = -1, dependencies = []) => [
      board('Coin values', coins, coins.length),
      stateBoard('Minimum coins by amount (– means unreachable)', dp, dp.length, active, dependencies, true),
    ];
    const result = trace(rows(), 'Coin Change', 'For each amount, try every coin that fits. Take one coin plus the best result for the remaining amount. A remainder that is unreachable contributes no candidate.', 'The target cell gives the minimum coin count. An unreachable target has answer −1.');
    for (let total = 0; total <= amount; total++) {
      const dependencies = total === 0 ? [] : coins.filter(coin => coin <= total).map(coin => total - coin);
      const candidates = dependencies.map(index => dp[index] + 1);
      dp[total] = total === 0 ? 0 : Math.min(...candidates);
      const answer = Number.isFinite(dp[total]) ? dp[total] : 'Unreachable';
      result.steps.push({
        phase: total === 0 ? 'base' : 'update',
        boards: rows(total, dependencies),
        lines: total === 0 ? ['Amount 0 requires zero coins.'] : [
          ...dependencies.map(index => Number.isFinite(dp[index])
            ? `Take coin ${total - index}, then finish amount ${index} in ${dp[index]} more coin(s): 1 + ${dp[index]} = ${dp[index] + 1}.`
            : `Coin ${total - index} leaves amount ${index}, which is unreachable. Skip that choice.`),
          Number.isFinite(dp[total]) ? `Keep the smallest candidate: dp[${total}] = ${answer}.`
            : `No fitting coin leaves a payable remainder. Amount ${total} stays unreachable.`,
        ],
        challenge: question(`What is the minimum coin count for amount ${total}?`, answer, ['Unreachable', 0, 1, ...candidates.filter(Number.isFinite), Number.isFinite(answer) ? answer + 1 : 2]),
      });
    }
    result.answer = Number.isFinite(dp[amount]) ? dp[amount] : -1;
    return result;
  }

  const countAmount = numberField('amount', 'Target amount', 5, 0, 24);
  const coinKinds = { name: 'coins', label: 'Coin values', value: '1, 2, 5' };

  function coinChangeII(values) {
    const coins = [...new Set(sequence(values, coinKinds, { min: 1, max: 24, limit: 8 }))];
    const amount = readNumber(values, countAmount);
    const width = amount + 1;
    const dp = Array((coins.length + 1) * width).fill(null);
    for (let a = 1; a < width; a++) dp[a] = 0;
    const rows = (active = -1, kind = -1, dependencies = []) => [
      ...inputArray('Denominations', coins, kind),
      stateBoard('Combination counts · each row allows one more denomination', dp, width, active, dependencies, true),
    ];
    const result = trace(rows(), 'Coin Change II',
      'Separate combinations that skip the newest denomination from those that use it at least once. The groups are disjoint.',
      'Read the target column of the last row.');
    dp[0] = 1;
    result.steps.push({
      phase: 'base', boards: rows(0), lines: ['With no denominations, the empty payment is the one way to make zero.'],
      challenge: question('How many payments make zero with no coins?', 1, [0, 2]),
    });
    coins.forEach((coin, index) => {
      const rowStart = (index + 1) * width;
      for (let a = 0; a <= amount; a++) {
        const cell = rowStart + a;
        const skipIndex = cell - width;
        const canUse = a >= coin;
        const skipped = dp[skipIndex];
        const used = canUse ? dp[cell - coin] : 0;
        dp[cell] = skipped + used;
        result.steps.push({
          phase: 'update',
          boards: rows(cell, index, canUse ? [skipIndex, cell - coin] : [skipIndex]),
          lines: [`Skip coin ${coin}: borrow ${skipped} combination(s) from the previous row.`,
            canUse ? `Use coin ${coin}: remove one copy, then read the ${used} combination(s) for amount ${a - coin} in this same row. More copies are allowed.`
              : `Coin ${coin} cannot fit inside amount ${a}, so only the skip group contributes.`,
            `Add the disjoint groups: ${skipped} + ${used} = ${dp[cell]}.`],
          challenge: question(`How many ways make amount ${a} using the first ${index + 1} denomination(s)?`, dp[cell], [skipped, used, dp[cell] + 1]),
        });
      }
    });
    result.answer = dp.at(-1);
    return result;
  }

  function gridTrace(input, options) {
    const height = input.length;
    const width = input[0].length;
    const dp = Array(height * width).fill(null);
    const states = index => [
      ...(options.showInput ? [board('Input grid', input.flat(), width, index)] : []),
      stateBoard(options.label, dp, width, index, index < 0 ? [] : dependencies(index)),
    ];
    function dependencies(index) {
      return [index >= width ? index - width : -1, index % width ? index - 1 : -1].filter(cell => cell >= 0);
    }
    const result = trace(states(-1), options.title, options.explanation, 'Read the answer from the bottom-right DP cell.');
    for (let index = 0; index < dp.length; index++) {
      const row = Math.floor(index / width);
      const column = index % width;
      const previous = dependencies(index).map(cell => dp[cell]);
      const { value, calculation } = options.cell(input[row][column], previous);
      dp[index] = value;
      result.steps.push({
        phases: options.phases?.(row, column),
        boards: states(index),
        lines: [`Cell [${row}, ${column}]${previous.length ? ` receives ${previous.join(' and ')} from its highlighted neighbors` : ' is the starting cell'}.`, calculation],
        challenge: question(`What should dp[${row}][${column}] contain?`, value, [...previous, value + 1, Math.max(0, value - 1)]),
      });
    }
    result.answer = dp.at(-1);
    return result;
  }

  const pathRows = numberField('rows', 'Rows', 3, 1, 6);
  const pathColumns = numberField('columns', 'Columns', 4, 1, 8);

  function uniquePaths(values) {
    const height = readNumber(values, pathRows);
    const width = readNumber(values, pathColumns);
    return gridTrace(Array.from({ length: height }, () => Array(width).fill(0)), {
      title: 'Unique Paths', label: 'Number of paths to each cell',
      phases: (row, column) => row || column ? [row && 'above', column && 'left'].filter(Boolean) : ['base'],
      explanation: 'The first cell has one path. Every other cell adds the path counts from its upper and left neighbors when they exist.',
      cell(_, neighbors) {
        const value = neighbors.length ? neighbors.reduce((sum, count) => sum + count, 0) : 1;
        return { value, calculation: neighbors.length ? `${neighbors.join(' + ')} = ${value}` : 'Start with 1 path.' };
      },
    });
  }

  function minimumPath(values) {
    return gridTrace(matrix(values.get('grid'), 0, 99), {
      title: 'Minimum Path Sum', label: 'Cheapest path to each cell', showInput: true,
      explanation: 'To reach a cell, pay its cost plus the cheaper path from above or left. The starting cell costs its own value.',
      cell(cost, neighbors) {
        const value = cost + (neighbors.length ? Math.min(...neighbors) : 0);
        return { value, calculation: neighbors.length ? `${cost} + min(${neighbors.join(', ')}) = ${value}` : `Start with cost ${cost}.` };
      },
    });
  }

  function partition(values) {
    const nums = integers(values.get('numbers'), { min: 1, max: 12, limit: 8, name: 'Numbers' });
    const total = nums.reduce((sum, value) => sum + value, 0);
    const target = Math.floor(total / 2);
    if (target > 24) throw new Error('For this visualization, keep the sum at 49 or below.');
    const width = target + 1;
    const dp = Array((nums.length + 1) * width).fill(null);
    dp[0] = true;
    for (let sum = 1; sum < width; sum++) dp[sum] = false;
    const rows = (active = -1, item = -1, related = []) => [
      board('Numbers', nums, nums.length, item, [], [], true),
      stateBoard('Reachable sums · each row uses one more number', dp, width, active, related, true),
    ];
    const result = trace(rows(), 'Partition Equal Subset Sum', 'Use 0/1 knapsack to decide whether a subset reaches half the total. For each cell, skip the current number or use it once and check the remaining sum in the previous row.', 'The bottom-right cell answers whether half the total is reachable.');
    if (total % 2) {
      result.steps.push({ phase: 'odd', returns: true, boards: rows(), lines: [`Total ${total} is odd. An equal split is impossible.`], challenge: question(`Can an odd total of ${total} split equally?`, 'No', ['Yes']) });
      result.answer = 'No';
      return result;
    }
    nums.forEach((number, item) => {
      for (let sum = 0; sum <= target; sum++) {
        const skip = item * width + sum;
        const take = sum >= number ? skip - number : -1;
        const cell = skip + width;
        dp[cell] = dp[skip] || (take >= 0 && dp[take]);
        result.steps.push({
          phase: 'update',
          boards: rows(cell, item, take < 0 ? [skip] : [skip, take]),
          lines: [`Considering the first ${item + 1} number${item ? 's' : ''}, can we reach sum ${sum}?`,
            `Skip ${number}: ${dp[skip] ? 'yes' : 'no'}. ${take < 0 ? 'The number is greater than the target sum.' : `Take ${number}: ${dp[take] ? 'yes' : 'no'}.`}`,
            `dp[${item + 1}][${sum}] = ${dp[cell] ? 'Yes' : 'No'}`],
          challenge: question(`Can the first ${item + 1} value${item ? 's' : ''} reach sum ${sum}?`, dp[cell] ? 'Yes' : 'No', ['Yes', 'No']),
        });
      }
    });
    result.answer = dp.at(-1) ? 'Yes' : 'No';
    return result;
  }

  function tableTrace({ width, height = 1, title, label, explanation, summary, update, answer, inputs, axes, reverse = false }) {
    const dp = Array(width * height).fill(null);
    const isTable = height > 1 || Boolean(axes);
    const rows = (index = -1, dependencies = [], inputIndex = index) => [
      ...(inputs?.(inputIndex) || []),
      { ...stateBoard(label, dp, width, index, dependencies, !isTable), ...(axes || {}) },
    ];
    const result = trace(rows(), title, explanation, summary);
    for (let step = 0; step < dp.length; step++) {
      const index = reverse ? dp.length - 1 - step : step;
      const row = Math.floor(index / width);
      const column = index % width;
      const { value, dependencies = [], lines, inputIndex, phase } = update(dp, index, row, column);
      dp[index] = value;
      const cell = isTable ? `dp[${row}][${column}]` : `dp[${column}]`;
      const alternatives = typeof value === 'boolean' ? ['Yes', 'No'] : [0, 1, Number.isFinite(value) ? value + 1 : 2,
        ...dependencies.slice(0, 3).map(dependency => displayState(dp[dependency]))];
      result.steps.push({
        phase,
        boards: rows(index, dependencies, inputIndex),
        lines: [...lines, `${cell} = ${displayState(value)}`],
        challenge: question(`What should ${cell} contain?`, displayState(value), alternatives),
      });
    }
    result.answer = displayState(answer ? answer(dp) : dp.at(-1));
    return result;
  }

  function textField(name, label, value, optional = false) {
    return { name, label, value, optional };
  }

  function sequence(values, field, options = {}) {
    return integers(values.get(field.name), { min: 0, max: 99, limit: 12, name: field.label, ...options });
  }

  function word(values, field, pattern = /^[a-z]*$/i) {
    const value = values.get(field.name).trim();
    if ((!value && !field.optional) || value.length > 12 || !pattern.test(value)) {
      throw new Error(`${field.label} ${field.optional ? 'can be empty or contain' : 'needs'} up to 12 ${pattern.source.includes('0-9') ? 'digits' : 'letters'}.`);
    }
    return value;
  }

  function inputArray(label, values, index) {
    return [board(label, values, values.length, index, [], [], true)];
  }

  const stairCount = numberField('stairs', 'Number of stairs', 6, 1, 12);

  function climbingStairs(values) {
    const stairs = readNumber(values, stairCount);
    return tableTrace({
      width: stairs + 1, title: 'Climbing Stairs', label: 'Ways to reach each stair',
      explanation: 'The last move climbs one or two stairs. Add the ways to reach the two possible starting points for that move.',
      summary: 'The last cell counts all ways to reach the top.',
      update(dp, index) {
        if (index < 2) return { phase: index ? 'first' : 'ground', value: 1, lines: [index === 0 ? 'There is one way to stay on the ground: take no steps.' : 'Take one step to reach stair 1.'] };
        return { phase: 'update', value: dp[index - 1] + dp[index - 2], dependencies: [index - 1, index - 2],
          lines: [`Reach stair ${index} from ${index - 1} with a single step or from ${index - 2} with a double step.`, `${dp[index - 1]} + ${dp[index - 2]}`] };
      },
    });
  }

  const stairCosts = textField('costs', 'Step costs', '10, 15, 20');

  function minCostClimbingStairs(values) {
    const cost = sequence(values, stairCosts, { max: 999 });
    if (cost.length < 2) throw new Error('Enter at least two priced steps.');
    return tableTrace({
      width: cost.length + 1, title: 'Min Cost Climbing Stairs', label: 'Cheapest cost to arrive at each step',
      explanation: 'At each arrival, compare the two possible departure steps. Add the fee for the step you leave.',
      summary: 'The last slot represents the free landing beyond the priced steps.',
      inputs: () => inputArray('Fees paid when leaving a step', cost, -1),
      update(dp, i) {
        if (i < 2) return { phase: 'base', value: 0, lines: [`Starting at step ${i} is allowed, so arrival costs zero.`] };
        const one = dp[i - 1] + cost[i - 1];
        const two = dp[i - 2] + cost[i - 2];
        return { phase: 'update', value: Math.min(one, two), dependencies: [i - 1, i - 2],
          lines: [`A one-step jump costs ${dp[i - 1]} + ${cost[i - 1]} = ${one}. A two-step jump costs ${dp[i - 2]} + ${cost[i - 2]} = ${two}.`,
            'Both reach the same step, so keep the cheaper arrival.'] };
      },
    });
  }

  const lisNumbers = textField('numbers', 'Numbers', '10, 9, 2, 5, 3, 7, 101, 18');

  function increasingSubsequence(values) {
    const nums = sequence(values, lisNumbers, { min: -200, max: 200 });
    return tableTrace({
      width: nums.length, title: 'Longest Increasing Subsequence', label: 'Longest increasing subsequence ending here',
      explanation: 'Look back at earlier values smaller than the current value. Extend the best subsequence ending at one of those positions.',
      summary: 'Take the largest value anywhere in the DP row.',
      inputs: index => inputArray('Input array', nums, index), answer: dp => Math.max(...dp),
      update(dp, index) {
        const dependencies = Array.from({ length: index }, (_, previous) => previous).filter(previous => nums[previous] < nums[index]);
        const best = Math.max(0, ...dependencies.map(previous => dp[previous]));
        return { value: best + 1, dependencies,
          lines: [dependencies.length ? `${nums[index]} can extend subsequences ending at indices ${dependencies.join(', ')}. Best earlier length: ${best}.` : `Start a subsequence with ${nums[index]}.`] };
      },
    });
  }

  const breakText = textField('text', 'Text to split', 'leetcode');
  const dictionary = textField('dictionary', 'Dictionary words', 'leet, code');

  function wordBreak(values) {
    const text = word(values, breakText);
    const words = [...new Set(values.get(dictionary.name).trim().split(/[,\s]+/))];
    if (words.length > 12 || words.some(value => !/^[a-z]{1,12}$/i.test(value))) throw new Error('Enter 1–12 dictionary words separated by commas.');
    return tableTrace({
      width: text.length + 1, title: 'Word Break', label: 'Can the prefix of this length be split?',
      explanation: 'A prefix is reachable if you can remove a dictionary word from its end and the prefix before that word was reachable.',
      summary: 'The final cell tells whether the whole string can be split.',
      inputs: index => inputArray('Text', [...text], index - 1),
      update(dp, index) {
        if (index === 0) return { value: true, lines: ['The empty prefix needs no words.'] };
        const matches = words.filter(candidate => text.slice(0, index).endsWith(candidate));
        const dependencies = matches.map(candidate => index - candidate.length);
        return { value: dependencies.some(previous => dp[previous]), dependencies,
          lines: [matches.length ? `Matching endings: ${matches.join(', ')}. Check the prefixes before them.` : 'No dictionary word ends at this position.'] };
      },
    });
  }

  const subarrayNumbers = textField('numbers', 'Numbers', '-2, 1, -3, 4, -1, 2, 1, -5, 4');

  function maximumSubarray(values) {
    const nums = sequence(values, subarrayNumbers, { min: -99 });
    return tableTrace({
      width: nums.length, title: 'Maximum Subarray', label: 'Best subarray sum ending here',
      explanation: 'Kadane’s recurrence chooses between starting a new subarray at the current value and extending the best subarray ending one position earlier.',
      summary: 'The largest value in the DP row is the best sum over all ending positions.',
      inputs: index => inputArray('Input array', nums, index), answer: dp => Math.max(...dp),
      update(dp, index) {
        const number = nums[index];
        if (index === 0) return { value: number, lines: [`The only subarray ending here contains ${number}.`] };
        return { value: Math.max(number, dp[index - 1] + number), dependencies: [index - 1],
          lines: [`Start at ${number}, or extend ${dp[index - 1]} + (${number}) = ${dp[index - 1] + number}.`] };
      },
    });
  }

  const decodeDigits = textField('digits', 'Digit string', '226');

  function decodeWays(values) {
    const text = word(values, decodeDigits, /^[0-9]+$/);
    return tableTrace({
      width: text.length + 1, title: 'Decode Ways', label: 'Decodings of each prefix',
      explanation: 'A nonzero final digit can stand alone. A final pair can add another set of decodings when the pair represents 10 through 26.',
      summary: 'The final cell counts decodings of the entire digit string.', inputs: index => inputArray('Digits', [...text], index - 1),
      update(dp, index) {
        if (!index) return { value: 1, lines: ['The empty prefix has one decoding.'] };
        const last = text[index - 1];
        const pair = Number(text.slice(index - 2, index));
        const dependencies = [];
        if (last !== '0') dependencies.push(index - 1);
        if (index >= 2 && pair >= 10 && pair <= 26) dependencies.push(index - 2);
        return { value: dependencies.reduce((sum, previous) => sum + dp[previous], 0), dependencies,
          lines: [`${last === '0' ? 'A zero cannot stand alone.' : `The digit ${last} can stand alone.`} ${index >= 2 && pair >= 10 && pair <= 26 ? `The pair ${pair} is also valid.` : 'There is no valid final pair.'}`] };
      },
    });
  }

  const brainQuestions = textField('questions', 'Questions (points, skip; points, skip)', '3, 2; 4, 3; 4, 4; 2, 5');

  function brainpower(values) {
    const questions = matrix(values.get(brainQuestions.name), 0, 99);
    if (questions.some(row => row.length !== 2)) throw new Error('Each question needs exactly two values: points and the number of questions to skip.');
    const count = questions.length;
    return tableTrace({
      width: count + 1, title: 'Solving Questions With Brainpower', label: 'Best points starting from each question', reverse: true,
      explanation: 'Work backward. Skipping leaves the next question available. Solving earns its points and jumps over the required cooldown questions.',
      summary: 'Read the best possible score from dp[0].', answer: dp => dp[0],
      inputs: index => [board('Question · points / skip', questions.map(([points, skip]) => `${points} / ${skip}`), count, index, [], [], true)],
      update(dp, index) {
        if (index === count) return { value: 0, lines: ['After the last question there are no points left to earn.'] };
        const [points, skip] = questions[index];
        const next = Math.min(count, index + skip + 1);
        return { value: Math.max(dp[index + 1], points + dp[next]), dependencies: [index + 1, next],
          lines: [`Skip for ${dp[index + 1]} points, or solve for ${points} + ${dp[next]} by jumping to question ${next}.`] };
      },
    });
  }

  const jumps = textField('numbers', 'Maximum jump lengths', '2, 3, 1, 1, 4');
  const reachJumps = { ...jumps, value: '2, 2, 0, 0' };

  function jumpReachability(values) {
    const nums = sequence(values, reachJumps, { max: 100000 });
    const last = nums.length - 1;
    return tableTrace({
      width: nums.length, title: 'Jump Game', label: 'Can finish from this index?',
      explanation: 'Work from right to left. A stone is good if any legal jump lands on an already-known good stone.',
      summary: 'The answer at index 0 says whether the starting stone can reach the finish.',
      inputs: index => inputArray('Maximum jump lengths', nums, index),
      reverse: true, answer: dp => dp[0],
      update(dp, i) {
        if (i === last) return { phase: 'base', value: true, lines: ['The last stone is already the goal. No jump is necessary.'] };
        const checked = [];
        for (let j = i + 1; j <= Math.min(last, i + nums[i]); j++) {
          checked.push(j);
          if (dp[j]) return { phase: 'found', value: true, dependencies: checked,
            lines: [`Index ${i} can jump to index ${j} in ${j - i} step(s). That landing can finish, so this stone can finish too.`] };
        }
        return { phase: 'search', value: false, dependencies: checked,
          lines: [checked.length ? `None of the reachable landings (${checked.join(', ')}) can finish. This stone is a dead end.`
            : 'This stone cannot jump to any later position.'] };
      },
    });
  }

  function jumpGameII(values) {
    const nums = sequence(values, jumps);
    return tableTrace({
      width: nums.length, title: 'Jump Game II', label: 'Minimum jumps needed to reach each index',
      explanation: 'For each position, look at earlier positions whose jump can reach it. Choose the reachable predecessor with the fewest jumps, then add one.',
      summary: 'The last cell gives the minimum jumps. A dash means the end is unreachable.',
      inputs: index => inputArray('Maximum jump lengths', nums, index),
      update(dp, index) {
        if (!index) return { value: 0, lines: ['You start at index 0 without jumping.'] };
        const dependencies = Array.from({ length: index }, (_, previous) => previous)
          .filter(previous => previous + nums[previous] >= index && Number.isFinite(dp[previous]));
        return { value: Math.min(...dependencies.map(previous => dp[previous])) + 1, dependencies,
          lines: [dependencies.length ? `You can jump here from indices ${dependencies.join(', ')}. Add one jump to the cheapest route.` : 'No reachable earlier index can jump this far.'] };
      },
    });
  }

  function prefixGrid(first, second, config) {
    const width = second.length + 1;
    const prefixLabels = text => ['∅', ...text];
    return tableTrace({
      ...config, width, height: first.length + 1,
      axes: { columnLabels: prefixLabels(second), rowLabels: prefixLabels(first) },
      update(dp, index, row, column) {
        const up = index - width;
        const left = index - 1;
        const diagonal = up - 1;
        return config.cell({ dp, row, column, up, left, diagonal, a: first[row - 1], b: second[column - 1] });
      },
    });
  }

  const lcsFirst = textField('first', 'First text', 'abcde', true);
  const lcsSecond = textField('second', 'Second text', 'ace', true);

  function commonSubsequence(values) {
    return prefixGrid(word(values, lcsFirst), word(values, lcsSecond), {
      title: 'Longest Common Subsequence', label: 'Longest common subsequence for each pair of prefixes',
      explanation: 'When the ends match, extend the best match from the diagonal. When they differ, drop one end and keep the better result from above or left.',
      summary: 'The bottom-right cell gives the longest common subsequence length.',
      cell({ dp, row, column, up, left, diagonal, a, b }) {
        if (!row || !column) return { value: 0, lines: ['An empty prefix shares no characters.'] };
        if (a === b) return { value: dp[diagonal] + 1, dependencies: [diagonal], lines: [`Both prefixes end in “${a}”. Extend the diagonal result ${dp[diagonal]} by one.`] };
        return { value: Math.max(dp[up], dp[left]), dependencies: [up, left], lines: [`“${a}” and “${b}” differ. Keep the longer result, max(${dp[up]}, ${dp[left]}).`] };
      },
    });
  }

  const editFirst = textField('first', 'Starting text', 'horse', true);
  const editSecond = textField('second', 'Target text', 'ros', true);

  function editDistance(values) {
    return prefixGrid(word(values, editFirst), word(values, editSecond), {
      title: 'Edit Distance', label: 'Minimum edits between prefixes',
      explanation: 'Matching ends need no edit. For different ends, compare deletion from above, insertion from the left, and replacement from the diagonal.',
      summary: 'The bottom-right cell is the minimum number of edits.',
      cell({ dp, row, column, up, left, diagonal, a, b }) {
        if (!row || !column) return { value: row + column, lines: [row ? `Delete all ${row} characters.` : `Insert ${column} characters into the empty text.`] };
        if (a === b) return { value: dp[diagonal], dependencies: [diagonal], lines: [`Keep the matching character “${a}” without an edit.`] };
        return { value: 1 + Math.min(dp[up], dp[left], dp[diagonal]), dependencies: [up, left, diagonal],
          lines: [`Delete for ${dp[up] + 1}, insert for ${dp[left] + 1}, or replace for ${dp[diagonal] + 1} edit(s).`] };
      },
    });
  }

  const squareGrid = textField('grid', 'Binary grid (separate rows with semicolons)', '1, 0, 1, 0, 0; 1, 0, 1, 1, 1; 1, 1, 1, 1, 1; 1, 0, 0, 1, 0');

  function matrixTrace(grid, config) {
    const width = grid[0].length;
    const rowLabels = grid.map((_, index) => index);
    const columnLabels = grid[0].map((_, index) => index);
    const axes = { rowLabels, columnLabels };
    return tableTrace({
      ...config, width, height: grid.length, axes,
      inputs: index => [{ ...board(config.inputLabel || 'Input grid', grid.flat(), width, index), ...axes }],
      update: (dp, index, row, column) => config.cell(dp, index, row, column, width, grid[row][column]),
    });
  }

  function maximalSquare(values) {
    return matrixTrace(matrix(values.get(squareGrid.name), 0, 1), {
      title: 'Maximal Square', label: 'Largest square side length ending here',
      explanation: 'A zero ends no square. A one can grow a square by one beyond the smallest square ending just above, left, or diagonally above-left.',
      summary: 'The requested area is the square of the largest side length anywhere in the table.', answer: dp => Math.max(...dp) ** 2,
      cell(dp, index, row, column, width, value) {
        if (!value) return { value: 0, lines: ['This input is 0, so no all-ones square ends here.'] };
        if (!row || !column) return { value: 1, lines: ['This 1 is on the boundary and can only end a 1 × 1 square.'] };
        const dependencies = [index - width, index - 1, index - width - 1];
        const sides = dependencies.map(cell => dp[cell]);
        return { value: 1 + Math.min(...sides), dependencies, lines: [`The smallest adjacent side limits the square: 1 + min(${sides.join(', ')}).`] };
      },
    });
  }

  const interleaveFirst = textField('first', 'First source', 'aabcc', true);
  const interleaveSecond = textField('second', 'Second source', 'dbbca', true);
  const interleaveTarget = textField('target', 'Target text', 'aadbbcbcac', true);

  function interleaving(values) {
    const first = word(values, interleaveFirst);
    const second = word(values, interleaveSecond);
    const target = word(values, interleaveTarget);
    const explanation = 'Build the target from left to right while preserving the order of both sources. Match the next character by extending a reachable prefix from above or left.';
    if (target.length !== first.length + second.length) {
      const boards = inputArray('Input lengths · first, second, target', [first.length, second.length, target.length], -1);
      const result = trace(boards, 'Interleaving String', explanation, 'An interleaving uses every character of both sources.');
      result.steps.push({ boards, lines: [`The target has length ${target.length}. It needs ${first.length + second.length} characters.`],
        challenge: question('Can these lengths form an interleaving?', 'No', ['Yes']) });
      result.answer = 'No';
      return result;
    }
    return prefixGrid(first, second, {
      title: 'Interleaving String', label: 'Can both prefixes form the corresponding target prefix?', explanation,
      summary: 'The bottom-right cell answers whether the whole target can be interleaved.',
      inputs: index => target.length ? inputArray('Target text', [...target], index) : [],
      cell({ dp, row, column, up, left, a, b }) {
        if (!row && !column) return { value: true, lines: ['Two empty prefixes form the empty target.'], inputIndex: -1 };
        const inputIndex = row + column - 1;
        const next = target[inputIndex];
        const dependencies = [];
        if (row && a === next) dependencies.push(up);
        if (column && b === next) dependencies.push(left);
        return { value: dependencies.some(cell => dp[cell]), dependencies, inputIndex,
          lines: [dependencies.length ? `The target needs “${next}”. Check ${dependencies.length === 2 ? 'both matching sources' : row && a === next ? 'the prefix above' : 'the prefix on the left'}.` : `Neither available source ends in the target character “${next}”.`] };
      },
    });
  }

  const subsequenceSource = textField('first', 'Source text', 'rabbbit', true);
  const subsequenceTarget = textField('second', 'Target subsequence', 'rabbit', true);

  function distinctSubsequences(values) {
    return prefixGrid(word(values, subsequenceSource), word(values, subsequenceTarget), {
      title: 'Distinct Subsequences', label: 'Ways to form the target prefix from the source prefix',
      explanation: 'You can skip the last source character. If it matches the target’s last character, you can also take it and extend all ways counted at the diagonal.',
      summary: 'The bottom-right cell counts all ways to form the entire target.',
      cell({ dp, row, column, up, diagonal, a, b }) {
        if (!column) return { value: 1, lines: ['There is one way to form the empty target: skip every source character.'] };
        if (!row) return { value: 0, lines: ['An empty source cannot form a nonempty target.'] };
        if (a === b) return { value: dp[up] + dp[diagonal], dependencies: [up, diagonal], lines: [`Skip “${a}” for ${dp[up]} ways or take it for ${dp[diagonal]} more.`] };
        return { value: dp[up], dependencies: [up], lines: [`“${a}” does not match “${b}”. Only skipping it contributes.`] };
      },
    });
  }

  const fallingGrid = textField('grid', 'Square grid (separate rows with semicolons)', '2, 1, 3; 6, 5, 4; 7, 8, 9');

  function fallingPath(values) {
    const grid = matrix(values.get(fallingGrid.name), -99, 99);
    if (grid.length !== grid[0].length) throw new Error('Use a square grid with the same number of rows and columns.');
    return matrixTrace(grid, {
      title: 'Minimum Falling Path Sum', label: 'Minimum falling path cost to each cell',
      explanation: 'Start anywhere in the top row. Each later cell adds its own cost to the cheapest valid predecessor one row above, either straight up or diagonally adjacent.',
      summary: 'Take the smallest cost in the bottom row.', answer: dp => Math.min(...dp.slice(-grid.length)),
      cell(dp, index, row, column, width, cost) {
        if (!row) return { value: cost, lines: [`A path can start here for cost ${cost}.`] };
        const above = index - width;
        const dependencies = [above, ...(column > 0 ? [above - 1] : []), ...(column < width - 1 ? [above + 1] : [])];
        const candidates = dependencies.map(cell => dp[cell]);
        return { value: cost + Math.min(...candidates), dependencies, lines: [`Pay ${cost} + min(${candidates.join(', ')}).`] };
      },
    });
  }

  const dungeonGrid = textField('grid', 'Health changes (separate rows with semicolons)', '-2, -3, 3; -5, -10, 1; 10, 30, -5');

  function dungeonGame(values) {
    const grid = matrix(values.get(dungeonGrid.name), -99, 99);
    return matrixTrace(grid, {
      title: 'Dungeon Game', label: 'Minimum health needed on entry', inputLabel: 'Health gained or lost in each room', reverse: true,
      explanation: 'Work backward from the princess. Pick the cheaper health requirement from the right or below, subtract the current room effect, and keep at least 1 health on entry.',
      summary: 'The top-left cell gives the minimum starting health.', answer: dp => dp[0],
      cell(dp, index, row, column, width, effect) {
        const dependencies = [...(column + 1 < width ? [index + 1] : []), ...(row + 1 < grid.length ? [index + width] : [])];
        const required = dependencies.length ? Math.min(...dependencies.map(cell => dp[cell])) : 1;
        return { value: Math.max(1, required - effect), dependencies,
          lines: [`${dependencies.length ? `The best next room needs ${required} health` : 'You need at least 1 health after the final room'}. Apply the current room: max(1, ${required} − (${effect})).`] };
      },
    });
  }

  const stockPrices = textField('prices', 'Daily prices', '1, 2, 3, 0, 2');

  function stockCooldown(values) {
    const prices = sequence(values, stockPrices);
    return tableTrace({
      width: 3, height: prices.length, title: 'Best Time to Buy and Sell Stock with Cooldown', label: 'Best profit by day and state (– means impossible)',
      axes: { rowLabels: prices.map((_, index) => index), columnLabels: ['Rest', 'Hold', 'Sold'] },
      explanation: 'Track three states at the end of each day. Rest includes cooling down after a sale. A buy must come from yesterday’s rest, and a sale must come from yesterday’s hold.',
      summary: 'At the end, take the better of Rest and Sold. Holding stock does not count as realized profit.',
      inputs: index => inputArray('Price by day', prices, index < 0 ? -1 : Math.floor(index / 3)),
      answer: dp => Math.max(dp.at(-3), dp.at(-1)),
      update(dp, index, day, state) {
        const rest = index - state - 3;
        const hold = rest + 1;
        const sold = rest + 2;
        const price = prices[day];
        if (day === 0) return { value: [0, -price, -Infinity][state], lines: [['Start with zero profit.', `Buying at ${price} leaves ${-price} cash.`, 'You cannot sell before buying.'][state]] };
        if (state === 0) return { value: Math.max(dp[rest], dp[sold]), dependencies: [rest, sold],
          lines: [`Either stay at rest (${displayState(dp[rest])}) or cool down after yesterday’s sale (${displayState(dp[sold])}).`] };
        if (state === 1) return { value: Math.max(dp[hold], dp[rest] - price), dependencies: [hold, rest],
          lines: [`Keep yesterday’s stock (${dp[hold]}) or buy today from yesterday’s rest (${dp[rest]} − ${price}).`] };
        return { value: dp[hold] + price, dependencies: [hold], lines: [`Sell yesterday’s stock for ${dp[hold]} + ${price}.`] };
      },
    });
  }

  function islands(values) {
    const grid = matrix(values.get('grid'), 0, 1);
    const width = grid[0].length;
    const cells = grid.flat();
    const depthFirst = values.get('traversal') === 'dfs';
    const frontier = [];
    const seen = new Set();
    const visited = [];
    const label = index => `(${Math.floor(index / width)}, ${index % width})`;
    const rows = (active = -1) => [board('Map · 1 is land, 0 is water', cells, width, active, [...frontier], [...visited])];
    const result = trace(rows(), 'Number of Islands', 'Scan the map for unseen land. Each new component starts one island. Follow only orthogonal neighbors until the frontier is empty. BFS takes the oldest queued cell, and DFS takes the newest stacked cell.', 'The number of traversal starts is the island count.');
    let count = 0;
    cells.forEach((value, start) => {
      if (value === 0 || seen.has(start)) return;
      count++;
      seen.add(start);
      frontier.push(start);
      while (frontier.length) {
        const before = rows();
        const structure = depthFirst ? 'Stack' : 'Queue';
        const queued = frontier.map(label);
        const state = `${structure} (oldest to newest): ${queued.join(' → ')}`;
        const cell = depthFirst ? frontier.pop() : frontier.shift();
        visited.push(cell);
        const neighbors = [cell - width, cell % width < width - 1 ? cell + 1 : -1, cell + width, cell % width ? cell - 1 : -1];
        neighbors.forEach(neighbor => {
          if (cells[neighbor] !== 1 || seen.has(neighbor)) return;
          seen.add(neighbor);
          frontier.push(neighbor);
        });
        result.steps.push({
          before, context: state, boards: rows(cell),
          lines: [state, `Visit ${label(cell)}. Islands found: ${count}.`, `${structure} after adding unseen neighbors: ${frontier.map(label).join(' → ') || 'empty'}.`, `Visited order: ${visited.map(label).join(' → ')}.`],
          challenge: question('Which cell will be visited next?', label(cell), [...queued.slice(0, 3), ...frontier.slice(0, 2).map(label), 'No cell']),
        });
      }
    });
    if (!result.steps.length) {
      result.steps.push({ boards: rows(), lines: ['Every cell is water. There are zero islands.'], challenge: question('How many islands are there?', 0, [1, 2]) });
    }
    result.answer = count;
    return result;
  }

  const problems = {
    'climbing-stairs': { number: 70, pattern: '1D dynamic programming', fields: [stairCount], run: climbingStairs },
    'min-cost-climbing-stairs': { number: 746, pattern: '1D dynamic programming', fields: [stairCosts], run: minCostClimbingStairs },
    'house-robber': { number: 198, pattern: '1D dynamic programming', fields: [houseValues], run: houseRobber },
    'house-robber-ii': { number: 213, pattern: 'Circular dynamic programming', fields: [ringValues], run: houseRobberII },
    'coin-change': { number: 322, pattern: 'Unbounded knapsack', fields: [coinKinds, coinAmount], run: coinChange },
    'coin-change-ii': { number: 518, pattern: 'Unbounded knapsack', fields: [coinKinds, countAmount], run: coinChangeII },
    'longest-increasing-subsequence': { number: 300, pattern: '1D dynamic programming', fields: [lisNumbers], run: increasingSubsequence },
    'word-break': { number: 139, pattern: '1D dynamic programming', fields: [breakText, dictionary], run: wordBreak },
    'maximum-subarray': { number: 53, pattern: 'Kadane’s algorithm', fields: [subarrayNumbers], run: maximumSubarray },
    'partition-equal-subset-sum': { number: 416, pattern: '0/1 knapsack', fields: [{ name: 'numbers', label: 'Numbers', value: '1, 5, 11, 5' }], run: partition },
    'decode-ways': { number: 91, pattern: '1D dynamic programming', fields: [decodeDigits], run: decodeWays },
    'solving-questions-with-brainpower': { number: 2140, pattern: 'Backward dynamic programming', fields: [brainQuestions], run: brainpower },
    'jump-game': { number: 55, pattern: 'Backward dynamic programming', fields: [reachJumps], run: jumpReachability },
    'jump-game-ii': { number: 45, pattern: '1D dynamic programming', fields: [jumps], run: jumpGameII },
    'unique-paths': { number: 62, pattern: '2D dynamic programming', fields: [pathRows, pathColumns], run: uniquePaths },
    'minimum-path-sum': { number: 64, pattern: '2D dynamic programming', fields: [{ name: 'grid', label: 'Grid (separate rows with semicolons)', value: '1, 3, 1; 1, 5, 1; 4, 2, 1' }], run: minimumPath },
    'longest-common-subsequence': { number: 1143, pattern: '2D dynamic programming', fields: [lcsFirst, lcsSecond], run: commonSubsequence },
    'edit-distance': { number: 72, pattern: '2D dynamic programming', fields: [editFirst, editSecond], run: editDistance },
    'maximal-square': { number: 221, pattern: 'Grid dynamic programming', fields: [squareGrid], run: maximalSquare },
    'interleaving-string': { number: 97, pattern: '2D dynamic programming', fields: [interleaveFirst, interleaveSecond, interleaveTarget], run: interleaving },
    'distinct-subsequences': { number: 115, pattern: '2D dynamic programming', fields: [subsequenceSource, subsequenceTarget], run: distinctSubsequences },
    'minimum-falling-path-sum': { number: 931, pattern: 'Grid dynamic programming', fields: [fallingGrid], run: fallingPath },
    'dungeon-game': { number: 174, pattern: 'Backward grid dynamic programming', fields: [dungeonGrid], run: dungeonGame },
    'best-time-to-buy-and-sell-stock-with-cooldown': { number: 309, pattern: 'State machine dynamic programming', fields: [stockPrices], run: stockCooldown },
    'number-of-islands': { number: 200, pattern: 'Grid BFS and DFS', fields: [{ name: 'grid', label: 'Grid (separate rows with semicolons)', value: '1, 1, 0, 0; 1, 0, 0, 1; 0, 1, 1, 1' }, { name: 'traversal', label: 'Traversal', value: 'bfs', options: { bfs: 'BFS · queue', dfs: 'DFS · stack' } }], run: islands },
  };

  return { problems };
})();
