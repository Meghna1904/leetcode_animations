import { parseProblemLink } from '../shared/custom-problems.js';

const namedEntities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', ndash: '–', mdash: '—' };

function plainText(value = '') {
  return value.replace(/<[^>]*>/g, ' ').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, code) => {
    if (code.startsWith('#')) {
      const number = code[1]?.toLowerCase() === 'x' ? Number.parseInt(code.slice(2), 16) : Number(code.slice(1));
      return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : entity;
    }
    return namedEntities[code.toLowerCase()] ?? entity;
  }).replace(/\s+/g, ' ').trim();
}

function metaTitle(html) {
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    if (!/\b(?:name|property)\s*=\s*["']og:title["']/i.test(tag)) continue;
    const value = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    if (value) return plainText(value[1] ?? value[2]);
  }
  return plainText(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1]);
}

function difficulty(value = '') {
  return { easy: 'E', medium: 'M', hard: 'H' }[value.toLowerCase()];
}

export function extractProblemMetadata(html, link) {
  if (link.platform === 'codeforces') {
    const heading = plainText(html.match(/<div\b[^>]*\bclass\s*=\s*["']title["'][^>]*>([^<]+)<\/div>/i)?.[1]);
    const index = link.number.match(/[A-Z].*$/)?.[0];
    const title = heading.startsWith(index + '. ') ? heading.slice(index.length + 2) : undefined;
    const tags = [...html.matchAll(/<span\b[^>]*\bclass\s*=\s*["'][^"']*\btag-box\b[^"']*["'][^>]*>([^<]+)<\/span>/gi)].map(match => plainText(match[1]));
    return { title, topic: tags.find(tag => tag && !tag.startsWith('*')), rating: Number(tags.find(tag => /^\*\d{1,5}$/.test(tag))?.slice(1)) || undefined };
  }
  const pageTitle = metaTitle(html);
  if (link.platform === 'hackerrank') {
    const title = pageTitle.match(/^(.+?)\s*(?:\||[-–])\s*HackerRank\s*$/i)?.[1];
    const level = html.match(/"difficulty_name"\s*:\s*"(Easy|Medium|Hard)"/i)?.[1] ??
      html.match(/>\s*Difficulty\s*<(?:[^<]*<){0,8}[^>]*>\s*(Easy|Medium|Hard)\s*</i)?.[1];
    const topic = html.match(/"(?:subdomain_name|domain_name)"\s*:\s*"([^"<]{1,100})"/i)?.[1];
    return { title, difficulty: difficulty(level), topic: plainText(topic) || undefined };
  }
  const serialized = html.replace(/\\"/g, '"');
  const slug = link.id.slice('custom-leetcode-'.length);
  const heading = html.match(new RegExp(`href=["']/problems/${slug}/(?:description/?)?["'][^>]*>\\s*([1-9][0-9]{0,7})\\.\\s*([^<]+)<`, 'i'));
  const title = heading ? plainText(heading[2]) : pageTitle.match(/^(.+?)\s*[-–]\s*LeetCode\s*$/i)?.[1];
  const number = heading?.[1] ?? serialized.match(/"(?:questionFrontendId|frontendQuestionId)"\s*:\s*"?([1-9]\d{0,7})"?\s*[,}]/)?.[1];
  const level = serialized.match(/"difficulty"\s*:\s*"(Easy|Medium|Hard)"/i)?.[1] ??
    (heading && html.slice(heading.index + heading[0].length, heading.index + heading[0].length + 3200).match(/>\s*(Easy|Medium|Hard)\s*</i)?.[1]);
  const topic = serialized.match(/"topicTags"\s*:\s*\[\s*\{[^}]{0,600}?"name"\s*:\s*"([^"<]{1,100})"/i)?.[1];
  return { title, number, difficulty: difficulty(level), topic: plainText(topic) || undefined };
}

async function readHtmlPrefix(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const limit = 1500000;
  let size = 0;
  let html = '';
  while (size < limit) {
    const { value, done } = await reader.read();
    if (done) break;
    html += decoder.decode(value.subarray(0, limit - size), { stream: true });
    size += value.byteLength;
  }
  if (size >= limit) void reader.cancel().catch(() => {});
  return html + decoder.decode();
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const send = (status, payload) => {
    res.statusCode = status;
    res.end(JSON.stringify(payload));
  };
  if (req.method !== 'GET') return send(405, { error: 'Method not allowed.' });
  const input = new URL(req.url, 'http://localhost').searchParams.get('url');
  const link = parseProblemLink(input);
  if (!link) return send(400, { error: 'Use a supported problem link.' });
  try {
    // Only canonical URLs from the allowlist are fetched. Redirects are rejected.
    const upstream = await fetch(link.url, {
      redirect: 'error',
      signal: AbortSignal.timeout(4500),
      headers: { Accept: 'text/html', 'Accept-Language': 'en' },
    });
    if (!upstream.ok || !upstream.body || !upstream.headers.get('content-type')?.includes('text/html')) {
      void upstream.body?.cancel().catch(() => {});
      return send(200, { metadata: {} });
    }
    const metadata = extractProblemMetadata(await readHtmlPrefix(upstream), link);
    return send(200, { metadata });
  } catch {
    return send(200, { metadata: {} });
  }
}
