export type Prop = 'person' | 'monkey' | 'brick' | 'ladder' | 'banana' | 'orange' | 'rotten' | 'boat' | 'coin' | 'house' | 'stone';

interface City {
  kind: 'city';
  at: number;
  bricks: number;
  ladder: number;
  used: ('brick' | 'ladder')[];
}

interface Stairs {
  kind: 'stairs';
  route?: number[];
  alternative?: number[];
  fees?: number[];
  tag: string;
}

interface Bananas {
  kind: 'bananas';
  rate?: number;
  hours?: number[];
}

interface Stick {
  kind: 'stick';
  cuts: number[];
  cost: number;
}

export interface PropGroup {
  label: string;
  items: { prop: Prop; value?: string; dimmed?: boolean }[];
}

interface Objects {
  kind: 'objects';
  groups: PropGroup[];
}

interface Stones {
  kind: 'stones';
  route: number[];
}

interface Water {
  kind: 'water';
  walls?: [number, number];
}

interface Books {
  kind: 'books';
  from: number;
  to: number;
  at?: number;
}

export type StoryPicture = City | Stairs | Bananas | Stick | Objects | Stones | Water | Books;

interface StoryFrame {
  picture: StoryPicture;
  alt: string;
  explanation: string;
}

interface Story {
  setup: string;
  frames: StoryFrame[];
  answer: string;
}

const frame = (picture: StoryPicture, alt: string, explanation: string): StoryFrame => ({ picture, alt, explanation });
const city = (at: number, bricks: number, ladder: number, used: City['used'] = []): City => ({ kind: 'city', at, bricks, ladder, used });
const stairs = (tag: string, route?: number[], fees?: number[], alternative?: number[]): Stairs =>
  ({ kind: 'stairs', tag, route, fees, alternative });
const fees = [10, 15, 20];

export const stories: Readonly<Partial<Record<string, Story>>> = {
  'furthest-building-you-can-reach': {
    setup: 'You’re crossing a row of rooftops with three bricks and one ladder. A climb of two height units costs two bricks. Your ladder can cover any one climb, and a level or downward move costs nothing. How far can you get before your supplies run out?',
    frames: [
      frame(city(0, 3, 1), 'Four rooftops have heights 1, 3, 7, and 8. The climber is on the first roof with three bricks and one ladder.',
        'Look at the height increases: first 2, then 4, then 1. The ladder covers one gap, so think about where it saves the most bricks.'),
      frame(city(1, 1, 1, ['brick']), 'The climber uses two bricks to reach the second roof. One brick and one ladder remain.',
        'Spend two bricks on the first climb. Using the ladder here would leave too few bricks for the next climb of four.'),
      frame(city(2, 1, 0, ['brick', 'ladder']), 'The ladder bridges the four-unit climb to the third roof. The climber still has one brick.',
        'Use the ladder where it saves four bricks. You’re now on the third roof and still have one brick.'),
      frame(city(3, 0, 0, ['brick', 'ladder', 'brick']), 'The final brick covers the one-unit climb to the fourth roof. No supplies remain.',
        'Use the last brick for the smallest climb. That lands you on building index 3. In a longer row, keep the ladder available for the largest climb you’ve needed so far.'),
    ],
    answer: 'Building index 3 (the fourth roof)',
  },
  'climbing-stairs': {
    setup: 'You’re at the bottom of a three-step staircase. You can take one step or hop over one step at a time. Count the routes by the order of those moves. A hop at the beginning and the same hop at the end are different routes.',
    frames: [
      frame(stairs('Start on the ground'), 'A person stands on the ground facing three stairs.',
        'Start at ground level. A move can rise either one stair or two stairs. You must land exactly on stair 3.'),
      frame(stairs('Route 1 · 1 + 1 + 1', [0, 1, 2, 3]), 'The person visits stairs one, two, and three in order.',
        'Take three single steps. Every stair gets a landing.'),
      frame(stairs('Route 2 · 1 + 2', [0, 1, 3]), 'The person lands on stair one, then takes a double step to stair three.',
        'Take one step, then hop two stairs. Stair 2 is skipped.'),
      frame(stairs('Route 3 · 2 + 1', [0, 2, 3]), 'The person takes a double step to stair two, then a single step to stair three.',
        'Take the double step first this time. The routes are distinct because you land on different stairs along the way.'),
    ],
    answer: '3 routes',
  },
  'min-cost-climbing-stairs': {
    setup: 'The stairs have tolls. You pay the toll on the stair you leave, then move up one or two places. You can start on either of the first two stairs, and the landing after the last stair is free.',
    frames: [
      frame(stairs('Fees when you leave a stair', undefined, fees), 'Three priced stairs charge 10, 15, and 20. The landing after them is free.',
        'The stairs cost 10, 15, and 20. A low starting toll only helps if the entire trip stays cheap.'),
      frame(stairs('Start at 0 · pay 10 + 15', [0, 1, 3], fees, [0, 2, 3]), 'Two routes start at stair zero: through stair one for 25, or through stair two for 30.',
        'If you begin at stair 0, you must leave it and one more priced stair. The cheapest such trip costs 10 + 15 = 25.'),
      frame(stairs('Start at 1 · pay 15', [1, 3], fees), 'The person starts at stair one and hops directly to the free landing, paying 15.',
        'Start one stair higher and jump straight to the landing. You only pay the fee on stair 1, so this route costs 15.'),
    ],
    answer: '15',
  },
  'koko-eating-bananas': {
    setup: 'Koko has four banana piles and eight hours before the guards return. In any hour she eats from just one pile. If she finishes it early, she waits until the next hour before starting another pile. What’s her slowest workable eating speed?',
    frames: [
      frame({ kind: 'bananas' }, 'Koko has piles of 3, 6, 7, and 11 bananas and eight hours.', 'The clock counts whole hours per pile. Even a single banana left in a pile takes one more hour.'),
      frame({ kind: 'bananas', rate: 3, hours: [1, 2, 3, 4] }, 'At three bananas per hour the four piles take 1, 2, 3, and 4 hours, for 10 hours total.',
        'Try three bananas an hour. When Koko reaches the pile of seven, she eats 3, then 3, then 1. Across all four piles she takes ten hours and misses the deadline.'),
      frame({ kind: 'bananas', rate: 4, hours: [1, 2, 2, 3] }, 'At four bananas per hour the four piles take 1, 2, 2, and 3 hours, for eight hours total.',
        'At four an hour, each pile takes 1, 2, 2, and 3 hours. That fits exactly. Since speed three is too slow, every slower speed is too.'),
    ],
    answer: '4 bananas per hour',
  },
  'minimum-cost-to-cut-a-stick': {
    setup: 'You’re cutting a seven-unit stick at the pencil marks 1, 3, and 5. Every cut is charged by the length of the piece currently on the workbench. Cutting in a different order changes the size of the pieces you pay for next.',
    frames: [
      frame({ kind: 'stick', cuts: [], cost: 0 }, 'A wooden stick spans 0 to 7, with marks at 1, 3, and 5.', 'All three marks are on one stick. Whatever you cut first costs seven.'),
      frame({ kind: 'stick', cuts: [3], cost: 7 }, 'A cut at 3 separates the stick into pieces of lengths three and four.', 'Cut at 3 first. The remaining marks land in different pieces, one of length 3 and one of length 4.'),
      frame({ kind: 'stick', cuts: [3, 1], cost: 10 }, 'Cutting at 1 splits the length-three piece, bringing the cost to ten.', 'Cut at 1 next. You only pay for the length-three left piece.'),
      frame({ kind: 'stick', cuts: [3, 1, 5], cost: 14 }, 'All three cuts are made. The last cut costs four, for a total of fourteen.',
        'The last cut costs four. Starting at 1 would cost at least 17, and starting at 5 would cost at least 15. The middle first cut gives the cheapest total.'),
    ],
    answer: '14',
  },
  'boats-to-save-people': {
    setup: 'Three hikers reach a river. Each rescue boat can carry at most two people, and their combined weight cannot exceed 3. You want everyone across using as few boats as possible.',
    frames: [
      frame({ kind: 'objects', groups: [{ label: 'Waiting at the dock', items: [{ prop: 'person', value: '1' }, { prop: 'person', value: '2' }, { prop: 'person', value: '3' }] }] },
        'Three people of weights 1, 2, and 3 stand at the dock.', 'Try to pair the heaviest hiker with the lightest. If that pair is too heavy, nobody else can ride with the heaviest.'),
      frame({ kind: 'objects', groups: [{ label: 'Boat 1', items: [{ prop: 'boat' }, { prop: 'person', value: '3' }] }, { label: 'On shore', items: [{ prop: 'person', value: '1' }, { prop: 'person', value: '2' }] }] },
        'The weight-three hiker has their own boat, and hikers of weights one and two wait on shore.', 'Even 3 + 1 exceeds the limit. Send the heaviest hiker alone.'),
      frame({ kind: 'objects', groups: [{ label: 'Boat 1', items: [{ prop: 'boat' }, { prop: 'person', value: '3' }] }, { label: 'Boat 2', items: [{ prop: 'boat' }, { prop: 'person', value: '1' }, { prop: 'person', value: '2' }] }] },
        'One boat carries the hiker of weight three; the other carries the hikers of weights one and two.', 'The two remaining hikers fit together at exactly the weight limit.'),
    ],
    answer: '2 boats',
  },
  'coin-change': {
    setup: 'A kiosk needs exact change and lets you use as many coins of each denomination as you have available. Your challenge is to pay the price with the smallest number of coins, even if one big coin seems like it should help.',
    frames: [
      frame({ kind: 'objects', groups: [{ label: 'Available coins · price 6', items: [{ prop: 'coin', value: '1' }, { prop: 'coin', value: '3' }, { prop: 'coin', value: '4' }] }] },
        'The kiosk accepts denominations one, three, and four. The price is six.', 'You have an unlimited supply of each coin. Try paying with the biggest coin first.'),
      frame({ kind: 'objects', groups: [{ label: 'Biggest first · 3 coins', items: [{ prop: 'coin', value: '4' }, { prop: 'coin', value: '1' }, { prop: 'coin', value: '1' }] }] },
        'The largest-first payment uses a four and two ones.', 'After spending the four, only ones fit into the remaining two units. It works, but it takes three coins.'),
      frame({ kind: 'objects', groups: [{ label: 'Smaller first · 2 coins', items: [{ prop: 'coin', value: '3' }, { prop: 'coin', value: '3' }] }] },
        'Two coins of value three pay the same price.', 'Start with a three and you can finish with another three. There is no six-valued coin, so two coins is the best possible.'),
    ],
    answer: '2 coins',
  },
  'rotting-oranges': {
    setup: 'A fruit crate has one rotten orange. Every minute, all oranges that were already rotten spoil fresh oranges next to them. They can reach left, right, up, or down. A gap or a diagonal corner won’t pass the rot.',
    frames: [
      frame({ kind: 'objects', groups: [{ label: 'Minute 0', items: [{ prop: 'rotten' }, { prop: 'orange' }, { prop: 'orange' }] }, { label: 'Second row', items: [{ prop: 'orange', dimmed: true }, { prop: 'orange' }, { prop: 'orange', dimmed: true }] }] },
        'The top row contains one rotten orange and two fresh oranges. A single fresh orange is below the middle position.', 'Only the orange immediately to the right can be reached in the first minute.'),
      frame({ kind: 'objects', groups: [{ label: 'Minute 1', items: [{ prop: 'rotten' }, { prop: 'rotten' }, { prop: 'orange' }] }, { label: 'Second row', items: [{ prop: 'orange', dimmed: true }, { prop: 'orange' }, { prop: 'orange', dimmed: true }] }] },
        'The first two oranges on the top row are rotten; the other two oranges are still fresh.', 'The newly rotten middle orange has two fresh neighbors. They spoil together in the next minute.'),
      frame({ kind: 'objects', groups: [{ label: 'Minute 2', items: [{ prop: 'rotten' }, { prop: 'rotten' }, { prop: 'rotten' }] }, { label: 'Second row', items: [{ prop: 'orange', dimmed: true }, { prop: 'rotten' }, { prop: 'orange', dimmed: true }] }] },
        'The whole top row and the single orange in the second row are now rotten.', 'The last two oranges are now rotten. Count elapsed minutes, not the number of oranges that changed.'),
    ],
    answer: '2 minutes',
  },
  'house-robber': {
    setup: 'Imagine a puzzle street with treasure in every house and alarms shared by neighbors. You can choose a house, but that rules out the houses directly beside it. A large treasure is tempting until you check what choosing it costs you.',
    frames: [
      frame({ kind: 'objects', groups: [{ label: 'Treasure on the street', items: [{ prop: 'house', value: '4' }, { prop: 'house', value: '5' }, { prop: 'house', value: '4' }] }] },
        'Three houses in a line contain four, five, and four units of treasure.', 'Look at the middle house. It has the most treasure on its own, but it shares the alarm with both neighbors.'),
      frame({ kind: 'objects', groups: [{ label: 'Choose the middle · 5', items: [{ prop: 'house', value: 'Blocked', dimmed: true }, { prop: 'house', value: '5' }, { prop: 'house', value: 'Blocked', dimmed: true }] }] },
        'Choosing the middle house leaves both end houses unavailable.', 'If you choose the middle, the two end houses are off limits. Your total is five.'),
      frame({ kind: 'objects', groups: [{ label: 'Choose both ends · 8', items: [{ prop: 'house', value: '4' }, { prop: 'house', value: 'Skip', dimmed: true }, { prop: 'house', value: '4' }] }] },
        'Skipping the middle house makes it possible to choose both four-unit houses.', 'The end houses are not adjacent. Taking both gives four plus four, which beats the largest single house.'),
    ],
    answer: '8',
  },
  'jump-game': {
    setup: 'Four stepping stones cross a stream. The number on each stone is how far you can jump from it. You may take a shorter jump, and reaching the last stone ends the game even if it says zero.',
    frames: [
      frame({ kind: 'stones', route: [0] }, 'A person stands on the first of four stepping stones. Their jump limits are 2, 2, 0, and 0.',
        'From the first stone you can jump to either of the next two stones. Which landing gives you a useful next move?'),
      frame({ kind: 'stones', route: [0, 2] }, 'The person jumps two stones ahead and lands on stone 2, which has a jump limit of zero.',
        'The longest first jump leaves you at a stone marked zero. One stone is still ahead, and you can’t move from here.'),
      frame({ kind: 'stones', route: [0, 1, 3] }, 'The person takes a short jump to the second stone and then jumps two positions to the finish.',
        'Take the shorter jump first. The second stone lets you jump right to the finish, so the crossing is possible.'),
    ],
    answer: 'Yes, via stones 0 → 1 → 3',
  },
  'container-with-most-water': {
    setup: 'Pick two walls to hold water between them. Water spills over the shorter wall, so a tall wall alone won’t help. Look for a pair with enough space between them and enough height on both sides.',
    frames: [
      frame({ kind: 'water' }, 'Four walls have heights one, four, three, and two.', 'Start with the outside walls for the biggest width. How high can this pair hold water?'),
      frame({ kind: 'water', walls: [0, 3] }, 'Water fills the width-three gap between the outside walls only to height one.',
        'The left wall is only one unit high, so this wide container holds 3 × 1 = 3. Keeping that short wall and moving the other inward can only shrink the area.'),
      frame({ kind: 'water', walls: [1, 3] }, 'The next pair has width two and holds water up to height two.',
        'Move past the shortest wall. The gap shrinks to two, but water can now rise to two. That gives area four, greater than any remaining pair.'),
    ],
    answer: '4 square units',
  },
  'binary-search': {
    setup: 'You’re looking for book 13 on a shelf where the labels increase from left to right. Pull out the middle book and read its label. If that label is too low, every book before it is too low as well, so you can ignore that whole side.',
    frames: [
      frame({ kind: 'books', from: 0, to: 4 }, 'The shelf holds books labeled 2, 5, 9, 13, and 20.',
        'All five books are candidates at first. Check the middle position instead of starting at the first book.'),
      frame({ kind: 'books', from: 0, to: 4, at: 2 }, 'The middle book, at index two, is labeled 9.',
        'Book 9 is too low. Since the shelf is sorted, books 2 and 5 are also too low. Only the two books to the right can still match.'),
      frame({ kind: 'books', from: 3, to: 4, at: 3 }, 'The first three books are ruled out. The next midpoint is book 13 at index three.',
        'The lower midpoint of the two remaining positions is index 3. That’s book 13, so you can stop.'),
    ],
    answer: 'Index 3',
  },
};
