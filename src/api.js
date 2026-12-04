import { FEEDS, normalizeScoreboard } from "./normalize.js";
import { addDays, compactDate } from "./time.js";

const SCOREBOARD = "https://site.api.espn.com/apis/site/v2/sports";

async function mapPool(items, limit, task) {
  const results = new Array(items.length);
  let next = 0;

  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await task(items[index]);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => worker())
  );
  return results;
}

async function fetchScoreboard(path, ymd) {
  const response = await fetch(
    `${SCOREBOARD}/${path}/scoreboard?dates=${compactDate(ymd)}&limit=300`
  );
  if (!response.ok) {
    throw new Error(`${path} returned ${response.status}`);
  }
  return response.json();
}

export async function loadMatches(beirutDay) {
  const dates = [addDays(beirutDay, -1), beirutDay];
  const jobs = FEEDS.flatMap((feed) => dates.map((ymd) => ({ feed, ymd })));

  const results = await mapPool(jobs, 6, async ({ feed, ymd }) => {
    try {
      const data = await fetchScoreboard(feed.path, ymd);
      return { matches: normalizeScoreboard(feed, data, beirutDay), failed: false };
    } catch {
      return { matches: [], failed: true };
    }
  });

  const seen = new Set();
  const matches = [];
  for (const result of results) {
    for (const match of result.matches) {
      if (seen.has(match.id)) continue;
      seen.add(match.id);
      matches.push(match);
    }
  }

  matches.sort((a, b) => new Date(a.start) - new Date(b.start));

  return {
    matches,
    failedJobs: results.filter((result) => result.failed).length,
    jobCount: jobs.length,
  };
}
