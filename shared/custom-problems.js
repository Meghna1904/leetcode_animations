export const platforms = {
  leetcode: 'LeetCode',
  hackerrank: 'HackerRank',
  codeforces: 'Codeforces',
};

export const difficulties = { E: 'Easy', M: 'Medium', H: 'Hard' };
const slug = '[a-z0-9]+(?:-[a-z0-9]+)*';
const leetcodePath = new RegExp(`^(?:/contest/${slug})?/problems/(${slug})(?:/(?:description|editorial|solutions|submissions)(?:/[^?#]*)?)?/?$`, 'i');
const hackerRankPath = new RegExp(`^/(?:contests/(${slug})/)?challenges/(${slug})(?:/(?:problem|submissions|leaderboard|discussions|editorial))?/?$`, 'i');
const codeforcesPath = /^\/(?:problemset\/problem\/(\d{1,8})|(?:contest|gym)\/(\d{1,8})\/problem)\/([a-z]\d{0,3})\/?$/i;

function titleFromSlug(value) {
  return value.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');
}

export function parseProblemLink(raw) {
  if (typeof raw !== 'string' || raw.length > 480) return null;
  let url;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port) return null;
  const host = url.hostname.replace(/^www\./, '');
  if (host === 'leetcode.com') {
    const match = url.pathname.match(leetcodePath);
    if (!match || match[1].length > 140) return null;
    const value = match[1].toLowerCase();
    return { platform: 'leetcode', id: `custom-leetcode-${value}`, url: `https://leetcode.com/problems/${value}/`,
      suggestedTitle: titleFromSlug(value), number: '' };
  }
  if (host === 'hackerrank.com') {
    const match = url.pathname.match(hackerRankPath);
    if (!match || match[2].length > 120 || (match[1]?.length ?? 0) > 100) return null;
    const contest = match[1]?.toLowerCase();
    const value = match[2].toLowerCase();
    return { platform: 'hackerrank', id: contest ? `custom-hackerrank-contest-${contest}--${value}` : `custom-hackerrank-challenge-${value}`,
      url: `https://www.hackerrank.com/${contest ? `contests/${contest}/` : ''}challenges/${value}/problem`,
      suggestedTitle: titleFromSlug(value), number: '' };
  }
  if (host === 'codeforces.com') {
    const match = url.pathname.match(codeforcesPath);
    if (!match) return null;
    const contest = Number(match[1] ?? match[2]);
    if (!contest) return null;
    const index = match[3].toUpperCase();
    const gym = /^\/gym\//i.test(url.pathname);
    return { platform: 'codeforces', id: `custom-codeforces-${gym ? 'gym-' : ''}${contest}-${index.toLowerCase()}`,
      url: gym ? `https://codeforces.com/gym/${contest}/problem/${index}` : `https://codeforces.com/problemset/problem/${contest}/${index}`,
      suggestedTitle: '', number: `${contest}${index}` };
  }
  return null;
}

export function makeCustomProblem({ link, platform, name, difficulty, topic, number, rating }, updatedAt = Date.now()) {
  const parsed = parseProblemLink(link);
  if (!parsed || parsed.platform !== platform) throw new Error('Enter a problem link from the selected platform.');
  const title = name.trim();
  if (!title || title.length > 160) throw new Error('Enter a problem title of up to 160 characters.');
  const topicName = topic.trim();
  if (!topicName || topicName.length > 100) throw new Error('Enter a topic of up to 100 characters.');
  if (!Object.hasOwn(difficulties, difficulty)) throw new Error('Choose Easy, Medium, or Hard.');
  const problemNumber = parsed.number || number.trim();
  if (platform === 'leetcode' && !/^[1-9]\d{0,7}$/.test(problemNumber)) {
    throw new Error('Enter the LeetCode problem number shown on the problem page.');
  }
  return {
    id: parsed.id, url: parsed.url, platform, name: title, d: difficulty, topic: topicName,
    number: platform === 'hackerrank' ? '' : problemNumber,
    ...(platform === 'codeforces' && Number.isInteger(rating) && rating > 0 && rating <= 10000 ? { rating } : {}),
    updatedAt,
  };
}

export function validCustomProblems(records) {
  if (records === undefined) return true;
  if (records === null || typeof records !== 'object' || Array.isArray(records)) return false;
  return Object.entries(records).every(([id, record]) => {
    if (!record || !Number.isFinite(record.updatedAt) || record.updatedAt <= 0) return false;
    try {
      const rebuilt = makeCustomProblem({
        link: record.url, platform: record.platform, name: record.name, difficulty: record.d,
        topic: record.topic, number: record.number, rating: record.rating,
      }, record.updatedAt);
      return rebuilt.id === id && record.id === id && Object.keys(record).length === Object.keys(rebuilt).length &&
        Object.entries(rebuilt).every(([key, value]) => record[key] === value);
    } catch {
      return false;
    }
  });
}

export function mergeCustomProblems(previous = {}, incoming = {}) {
  const merged = { ...previous };
  for (const record of Object.values(incoming)) {
    if (!merged[record.id] || record.updatedAt >= merged[record.id].updatedAt) merged[record.id] = record;
  }
  return merged;
}
