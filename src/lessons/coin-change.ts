import { coins, label, path, tiles } from './illustrations.ts';
import type { Lesson } from './schema.ts';

export const coinChange: Lesson = {
  statement: 'You have an unlimited supply of each listed coin. Make the exact target using as few coins as possible. Return −1 if the target cannot be made.',
  prerequisites: [
    { term: 'Exact sum', explanation: 'The coin values must add up to the target.' },
    { term: 'Minimum', explanation: 'Of all the valid combinations, count the coins in the shortest one.' },
    { term: 'Array index', explanation: 'An index is a numbered slot. Slot 4 can hold an answer for amount 4.' },
  ],
  sections: [
    {
      id: 'understand', title: 'Understand the task',
      body: ['Imagine paying at a machine that gives no change. With coins worth 1, 2, and 5, every valid payment for a price of 11 must total 11.'],
      illustrations: [coins('The three denominations. Each is available as many times as you need.', [1, 2, 5])],
      question: {
        prompt: 'If you already chose two coins worth 5 each, how much is left to pay?',
        answer: '1', feedback: 'Add the two values first, then compare that total with the price.',
        misconceptions: { '2': 'Two is the number of coins you used. Measure the amount still owed.' },
        hints: ['Both coins have the same value.', 'The payment so far is 5 + 5.', 'You need the difference between 11 and 10.'],
        explanation: 'One unit remains. A coin worth 1 completes the payment with three coins. Paying with eleven 1s is exact too, but costs more coins.',
      },
      afterIllustrations: [coins('A three-coin payment for 11.', [5, 5, 1], '5 + 5 + 1 = 11')],
    },
    {
      id: 'small-case', title: 'Try a small case',
      body: ['Change the denominations to 1, 3, and 4. Write down a payment for 6. Start with the largest coin and see what you have to add.'],
      illustrations: [coins('Available denominations for this case.', [1, 3, 4])],
      question: {
        prompt: 'How many coins do you use if you always take the largest one that still fits?',
        answer: '3', options: ['2', '3', '6'],
        feedback: 'After taking 4, check which denominations actually fit in the remaining amount.',
        misconceptions: { '2': 'A two-coin payment may exist. Follow the largest-first rule for this question.', '6': 'Six is the amount to pay. Count the physical coins you end up using.' },
        hints: ['Start with 4.', 'After 4, the remaining amount is 2.', 'Only the 1 coin fits both of the next remainders.'],
        explanation: 'Largest-first uses 4 + 1 + 1, or three coins. Two 3s also pay 6 and use fewer coins. One coin cannot work because denomination 6 is absent.',
      },
      afterIllustrations: [coins('Largest-first needs three coins.', [4, 1, 1]), coins('Two coins of value 3 make the same payment.', [3, 3])],
    },
    {
      id: 'choices', title: 'Compare first choices',
      body: ['Largest-first commits early. An exhaustive search tries each coin that fits, then repeats from the new remainder. For 6, the first choice can leave 5, 3, or 2.'],
      illustrations: [{
        description: 'The first search split for amount 6. The branch labels are the coins taken.',
        height: 112, marks: [
          label(180, 17, 'Remaining: 6', 'active'),
          path('M180 31 V45 H67 V85 M180 45 V85 M180 45 H293 V85', 'muted'),
          label(67, 68, 'Take 1', 'choice'), label(180, 68, 'Take 3', 'choice'), label(293, 68, 'Take 4', 'choice'),
          label(67, 98, '5 left'), label(180, 98, '3 left'), label(293, 98, '2 left'),
        ],
      }],
      question: {
        prompt: 'Which remainder do you get in both branches, “take 1 then 3” and “take 4”?',
        answer: '2', feedback: 'Subtract each branch’s total payment from 6.',
        misconceptions: { '4': 'Four is how much each branch has paid so far. Find the amount they still owe.' },
        hints: ['Follow the two paths separately.', 'In the longer branch you take 1 + 3.', 'Both branches have paid 4 of the 6.'],
        explanation: 'Both see 2 left. Recomputing the best payment for 2 in every branch wastes work. With several choices, an exhaustive search can grow exponentially as the target grows.',
      },
    },
    {
      id: 'state', title: 'Find the smaller question',
      body: ['Both branches still have the same unlimited coin supply. The count you already spent gets added outside the smaller question.'],
      question: {
        prompt: 'What should slot 2 remember so any branch can use it?',
        answer: 'Fewest coins to make amount 2',
        options: ['First coin ever chosen', 'Fewest coins to make amount 2', 'Number of ways to make amount 2'],
        feedback: 'The stored answer needs to help minimize the total number of coins.',
        misconceptions: { 'First coin ever chosen': 'The same remainder can come from different first coins. Those paths have the same choices from here.', 'Number of ways to make amount 2': 'Counting combinations answers a different question from minimizing their lengths.' },
        hints: ['Slot 2 stands for the remaining amount 2.', 'The next branch needs an answer independent of earlier coins.', 'Keep the length of the shortest exact payment for that amount.'],
        explanation: 'Let dp[a] be the minimum coins needed to make exactly amount a. Saving smaller answers for reuse is dynamic programming. Unlimited coin supply makes the amount alone sufficient.',
      },
    },
    {
      id: 'derive', title: 'Build the rule',
      body: ['With coins 1, 3, and 4, the best counts for amounts 5, 3, and 2 are 2, 1, and 2. Each is the remainder after one first choice for 6.'],
      illustrations: [tiles('The remainder counts are known. Your job is to fill the target slot.', [2, 1, 2, '?'], ['choice', 'choice', 'choice', 'active'], 'Amounts 5, 3, 2, and then 6')],
      question: {
        prompt: 'Fill the missing slot dp[6]. Which count results after comparing all three first choices?',
        answer: '2', feedback: 'Add one coin to each known remainder count before comparing.',
        misconceptions: { '1': 'One is the count for a remainder of 3. The first 3 coin still contributes to the full payment.', '3': 'Two branches do use three coins, but check the branch that leaves 3.' },
        hints: ['A full payment includes the first coin.', 'Try 1 + dp[5], 1 + dp[3], and 1 + dp[2].', 'The three candidates are 3, 2, and 3.'],
        explanation: 'The minimum is 2. Every valid payment starts with some fitting coin c. Once c is chosen, a better payment for the remainder would improve the full payment, so take the best remainder and add one.',
      },
      after: ['Base case: dp[0] = 0. Mark other amounts unreachable initially. For a > 0, dp[a] is the minimum of 1 + dp[a − c] over fitting coins whose remainder is reachable.', 'Fill amounts in increasing order so every smaller remainder is ready. If no candidate works, leave the slot unreachable and return −1 for an unreachable target.'],
      launch: true,
    },
  ],
  java: [
    { code: 'class Solution {' },
    { code: '    public int coinChange(int[] coins, int amount) {' },
    { code: '        int unseen = amount + 1;', why: 'Any valid payment uses at most amount coins because every coin is worth at least one.' },
    { code: '        int[] dp = new int[amount + 1];', why: 'Allocate a slot for each amount, including zero.' },
    { code: '        java.util.Arrays.fill(dp, unseen);', why: 'Treat every amount as unreachable until a valid payment proves otherwise.' },
    { code: '        dp[0] = 0;', why: 'Paying zero needs zero coins.', phase: 'base' },
    { code: '        for (int a = 1; a <= amount; a++) {', why: 'Finish smaller remainders before using them.' },
    { code: '            for (int coin : coins) {', why: 'Try each possible first coin.' },
    { code: '                if (coin <= a && dp[a - coin] != unseen) {', why: 'Only consider choices that fit and have a payable remainder.' },
    { code: '                    dp[a] = Math.min(dp[a], 1 + dp[a - coin]);', why: 'Keep the smallest full payment found for a.', phase: 'update' },
    { code: '                }' }, { code: '            }' }, { code: '        }' },
    { code: '        return dp[amount] == unseen ? -1 : dp[amount];', why: 'Translate the unreachable marker to the required return value.', phase: 'return' },
    { code: '    }' }, { code: '}' },
  ],
  complexity: 'O(A × C) time and O(A) extra space, where A is the target and C is the number of coin denominations.',
  mistakes: [
    'For amount 0, return 0 even if no positive amount can be paid.',
    'With only coin 2 and target 3, no combination works. Return −1.',
    'Take a minimum across choices. Adding the choices together would answer a different problem.',
  ],
  related: [
    { slug: 'coin-change-ii', title: 'Coin Change II', prompt: 'Count combinations of coins instead of finding the shortest payment.' },
    { slug: 'partition-equal-subset-sum', title: 'Partition Equal Subset Sum', prompt: 'Decide if an exact sum is possible when each item can be used once.' },
  ],
};
