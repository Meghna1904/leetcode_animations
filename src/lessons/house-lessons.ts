import { houses } from './illustrations.ts';
import type { Lesson } from './schema.ts';

export const houseRobber: Lesson = {
  statement: 'A row of houses contains different amounts of money. Choose houses to maximize the total, with the rule that two neighbors cannot both be chosen.',
  prerequisites: [
    { term: 'Adjacent', explanation: 'Houses with consecutive indices are neighbors.' },
    { term: 'Prefix', explanation: 'The first k houses are a prefix of length k.' },
  ],
  sections: [
    {
      id: 'understand', title: 'Understand the neighbor rule',
      body: ['Think of selecting shops for inspection when a pair of neighbors share an alarm. Choosing one blocks its immediate neighbors.'],
      illustrations: [houses('Select the middle house and both neighboring houses are blocked.', [4, 5, 4], ['blocked', 'active', 'blocked'])],
      question: {
        prompt: 'If you select the first house, which other house may still be selected?',
        answer: 'The third house', options: ['The middle house', 'The third house', 'Neither'],
        feedback: 'The alarm links consecutive houses. Check which house shares a wall with the first.',
        misconceptions: { 'The middle house': 'The first and middle houses are neighbors.', Neither: 'The first and third have a house between them.' },
        hints: ['Label the houses 1, 2, and 3.', 'House 1 is next to house 2.', 'One house is two positions away from house 1.'],
        explanation: 'The third house can be selected with the first. Only directly adjacent houses conflict.',
      },
    },
    {
      id: 'small-case', title: 'Try the largest house first',
      body: ['With [4, 5, 4], try choosing the biggest amount immediately. Then set 5 aside and list what the two end houses can contribute together.'],
      question: {
        prompt: 'What is the best legal total from [4, 5, 4]?',
        answer: '8', feedback: 'Test the totals with and without the middle house.',
        misconceptions: { '5': 'Five is the best single house. The task allows more than one house if they are separated.', '9': 'Five plus either four uses two adjacent houses.' },
        hints: ['The middle house blocks both ends.', 'If you skip it, the ends do not block each other.', 'Add 4 + 4.'],
        explanation: 'The two ends give 8. Choosing the largest amount immediately achieves only 5, because it blocks the useful pair.',
      },
      afterIllustrations: [houses('Skipping the middle frees both end houses for a total of 8.', [4, 5, 4], ['active', 'muted', 'active'])],
    },
    {
      id: 'state', title: 'Split into take and skip',
      body: ['A brute-force search tries taking or skipping each house, giving exponentially many branches. Look at the last house in a prefix and separate all valid choices by whether that house is included.'],
      question: {
        prompt: 'If a prefix has k houses and k is at least 2, how many earlier houses remain eligible after taking the last house?',
        answer: 'k - 2', options: ['k - 1', 'k - 2', '0'],
        feedback: 'Remove the house you just took and the neighbor it blocks.',
        misconceptions: { 'k - 1': 'That leaves the immediate neighbor eligible even though you chose the last house.', '0': 'The alarm blocks one earlier house. Houses farther back can still contribute.' },
        hints: ['Start with k houses.', 'The taken house accounts for one.', 'The house right before it is unavailable.'],
        explanation: 'The first k − 2 remain eligible. If you skip the last house, the first k − 1 are eligible. Save the best total for each prefix as dp[k], so those answers can be reused.',
      },
    },
    {
      id: 'derive', title: 'Compare the two totals',
      body: ['For [2, 7, 9, 3], the best total for the first two houses is 7, and for the first three it is 11. Treat the final 3 as the house you are deciding about.'],
      question: {
        prompt: 'Complete the prefix table by filling dp[4].',
        answer: '11', feedback: 'Compare taking 3 with the first two houses against keeping the best of the first three.',
        misconceptions: { '10': 'Ten is what taking 3 gives you. Skipping it keeps another valid candidate.', '14': 'Adding 3 to the three-house optimum could put the last two houses together.' },
        hints: ['Taking 3 rules out the house worth 9.', 'The take case gives 3 + 7.', 'Skipping 3 preserves the total of 11.'],
        explanation: 'Keep 11. The take total is 10. Every valid selection takes or skips the last house, so the better of the two cases is the best for the prefix.',
      },
      after: ['Base cases: dp[0] = 0 and dp[1] = nums[0]. For k ≥ 2, dp[k] = max(dp[k − 1], nums[k − 1] + dp[k − 2]). Compute shorter prefixes first, then return dp[n].'],
      launch: true,
    },
  ],
  java: [
    { code: 'class Solution {' }, { code: '    public int rob(int[] nums) {' },
    { code: '        int[] dp = new int[nums.length + 1];', why: 'Use prefix length as the index. The empty prefix starts at zero.' },
    { code: '        dp[1] = nums[0];', why: 'The first house is the only possible selection in this prefix. Its value is nonnegative.', phase: 'base' },
    { code: '        for (int k = 2; k <= nums.length; k++) {', why: 'Extend the solved prefix by one house at a time.' },
    { code: '            int take = nums[k - 1] + dp[k - 2];', why: 'Include the new house and exclude its immediate neighbor.', phase: 'update' },
    { code: '            dp[k] = Math.max(dp[k - 1], take);', why: 'Compare the take case with the best total that skips this house.', phase: 'update' },
    { code: '        }' },
    { code: '        return dp[nums.length];', why: 'The last prefix covers the whole street.', phase: 'return' },
    { code: '    }' }, { code: '}' },
  ],
  complexity: 'O(n) time and O(n) extra space for the table. Keeping only two prior totals uses O(1) extra space.',
  mistakes: ['Never add the current value to the best total for the immediately preceding prefix. That prefix might include the adjacent house.', 'The input contains at least one house. When there is one, the answer is its value.', 'A row of zero-valued houses has best total 0.'],
  related: [
    { slug: 'house-robber-ii', title: 'House Robber II', prompt: 'Work out how the first and last houses interact on a circular street.' },
    { slug: 'solving-questions-with-brainpower', title: 'Solving Questions With Brainpower', prompt: 'Compare take and skip when the number of blocked positions varies.' },
  ],
};

export const houseRobberII: Lesson = {
  statement: 'Choose nonadjacent houses on a circular street to maximize money. The first and last houses are next to one another.',
  prerequisites: [
    { term: 'Circular adjacency', explanation: 'Consecutive houses are neighbors, and the street also connects its two ends.' },
    { term: 'Best of two cases', explanation: 'When every valid solution belongs to at least one case, the best overall answer is the best case answer.' },
  ],
  sections: [
    {
      id: 'understand', title: 'See where the street closes',
      body: ['Picture a street that loops around a park. Drawing it as a row is convenient, but the road from the last house back to the first still exists.'],
      illustrations: [houses('The extra link connects the two houses worth 2.', [2, 3, 2], ['blocked', 'muted', 'blocked'], true)],
      question: {
        prompt: 'Can both houses worth 2 be chosen in this ring?',
        answer: 'No', options: ['Yes', 'No'], feedback: 'Follow the link that wraps from the last house to the first.',
        misconceptions: { Yes: 'There is a middle house between them in the drawing, but the ring closes at the ends.' },
        hints: ['Look at the two end positions.', 'They are connected by the wraparound link.', 'The alarm applies to that link too.'],
        explanation: 'No. The first and last houses are neighbors. In this three-house ring every pair conflicts, so the best total is 3.',
      },
    },
    {
      id: 'small-case', title: 'Try a four-house ring',
      body: ['Use [1, 2, 3, 1]. If you take the house worth 3, check both of its immediate neighbors. If you take the first house, check the wraparound neighbor too.'],
      illustrations: [houses('A circle with four houses. The linked ends both hold 1.', [1, 2, 3, 1], ['muted', 'muted', 'active', 'muted'], true)],
      question: {
        prompt: 'What is the best valid total?',
        answer: '4', feedback: 'Try the opposite pairs. Adjacent pairs and triples cannot be used.',
        misconceptions: { '5': 'The houses worth 2 and 3 are adjacent.', '3': 'Three is a valid single house total. An opposite house might still be eligible.' },
        hints: ['Try taking the house worth 3.', 'Its neighbors have values 2 and the final 1.', 'The first 1 is opposite the 3.'],
        explanation: 'Choose the first and third houses for a total of 4. The other opposite pair gives 3, and no single house beats 4.',
      },
    },
    {
      id: 'state', title: 'Find two straight streets',
      body: ['One brute-force solution enumerates all subsets and rejects neighboring pairs, including the two ends. That can grow exponentially. To borrow the linear solution, first break the circular link without excluding a valid winner.'],
      question: {
        prompt: 'Which two cases together cover every valid selection?',
        answer: 'Exclude the first, or exclude the last',
        options: ['Exclude both ends', 'Exclude the first, or exclude the last', 'Require both ends'],
        feedback: 'The rule only says the two ends cannot appear together.',
        misconceptions: { 'Exclude both ends': 'That would miss the winning first-and-third pair of [1, 2, 3, 1].', 'Require both ends': 'Those two houses share a circular link.' },
        hints: ['At least one end must be absent.', 'Remove the first house and solve the remaining line.', 'Make the other case by removing the last house.'],
        explanation: 'A legal selection excludes the first or excludes the last, possibly both. In either case, the remaining houses form a straight street. Solve the two ranges independently and keep the larger total.',
      },
    },
    {
      id: 'derive', title: 'Reuse the prefix decision',
      body: ['For [2, 3, 2, 8], the range without the last house is [2, 3, 2]. The range without the first is [3, 2, 8]. Apply the take-or-skip rule separately.'],
      question: {
        prompt: 'After comparing the best totals from the two straight streets, what should the circular answer be?',
        answer: '11', feedback: 'Compute the best legal selection in each range before comparing the two totals.',
        misconceptions: { '15': 'Four plus eleven adds answers from two alternative cases. They cannot be combined.', '10': 'Taking the first 2 and the last 8 violates the circular link.' },
        hints: ['In the first range the two 2s can be paired.', 'In the second range 3 and 8 are separated by 2.', 'Compare max(4, 11).'],
        explanation: 'The best is 11 from the range [3, 2, 8]. Houses worth 3 and 8 are separated, and neither is the original first house.',
      },
      after: ['Inside either range, let dp[k] be the best total over its first k houses. Start with dp[0] = 0 and dp[1] = the range’s first value. Then dp[k] = max(dp[k − 1], dp[k − 2] + current value). Compare the answers for ranges [0, n − 2] and [1, n − 1]. With only one house, return its value directly.'],
      launch: true,
    },
  ],
  java: [
    { code: 'class Solution {' }, { code: '    public int rob(int[] nums) {' },
    { code: '        int n = nums.length;', why: 'The input length determines both ranges.' },
    { code: '        if (n == 1) return nums[0];', why: 'The only house can be chosen without a second house.', phase: 'single' },
    { code: '        return Math.max(line(nums, 0, n - 2), line(nums, 1, n - 1));', why: 'Compare two alternatives, each excluding one endpoint.', phase: 'return' },
    { code: '    }' },
    { code: '    private int line(int[] nums, int first, int last) {', why: 'Solve one inclusive linear range at a time.' },
    { code: '        int twoBack = 0, oneBack = 0;', why: 'Before the first house there is no money available.' },
    { code: '        for (int i = first; i <= last; i++) {', why: 'Process houses in the chosen range only.' },
    { code: '            int best = Math.max(oneBack, twoBack + nums[i]);', why: 'Skipping keeps the old optimum. Taking adds the best before the neighbor.', phase: 'update' },
    { code: '            twoBack = oneBack;', why: 'Shift the older prefix total forward.' },
    { code: '            oneBack = best;', why: 'Remember the complete prefix through house i.' },
    { code: '        }' },
    { code: '        return oneBack;', why: 'Return the best selection from this range.' },
    { code: '    }' }, { code: '}' },
  ],
  complexity: 'O(n) time for the two passes and O(1) extra space for the rolling totals.',
  mistakes: ['The one-house case needs an early return because both reduced ranges would be empty.', 'With two houses, take the larger value. They are neighbors.', 'Use inclusive endpoints consistently. Each reduced range must contain exactly n − 1 houses.'],
  related: [
    { slug: 'house-robber', title: 'House Robber', prompt: 'Derive the straight-street rule without the circular link.' },
    { slug: 'min-cost-climbing-stairs', title: 'Min Cost Climbing Stairs', prompt: 'Try another algorithm that only needs two earlier states.' },
  ],
};
