import { label, path, tile, tiles } from './illustrations.ts';
import type { Lesson } from './schema.ts';

export const uniquePaths: Lesson = {
  statement: 'Start in the upper-left cell of a rectangular grid. Move only one cell right or one cell down. Count the routes to the lower-right cell.',
  prerequisites: [
    { term: 'Grid coordinates', explanation: 'A row counts down from the top. A column counts across from the left.' },
    { term: 'One route', explanation: 'Two routes are different if they make their right and down moves in a different order.' },
  ],
  sections: [
    {
      id: 'understand', title: 'Walk the grid',
      body: ['Picture a street grid with eastbound and southbound lanes only. On a 2-row, 3-column map, reaching the finish always takes two moves right and one down.'],
      illustrations: [{
        description: 'One valid route from S to F moves right, down, and right.',
        height: 128, marks: [
          path('M106 36 H254 M106 92 H254 M106 36 V92 M180 36 V92 M254 36 V92', 'muted'),
          path('M106 36 H180 V92 H254', 'active'),
          tile(106, 36, 'S', 'active'), tile(180, 36, '1', 'choice'), tile(180, 92, '2', 'choice'), tile(254, 92, 'F', 'active'),
        ],
      }],
      question: {
        prompt: 'From the middle cell of the top row, can you go directly to the lower-right cell?',
        answer: 'No', options: ['Yes', 'No'],
        feedback: 'Compare the row and the column of the two cells.',
        misconceptions: { Yes: 'A move that changes the row and column together is diagonal. Each move changes only one of them.' },
        hints: ['A right move stays in its row.', 'A down move stays in its column.', 'The finish is both lower and farther right.'],
        explanation: 'No. A diagonal move is illegal. You can reach the finish from there with two moves.',
      },
    },
    {
      id: 'small-case', title: 'List the paths by hand',
      body: ['On the same 2 × 3 grid, write each route as a move sequence. Each sequence has two R moves and one D move.'],
      question: {
        prompt: 'How many distinct routes are there?',
        answer: '3', feedback: 'Place the one down move in each possible position.',
        misconceptions: { '2': 'Check the order where the down move occurs between the two rights.' },
        hints: ['Try starting with D.', 'Try ending with D.', 'The one remaining position is the middle.'],
        explanation: 'Three routes work: DRR, RDR, and RRD. On a large balanced grid, enumerating each sequence grows exponentially with the number of moves.',
      },
    },
    {
      id: 'state', title: 'Look for the final doorway',
      body: ['If you count routes to many destinations by listing them, the same smaller route prefixes get repeated. Focus on a single destination cell away from the top and left edges.'],
      question: {
        prompt: 'Which two cells can feed routes into this destination in one move?',
        answer: 'Above and left', options: ['Above and left', 'Below and right', 'Above and diagonal above-left'],
        feedback: 'Reverse the last legal move to find its possible starting cell.',
        misconceptions: { 'Below and right': 'A step from either of these cells would need to go up or left.', 'Above and diagonal above-left': 'No legal last move comes from the diagonal.' },
        hints: ['A last move down starts one row earlier.', 'A last move right starts one column earlier.', 'Only these two immediate neighbors need to contribute.'],
        explanation: 'Use above and left. Let dp[r][c] count paths to row r, column c. Any route to either predecessor extends to this cell in exactly one legal way.',
      },
    },
    {
      id: 'derive', title: 'Fill a missing path count',
      body: ['In a 3 × 3 grid, the cell above the finish has three paths from the start. The cell to the left of the finish has three too. Group routes by their last move into the finish.'],
      illustrations: [{
        description: 'The finish can receive each of the three upper paths and each of the three left paths.',
        height: 126, marks: [
          path('M243 34 V76 M177 92 H216', 'active'),
          tile(243, 28, 3, 'choice'), tile(164, 92, 3, 'choice'), tile(243, 92, '?', 'active'),
          label(109, 30, 'Last move down'), label(89, 92, 'Last move right'),
        ],
      }],
      question: {
        prompt: 'What value fills the finish cell?',
        answer: '6', feedback: 'The two sets of routes have different last moves. Find their combined size.',
        misconceptions: { '9': 'Multiplication would pair an upper route with a left route. Each complete route comes from just one of the two groups.', '3': 'Three counts only one of the two last-move groups.' },
        hints: ['A route uses exactly one last move.', 'Every upper or left route can be extended.', 'Add the two counts.'],
        explanation: 'The finish has 6 paths. The two groups are disjoint because no path makes both a down and a right move as its final move.',
      },
      after: ['Set dp[0][0] = 1 for standing at the start. Treat missing upper and left cells as zero, so the first row and column each become all ones. For every other cell, add the existing upper and left counts. Fill rows from top to bottom, and columns from left to right.'],
      launch: true,
    },
  ],
  java: [
    { code: 'class Solution {' }, { code: '    public int uniquePaths(int m, int n) {' },
    { code: '        int[][] dp = new int[m][n];', why: 'Store a count for every destination cell.' },
    { code: '        dp[0][0] = 1;', why: 'There is one way to occupy the start by making no moves.', phase: 'base' },
    { code: '        for (int r = 0; r < m; r++) {', why: 'Start with the top row.' },
    { code: '            for (int c = 0; c < n; c++) {', why: 'Read the left neighbor only after it has been computed.' },
    { code: '                if (r == 0 && c == 0) continue;', why: 'Keep the empty route already entered at the start.' },
    { code: '                if (r > 0) dp[r][c] += dp[r - 1][c];', why: 'Add routes whose last move goes down.', phase: 'above' },
    { code: '                if (c > 0) dp[r][c] += dp[r][c - 1];', why: 'Add routes whose last move goes right.', phase: 'left' },
    { code: '            }' }, { code: '        }' },
    { code: '        return dp[m - 1][n - 1];', why: 'The last cell is the finish.', phase: 'return' },
    { code: '    }' }, { code: '}' },
  ],
  complexity: 'O(m × n) time and O(m × n) extra space. A single row can hold the prior row and the current left neighbor in O(n) extra space.',
  mistakes: ['The start gets one empty path. Zero would make every other count zero too.', 'With one row or one column only one route exists. A 1 × 1 grid also has one path.', 'Check boundaries before reading either neighbor.'],
  related: [
    { slug: 'minimum-path-sum', title: 'Minimum Path Sum', prompt: 'Choose a cheapest route through the same grid moves.' },
    { slug: 'climbing-stairs', title: 'Climbing Stairs', prompt: 'Use the same last-move argument on a staircase.' },
  ],
};

export const jumpGame: Lesson = {
  statement: 'Start at index 0. Each number is the maximum length of a forward jump from that index. Decide whether you can reach the last index.',
  prerequisites: [
    { term: 'Maximum jump length', explanation: 'From value 3, you may jump forward 1, 2, or 3 positions while staying inside the array.' },
    { term: 'Reachability', explanation: 'A position is reachable if at least one legal sequence of jumps gets there.' },
  ],
  sections: [
    {
      id: 'understand', title: 'Read a jump as a choice',
      body: ['Imagine stepping stones with signs showing the longest hop you can take. You may take a shorter hop. A zero stone lets you finish if it is the last stone.'],
      illustrations: [{
        description: 'The first stone allows a hop of one or two. A hop of two lands at the zero.',
        height: 124, marks: [
          path('M78 73 Q111 28 145 73 M78 68 Q144 -4 212 68', 'active'),
          label(113, 46, '1 step', 'active'), label(166, 29, '2 steps', 'active'),
          tile(78, 94, 2, 'active'), tile(145, 94, 2), tile(212, 94, 0, 'blocked'), tile(279, 94, 0),
        ],
      }],
      question: {
        prompt: 'From index 0 in [2, 2, 0, 0], which landings are allowed in one jump?',
        answer: 'Index 1 or 2', options: ['Index 2 only', 'Index 1 or 2', 'Any later index'],
        feedback: 'Count positions forward from index 0, stopping at the number on that stone.',
        misconceptions: { 'Index 2 only': 'Two is the maximum distance. Jumping a single position is allowed.', 'Any later index': 'Index 3 is three positions away, which exceeds this stone’s limit.' },
        hints: ['The sign says at most 2.', 'A jump must move at least one position.', 'The possible lengths here are 1 and 2.'],
        explanation: 'Both index 1 and index 2 are legal landings. The first leaves useful choices, while index 2 cannot jump farther.',
      },
    },
    {
      id: 'small-case', title: 'Try the tempting long jump',
      body: ['Try always taking the longest jump on [2, 2, 0, 0]. Trace where that rule lands, then test a shorter first jump.'],
      question: {
        prompt: 'Can you reach the last index on this board?',
        answer: 'Yes', options: ['Yes', 'No'], feedback: 'Try taking the single-step jump from index 0.',
        misconceptions: { No: 'The longest first jump leads to a dead end. A different legal first jump may work.' },
        hints: ['Maximum jump lengths are optional.', 'Index 1 has value 2.', 'From index 1 a jump of length 2 lands at index 3.'],
        explanation: 'Yes. Jump 0 → 1 → 3. The longest-first rule lands at index 2 and gets stuck. An exhaustive search would try every legal jump from every arrival, repeating later positions when paths merge.',
      },
      afterIllustrations: [{
        description: 'The successful route uses a shorter first jump to avoid the zero at index 2.',
        height: 100, marks: [
          path('M78 61 Q111 18 145 61 Q211 -14 279 61', 'active'),
          tile(78, 76, 2, 'active'), tile(145, 76, 2, 'active'), tile(212, 76, 0, 'blocked'), tile(279, 76, 0, 'active'),
        ],
      }],
    },
    {
      id: 'state', title: 'Ask which stones can finish',
      body: ['Once you land on the same stone, the jumps available from that stone are fixed. An exhaustive recursive search can visit exponentially many paths. Save the yes-or-no answer for each position and read it from other paths.'],
      question: {
        prompt: 'What should the saved answer at the last index be when its value is zero?',
        answer: 'Yes', options: ['Yes', 'No'],
        feedback: 'Check what the goal asks you to reach.',
        misconceptions: { No: 'Zero prevents leaving the stone. Arriving at this stone already satisfies the goal.' },
        hints: ['The task ends at the last index.', 'You are already standing on that index.', 'No additional jump is required.'],
        explanation: 'Yes. Let dp[i] mean “starting at i, can I finish?” The last index can finish immediately. Reading positions right to left ensures every possible landing has already been evaluated.',
      },
    },
    {
      id: 'derive', title: 'Look for one successful landing',
      body: ['Try [2, 0, 1, 0]. From the finish backward, index 3 is good, index 2 can jump there, and index 1 is stuck. Now decide whether index 0 can finish.'],
      illustrations: [tiles('The first two possible landings have different outcomes.', ['?', 'No', 'Yes', 'Yes'], ['muted', 'blocked', 'active', 'active'], 'Can finish from indices 0–3')],
      question: {
        prompt: 'Which index gives a successful first jump from index 0?',
        answer: '2', options: ['1', '2', '3'], feedback: 'A useful landing is both within reach and already known to be able to finish.',
        misconceptions: { '1': 'Index 1 is reachable in one jump but has no route to the goal.', '3': 'Index 3 is the goal, but a direct jump to it is longer than 2.' },
        hints: ['You can land at index 1 or 2.', 'Index 1 is marked No.', 'A single Yes among the legal landings is enough.'],
        explanation: 'Jump to index 2. A starting stone succeeds if at least one allowed destination can finish. Once you find one, trying the rest cannot change Yes.',
      },
      after: ['Start with dp[n − 1] = true. For i from right to left, dp[i] is true if any dp[j] is true for i < j ≤ min(n − 1, i + nums[i]). An empty range gives false. Read dp[0].'],
      launch: true,
    },
  ],
  java: [
    { code: 'class Solution {' }, { code: '    public boolean canJump(int[] nums) {' },
    { code: '        int last = nums.length - 1;', why: 'Store the index that satisfies the goal.' },
    { code: '        boolean[] dp = new boolean[nums.length];', why: 'Each stone records whether it can finish. The default is false.' },
    { code: '        dp[last] = true;', why: 'From the last stone the goal has already been reached.', phase: 'base' },
    { code: '        for (int i = last - 1; i >= 0; i--) {', why: 'All possible jumps point to already computed positions.' },
    { code: '            int far = i + Math.min(nums[i], last - i);', why: 'Stop at the last valid index, even if the stone allows a longer jump.' },
    { code: '            for (int j = i + 1; j <= far; j++) {', why: 'Consider each legal landing to the right.', phase: 'search' },
    { code: '                if (dp[j]) {', why: 'A successful landing proves this stone is also good.', phase: 'search' },
    { code: '                    dp[i] = true;', why: 'Save the successful result for earlier stones.', phase: 'found' },
    { code: '                    break;', why: 'One successful path satisfies reachability.' },
    { code: '                }' }, { code: '            }' }, { code: '        }' },
    { code: '        return dp[0];', why: 'The problem starts at index zero.', phase: 'return' },
    { code: '    }' }, { code: '}' },
  ],
  complexity: 'O(n²) worst-case time and O(n) extra space for this DP approach. The greedy solution runs in O(n) time and O(1) extra space by keeping the farthest reachable position.',
  mistakes: ['The value is the maximum allowed distance. Trying only that distance can miss the working route.', 'A single-element array returns true, including [0].', 'A zero in the middle may be jumped over. Its presence alone does not make the answer false.'],
  related: [
    { slug: 'jump-game-ii', title: 'Jump Game II', prompt: 'Find the fewest jumps in a case where the goal is reachable.' },
    { slug: 'word-break', title: 'Word Break', prompt: 'Use yes-or-no states when moves depend on matching a word.' },
  ],
};
