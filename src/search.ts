import type { Demo, Page } from './data';

interface SearchResult {
  title: string;
  detail: string;
  url: string;
}

export function searchSite(
  pages: Page[],
  demos: Demo[],
  query: string,
  examplesPath: string,
): SearchResult[] {
  const phrase = query.trim().toLowerCase();
  if (!phrase) return [];
  const words = phrase.split(/\s+/);
  const results: (SearchResult & { score: number })[] = [];

  function score(text: string) {
    const value = text.toLowerCase();
    if (value === phrase) return 4;
    if (value.startsWith(phrase)) return 3;
    if (value.includes(phrase)) return 2;
    return words.every((word) => value.includes(word)) ? 1 : 0;
  }

  for (const page of pages) {
    const titleScore = score(page.title);
    if (titleScore)
      results.push({
        title: page.title,
        detail: page.description,
        url: page.path,
        score: 20 + titleScore,
      });
    let headingMatched = false;
    for (const heading of page.toc) {
      const headingScore = score(heading.text);
      if (!headingScore) continue;
      headingMatched = true;
      results.push({
        title: heading.text,
        detail: page.title,
        url: page.path + '#' + encodeURIComponent(heading.id),
        score: 20 + headingScore,
      });
    }
    if (titleScore || headingMatched) continue;
    const text = page.text
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\s+/g, ' ')
      .trim();
    const bodyScore = score(text);
    const descScore = score(page.description);
    if (!bodyScore && !descScore) continue;
    const start = Math.max(0, text.toLowerCase().indexOf(words[0]) - 35);
    const detail = descScore
      ? page.description
      : (start ? '…' : '') + text.slice(start, start + 130);
    results.push({
      title: page.title,
      detail,
      url: page.path,
      score: descScore ? 10 + descScore : bodyScore,
    });
  }
  for (const demo of demos) {
    const titleScore = score(demo.title);
    const weight = titleScore ? 20 + titleScore : score(demo.desc);
    if (weight)
      results.push({
        title: demo.title,
        detail: demo.desc,
        url: examplesPath + demo.id + '/',
        score: weight,
      });
  }
  return results.sort((a, b) => b.score - a.score).slice(0, 20);
}
