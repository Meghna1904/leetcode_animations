import { coins, label, path, tile, tiles } from './illustrations.ts';
import type { Lesson } from './schema.ts';

export const coinChangeII: Lesson = {
  statement: 'You have unlimited coins of each denomination. Count the distinct combinations that sum to the exact target. Rearranging the same coins leaves the combination unchanged.',
  prerequisites: [
    { term: 'Combination', explanation: 'Only how many coins of each value you use matters.' },
    { term: 'Denomination', explanation: 'A denomination is one coin value, such as 1 or 2.' },
  ],
  sections: [
    {
      id: 'understand', title: 'Decide what counts as different',
      body: ['Imagine paying a cashier who draws tally marks next to each coin value. The payment 1, 2 and the payment 2, 1 leave identical tally marks.'],
      illustrations: [coins('One coin of value 1 and one of value 2.', [1, 2]), coins('Giving the same coins in reverse order changes no tally.', [2, 1])],
      question: {
        prompt: 'How many different combinations do 1 + 2 and 2 + 1 describe?',
        answer: '1', feedback: 'Compare the number of each denomination in the two payments.',
        misconceptions: { '2': 'Two would count different orders. The cashier’s tally contains one 1 and one 2 in both.' },
        hints: ['Ignore which coin came first.', 'Both payments use one of each denomination.', 'Identical tallies identify a single combination.'],
        explanation: 'They describe one combination. The order of payment is irrelevant, unlike the ordered step sequences in Climbing Stairs.',
      },
    },
    {
      id: 'small-case', title: 'Count by the number of large coins',
      body: ['Use coins 1 and 2 to make 4. Exhaustive enumeration can list every ordered string of coins, then remove duplicates. Instead, list possibilities by the number of 2s used and use 1s to fill whatever remains.'],
      question: {
        prompt: 'How many distinct combinations pay 4?',
        answer: '3', options: ['2', '3', '5'], feedback: 'List the possible counts of the 2 coin before deciding how many ones to add.',
        misconceptions: { '5': 'Five counts different orders of 2 + 1 + 1. Group those together.', '2': 'Include an exact payment using only 2s as well as ones that use fewer.' },
        hints: ['Start with zero coins of value 2.', 'One 2 leaves a remainder of 2.', 'Two 2s pay the target with zero ones.'],
        explanation: 'The combinations are 1 + 1 + 1 + 1, 2 + 1 + 1, and 2 + 2. Searching ordered sequences can grow exponentially and produces duplicates. Fixing a coin order lets us split combinations without overlap.',
      },
      afterIllustrations: [coins('Skip coin 2 entirely.', [1, 1, 1, 1]), coins('Use one 2.', [2, 1, 1]), coins('Use two 2s.', [2, 2])],
    },
    {
      id: 'state', title: 'Remember which coins are allowed',
      body: ['The question “How many ways can I pay 4?” has different answers with [1] and [1, 2]. A saved result needs enough information to distinguish those situations.'],
      question: {
        prompt: 'Which pair tells us enough to count an unfinished payment?',
        answer: 'Target amount and how many denominations are allowed',
        options: ['Amount only', 'Target amount and how many denominations are allowed', 'How many coins were spent earlier'],
        feedback: 'The saved count must know whether a combination can use coin 2.',
        misconceptions: { 'Amount only': 'Amount 4 has one combination using only 1s, and more once 2 is allowed.' },
        hints: ['Fix an order for the denomination list.', 'Treat allowed denominations as a prefix of that list.', 'Track that prefix length together with the exact amount.'],
        explanation: 'Use dp[i][a] for the count to make amount a with the first i denominations. This keeps counts for different sets of available coins separate.',
      },
    },
    {
      id: 'derive', title: 'Separate skip and use',
      body: ['For amount 4 with coins [1, 2], split the combinations into those that skip coin 2 and those that use at least one 2. In the second group, remove exactly one 2.'],
      illustrations: [{
        description: 'Removing one 2 leaves amount 2, where the remaining coins may still include another 2.',
        height: 100, marks: [
          tile(68, 43, '4', 'active'), path('M94 43 H146 M137 36 L146 43 L137 50', 'muted'),
          label(187, 43, 'Remove a 2', 'choice'), path('M236 43 H285 M276 36 L285 43 L276 50', 'muted'),
          tile(310, 43, '2', 'active'), label(180, 80, 'The denomination remains available'),
        ],
      }],
      question: {
        prompt: 'After removing one 2, which row should we read for the remaining amount?',
        answer: 'The same row', options: ['The previous row', 'The same row'],
        feedback: 'Ask whether the remainder may use the coin you just removed.',
        misconceptions: { 'The previous row': 'That row excludes 2 entirely. It would miss the remainder of the combination 2 + 2.' },
        hints: ['Coin supply is unlimited.', 'For the payment 2 + 2, removing one 2 leaves another 2.', 'Stay in the row that still allows denomination 2.'],
        explanation: 'Read the current row for the use case. Prepending one coin to each remainder combination reconstructs exactly the use group. Read the previous row for the skip group, then add them.',
      },
      after: ['Start dp[0][0] = 1 and dp[0][a > 0] = 0. For each row i, dp[i][a] = dp[i − 1][a] plus dp[i][a − c] when coin c fits. Scan amounts upward so the current-row remainder is ready. For the example, dp[2][4] = 1 + 2 = 3.'],
      launch: true,
    },
  ],
  java: [
    { code: 'class Solution {' }, { code: '    public int change(int amount, int[] coins) {' },
    { code: '        int[][] dp = new int[coins.length + 1][amount + 1];', why: 'Rows represent available denominations. Columns represent amounts.' },
    { code: '        dp[0][0] = 1;', why: 'The empty payment is one way to make zero with no coins.', phase: 'base' },
    { code: '        for (int i = 1; i <= coins.length; i++) {', why: 'Allow one new denomination per row.' },
    { code: '            int coin = coins[i - 1];', why: 'The ith denomination has array index i − 1.' },
    { code: '            for (int a = 0; a <= amount; a++) {', why: 'Smaller amounts in this row are already computed.' },
    { code: '                dp[i][a] = dp[i - 1][a];', why: 'Start with combinations that skip the new coin.', phase: 'update' },
    { code: '                if (coin <= a) dp[i][a] += dp[i][a - coin];', why: 'Add the disjoint group using the coin at least once.', phase: 'update' },
    { code: '            }' }, { code: '        }' },
    { code: '        return dp[coins.length][amount];', why: 'Read the count for the target with all coins allowed.', phase: 'return' },
    { code: '    }' }, { code: '}' },
  ],
  complexity: 'O(C × A) time and O(C × A) extra space for C denominations and target A. A one-row version loops over coins first and amounts upward, using O(A) extra space.',
  mistakes: ['Amount zero has one empty combination. An unreachable positive amount has zero combinations.', 'Using the previous row for the use case limits the coin to one copy.', 'In the one-row version, scanning amounts outside the coin loop can count permutations.'],
  related: [
    { slug: 'coin-change', title: 'Coin Change', prompt: 'Find the minimum number of coins for an exact payment.' },
    { slug: 'partition-equal-subset-sum', title: 'Partition Equal Subset Sum', prompt: 'Watch what changes when each item is available only once.' },
  ],
};

export const partition: Lesson = {
  statement: 'Split all positive numbers into two groups with equal totals. Each entry must belong to exactly one group, even when two entries have the same value.',
  prerequisites: [
    { term: 'Subset', explanation: 'Select some input positions, using each at most once.' },
    { term: 'Half the total', explanation: 'If one group reaches exactly half, the remaining entries form the other half.' },
  ],
  sections: [
    {
      id: 'understand', title: 'Balance two bags',
      body: ['Imagine packing labeled weights into two bags. Once one bag holds half the total weight, every remaining weight automatically belongs in the other bag.'],
      illustrations: [tiles('The bag with weight 11 balances the bag with weights 1, 5, and 5.', [11, '=', 1, 5, 5], ['active', 'muted', 'choice', 'choice', 'choice'], 'Each bag holds 11 units')],
      question: {
        prompt: 'What target should one bag reach for [1, 5, 11, 5]?',
        answer: '11', feedback: 'Add all four entries and divide the total evenly across two bags.',
        misconceptions: { '22': 'Twenty-two is the weight of both bags together.', '5': 'The bags can contain different numbers of items. Compare their total weights.' },
        hints: ['Use both occurrences of 5 when computing the total.', 'The total is 22.', 'Each bag must get half of 22.'],
        explanation: 'The target is 11. Put the 11 on one side and 1 + 5 + 5 on the other. Any subset of weight 11 is sufficient.',
      },
    },
    {
      id: 'small-case', title: 'Try include and exclude by hand',
      body: ['Try [2, 3, 7]. The total is 12. Brute force assigns every entry to one bag or the other. A shortcut that only fills one bag by working largest-first still needs to know which legal sums are possible.'],
      illustrations: [tiles('Each numbered tile is a single available weight.', [2, 3, 7], ['choice', 'choice', 'blocked'], 'Aim for exactly 6')],
      question: {
        prompt: 'Is a group of total 6 possible?',
        answer: 'No', options: ['Yes', 'No'], feedback: 'Check the subsets without 7. A group containing 7 already exceeds 6.',
        misconceptions: { Yes: '3 + 3 would work arithmetically, but the input contains only one entry worth 3.' },
        hints: ['The 7 cannot belong in a group of weight 6.', 'The remaining weights are 2 and 3.', 'Even using both remaining weights gives only 5.'],
        explanation: 'No. Even totals are necessary but may be impossible to split. A full include-or-exclude search has up to 2ⁿ subsets and can reach the same remaining sum through several paths.',
      },
    },
    {
      id: 'state', title: 'Track the available entries',
      body: ['With just entry 3, you can make 3 but cannot use it twice. With entries [3, 3], two different positions allow a sum of 6. A boolean stores whether a sum is possible, yes or no.'],
      question: {
        prompt: 'After taking the current 3 toward a target of 6, which entries can you use to finish?',
        answer: 'Only earlier entries', options: ['Only earlier entries', 'Earlier entries and the current 3'],
        feedback: 'The current entry has already been assigned to the chosen subset.',
        misconceptions: { 'Earlier entries and the current 3': 'Allowing that same position again treats one weight as an unlimited supply.' },
        hints: ['Each tile represents one physical weight.', 'You just put the current tile into the bag.', 'The smaller subproblem has one fewer available entry.'],
        explanation: 'Use only earlier entries. Let dp[i][s] mean that a subset of the first i entries reaches sum s. The take and skip cases both consult row i − 1.',
      },
    },
    {
      id: 'derive', title: 'Combine the take-or-skip cases',
      body: ['For entries [1, 2, 5], consider the table for sums up to 6. The first two entries can make 0, 1, 2, or 3. The new entry is worth 5.'],
      question: {
        prompt: 'Can the first three entries make sum 6?',
        answer: 'Yes', options: ['Yes', 'No'], feedback: 'Try the take case even though the previous row cannot make 6 on its own.',
        misconceptions: { No: 'Skipping 5 fails, but taking it reduces the remaining target to 1.' },
        hints: ['The new entry fits inside 6.', 'Taking 5 leaves 6 − 5.', 'Check whether the first two entries can make 1.'],
        explanation: 'Yes, take 5 and then take 1 from the prefix. The table cell is true if either choice succeeds. This example is a table exercise. The whole array totals 8, so an equal partition would ask for sum 4 instead.',
      },
      after: ['Reject odd totals. Set dp[0][0] = true and positive sums in row zero to false. For entry x at row i, dp[i][s] = dp[i − 1][s] OR (s ≥ x AND dp[i − 1][s − x]). Return the cell for all entries and half the total.'],
      launch: true,
    },
  ],
  java: [
    { code: 'class Solution {' }, { code: '    public boolean canPartition(int[] nums) {' },
    { code: '        int total = 0;', why: 'Compute the weight of both groups together.' },
    { code: '        for (int x : nums) total += x;', why: 'Count every occurrence, including equal values.' },
    { code: '        if (total % 2 != 0) return false;', why: 'Two equal integer sums always add up to an even number.', phase: 'odd' },
    { code: '        int target = total / 2;', why: 'Finding one half determines the other.' },
    { code: '        boolean[][] dp = new boolean[nums.length + 1][target + 1];', why: 'Positive sums in the empty row default to false.' },
    { code: '        dp[0][0] = true;', why: 'An empty selection reaches zero.' },
    { code: '        for (int i = 1; i <= nums.length; i++) {', why: 'Add one available entry to the previous prefix.' },
    { code: '            int x = nums[i - 1];', why: 'Use the value at the new position.' },
    { code: '            for (int s = 0; s <= target; s++) {', why: 'Test every sum that may contribute to the target.' },
    { code: '                dp[i][s] = dp[i - 1][s] || (s >= x && dp[i - 1][s - x]);', why: 'Skip x or take it once and solve the remainder using earlier positions.', phase: 'update' },
    { code: '            }' }, { code: '        }' },
    { code: '        return dp[nums.length][target];', why: 'Read the half-total decision after all entries are available.', phase: 'return' },
    { code: '    }' }, { code: '}' },
  ],
  complexity: 'O(n × T) time and O(n × T) extra space, where T is half the total. This depends on the numeric target. A one-row implementation uses O(T) extra space by scanning sums downward.',
  mistakes: ['An odd total is impossible. An even total still needs a subset check.', 'In an in-place one-row implementation, scan sums downward to avoid reusing this entry within the same pass.', 'Equal values at different positions are separate items. Do not remove duplicates.'],
  related: [
    { slug: 'coin-change-ii', title: 'Coin Change II', prompt: 'Compare the take case when an unlimited number of coins is allowed.' },
    { slug: 'house-robber', title: 'House Robber', prompt: 'Apply the take-or-skip split under an adjacency restriction.' },
  ],
};
