import { label, path, stairs, tiles } from './illustrations.ts';
import type { Lesson } from './schema.ts';

export const climbingStairs: Lesson = {
  statement: 'Start at ground level and climb exactly n stairs. Each move climbs 1 or 2 stairs. Count the different ordered sequences of moves.',
  prerequisites: [
    { term: 'Ordered sequence', explanation: 'One step then two is a different route from two steps then one.' },
    { term: 'Last move', explanation: 'The final jump tells you exactly which stair you stood on before the finish.' },
  ],
  sections: [
    {
      id: 'understand', title: 'Understand the staircase',
      body: ['Imagine a game in which you can move one or two spaces per turn. Two routes count separately whenever their moves are in a different order.'],
      illustrations: [stairs('One route to stair 3 climbs one stair and then two.', ['Ground', 'Stair 1', 'Stair 2', 'Stair 3'], [
        path('M77 119 Q104 79 155 90 Q215 14 311 32', 'active'),
        label(115, 89, '+1', 'active'), label(224, 37, '+2', 'active'),
      ])],
      question: {
        prompt: 'Are the moves 1 then 2 and 2 then 1 separate routes to stair 3?',
        answer: 'Yes', options: ['Yes', 'No'], feedback: 'Write down the first landing for each route.',
        misconceptions: { No: 'Equal total height is required. The sequence of landings determines whether the routes match.' },
        hints: ['Compare the first moves.', 'One lands on stair 1 first.', 'The other lands on stair 2 first.'],
        explanation: 'Yes. The two routes land on different stairs along the way, even though both finish on stair 3.',
      },
    },
    {
      id: 'small-case', title: 'List the routes by hand',
      body: ['For three stairs, draw a branch for every legal move. Stop a branch as soon as it reaches stair 3.'],
      question: {
        prompt: 'How many routes climb exactly three stairs?',
        answer: '3', feedback: 'Group your list by whether the first move is one or two stairs.',
        misconceptions: { '2': 'Check the route made of only single steps as well as the routes that use a double step.' },
        hints: ['A route can use three single steps.', 'If you use a double step, the other move must be a single step.', 'Put the double step before or after the single step.'],
        explanation: 'There are three routes: 1 + 1 + 1, 1 + 2, and 2 + 1.',
      },
    },
    {
      id: 'state', title: 'Notice what the branches share',
      body: ['Listing routes works for three stairs. On a longer staircase the branch count grows exponentially, and many branches arrive at the same stair.'],
      question: {
        prompt: 'After reaching stair 2, does your next legal move depend on how you reached it?',
        answer: 'No', options: ['Yes', 'No'], feedback: 'Check the rule for a move starting at stair 2.',
        misconceptions: { Yes: 'A previous double step does not prevent you from taking another one. Only the remaining height limits the moves.' },
        hints: ['Compare reaching stair 2 with 1 + 1 or with 2.', 'Try both routes on a staircase ending at 4.', 'From stair 2, the same destinations are available either way.'],
        explanation: 'No. The earlier choices do not change your options. Dynamic programming saves counts by stair, so each shorter staircase is counted once.',
      },
    },
    {
      id: 'derive', title: 'Count by the last move',
      body: ['There are three routes to stair 3 and two routes to stair 2. To get to stair 4, your final move comes from one of those two stairs.'],
      illustrations: [tiles('Route counts for the two possible launch points for stair 4.', ['3', '2', '?'], ['active', 'active', 'muted'], 'Ways to stair 3, stair 2, then stair 4')],
      question: {
        prompt: 'Fill the missing count for stair 4.',
        answer: '5', feedback: 'Extend each route to stair 3 by one stair and each route to stair 2 by two stairs.',
        misconceptions: { '6': 'The same route cannot end with both a single step and a double step. Combine the two separate lists.' },
        hints: ['Group the routes by the last move.', 'Every shorter route gains exactly one possible final move in its group.', 'Add the two group sizes, 3 and 2.'],
        explanation: 'There are five routes. Appending a fixed last move to each shorter route gives one new route. The two groups have different last moves, so they never overlap.',
      },
      after: ['Let dp[i] count routes to stair i. Start with dp[0] = 1 for the empty route and dp[1] = 1 for the one single step. For i ≥ 2, dp[i] = dp[i − 1] + dp[i − 2]. Fill from the ground up.'],
      launch: true,
    },
  ],
  java: [
    { code: 'class Solution {' }, { code: '    public int climbStairs(int n) {' },
    { code: '        int[] dp = new int[n + 1];', why: 'Reserve one slot per stair and a slot for the ground.' },
    { code: '        dp[0] = 1;', why: 'The empty route is one valid way to be at the ground.', phase: 'ground' },
    { code: '        dp[1] = 1;', why: 'Only one single move reaches stair 1.', phase: 'first' },
    { code: '        for (int i = 2; i <= n; i++) {', why: 'Read the two earlier counts, which are already complete.' },
    { code: '            dp[i] = dp[i - 1] + dp[i - 2];', why: 'Add the groups ending with one and two stairs.', phase: 'update' },
    { code: '        }' },
    { code: '        return dp[n];', why: 'The top stair stores the requested count.', phase: 'return' },
    { code: '    }' }, { code: '}' },
  ],
  complexity: 'O(n) time and O(n) extra space for this table. Holding only the two previous counts reduces the extra space to O(1).',
  mistakes: ['Starting dp[0] at 0 drops the routes whose last move starts on the ground.', 'The task starts at n = 1. The loop is empty for n = 1, so the base case supplies the answer.', 'Do not merge routes simply because they use the same multiset of moves.'],
  related: [
    { slug: 'min-cost-climbing-stairs', title: 'Min Cost Climbing Stairs', prompt: 'Use two possible predecessors to minimize a cost.' },
    { slug: 'unique-paths', title: 'Unique Paths', prompt: 'Group routes by the last move in a grid.' },
  ],
};

export const minCostClimbingStairs: Lesson = {
  statement: 'You can start on step 0 or 1. Pay a step’s cost when leaving it, then climb one or two steps. Find the cheapest way to reach the top just past the last priced step.',
  prerequisites: [
    { term: 'Zero-based index', explanation: 'Three priced steps have indices 0, 1, and 2. The top has index 3.' },
    { term: 'Cost of a path', explanation: 'Add the fees on the priced steps you leave.' },
  ],
  sections: [
    {
      id: 'understand', title: 'Locate the top',
      body: ['Think of a staircase with a toll gate on each priced step. You pay to leave a step. Stepping onto the landing ends the trip.'],
      illustrations: [stairs('The jump from step 1 to the landing costs 15. Step 2 is skipped.', ['0 · $10', '1 · $15', '2 · $20', 'Top'], [
        path('M155 90 Q218 13 311 32', 'active'), label(225, 36, 'Pay $15', 'active'),
      ])],
      question: {
        prompt: 'With costs [10, 15, 20], what index represents the free landing?',
        answer: '3', feedback: 'Number the priced steps starting at zero, then go one position farther.',
        misconceptions: { '2': 'Index 2 is the final priced step. The top is after that step.' },
        hints: ['There are three priced steps.', 'They have indices 0, 1, and 2.', 'The next index is the landing.'],
        explanation: 'Index 3 is the free landing. You can jump there from index 1 or index 2.',
      },
    },
    {
      id: 'small-case', title: 'Compare complete trips',
      body: ['For [10, 15, 20], list routes from step 0 and from step 1. Taking the cheapest starting step can feel sensible, so compare what happens after each start.'],
      question: {
        prompt: 'What is the least total cost to reach the landing?',
        answer: '15', options: ['10', '15', '20', '25'], feedback: 'Compare legal routes all the way to the landing, including the option to start at 1.',
        misconceptions: { '10': 'From index 0 you still need another move before reaching index 3.', '25': 'The 0 → 1 → top route costs 25. Try starting at 1 instead.' },
        hints: ['The landing is two steps above index 1.', 'You are allowed to start at index 1.', 'Leaving index 1 directly for the landing pays only its fee.'],
        explanation: 'Start on step 1 and pay 15 to jump directly to the landing. Starting on the cheapest step, 0, costs at least 25 in total.',
      },
      afterIllustrations: [{
        description: 'Two legal trips to the landing. The cheaper one starts at step 1.',
        height: 80, marks: [
          label(95, 25, 'Steps 0 → 1 → 3', 'muted'), label(275, 25, 'Steps 1 → 3', 'active'),
          label(95, 55, 'Total fee 25'), label(275, 55, 'Total fee 15', 'active'),
        ],
      }],
    },
    {
      id: 'state', title: 'Choose when to count a fee',
      body: ['An exhaustive search branches on both jumps from both starts. It grows exponentially. If two routes reach the same step, the toll on that step and the legal moves forward are identical.'],
      question: {
        prompt: 'If we keep the cheapest cost to arrive at step i before paying its toll, what are the arrival costs for steps 0 and 1?',
        answer: 'Both 0', options: ['Both 0', 'Their own tolls', 'The toll at step 0 for both'],
        feedback: 'Ask whether a permitted starting position requires an earlier move.',
        misconceptions: { 'Their own tolls': 'This state records arrival. The chosen convention adds the step’s toll when the route leaves it.' },
        hints: ['Starting on a step is already an arrival.', 'Both starts are permitted.', 'A route can reach either start without leaving another step first.'],
        explanation: 'Both arrival costs are zero. Call the saved cheapest arrival at index i dp[i]. A more expensive route to the same index can never improve any trip beyond it.',
      },
    },
    {
      id: 'derive', title: 'Work backward one move',
      body: ['Suppose reaching i − 1 costs 4 before its toll of 5, and reaching i − 2 costs 6 before its toll of 1. These are the only two places a final jump to i can leave.'],
      question: {
        prompt: 'What arrival cost goes into slot i?',
        answer: '7', feedback: 'Add the fee at each departure step to its own arrival cost, then compare.',
        misconceptions: { '4': 'Four only gets you to i − 1. The jump from there still charges its toll.', '9': 'Nine is one valid total. Compute the total from i − 2 as well.' },
        hints: ['Find the full cost of each route separately.', 'The two candidates are 4 + 5 and 6 + 1.', 'Choose the smaller of 9 and 7.'],
        explanation: 'The cheapest arrival costs 7. It uses the two-step jump and pays the toll at i − 2. Every route to i belongs to one of these two cases.',
      },
      after: ['Set dp[0] = dp[1] = 0. For i ≥ 2, dp[i] = min(dp[i − 1] + cost[i − 1], dp[i − 2] + cost[i − 2]). Fill left to right through dp[n], the landing.'],
      launch: true,
    },
  ],
  java: [
    { code: 'class Solution {' }, { code: '    public int minCostClimbingStairs(int[] cost) {' },
    { code: '        int n = cost.length;', why: 'The landing index equals the number of priced steps.' },
    { code: '        int[] dp = new int[n + 1];', why: 'Java initializes both starting arrival costs to zero.', phase: 'base' },
    { code: '        for (int i = 2; i <= n; i++) {', why: 'Include the landing in the calculation.' },
    { code: '            int one = dp[i - 1] + cost[i - 1];', why: 'Charge the toll at the step one below i.', phase: 'update' },
    { code: '            int two = dp[i - 2] + cost[i - 2];', why: 'Charge the toll at the step two below i.', phase: 'update' },
    { code: '            dp[i] = Math.min(one, two);', why: 'Keep the cheaper of the two full arrival costs.', phase: 'update' },
    { code: '        }' },
    { code: '        return dp[n];', why: 'Return the cost to arrive at the free landing.', phase: 'return' },
    { code: '    }' }, { code: '}' },
  ],
  complexity: 'O(n) time and O(n) extra space. Keeping two prior arrival costs uses O(1) extra space.',
  mistakes: ['Stopping at dp[n − 1] answers the wrong destination.', 'Do not charge the toll again on arrival if your state already charged it on departure.', 'With exactly two priced steps the answer is the smaller of their costs. Zero is a valid cost.'],
  related: [
    { slug: 'climbing-stairs', title: 'Climbing Stairs', prompt: 'Use the same possible last moves to count paths.' },
    { slug: 'minimum-path-sum', title: 'Minimum Path Sum', prompt: 'Find a cheapest path when your choices run through a grid.' },
  ],
};
