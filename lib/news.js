const RSSParser = require("rss-parser");

const parser = new RSSParser({
  customFields: {
    item: [["source", "source"]],
  },
});

// Google News aggregated feeds (multi-source)
const GOOGLE_NEWS_FEEDS = [
  {
    name: "Google News — Science",
    url: "https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRFp0Y1RjU0FtVnVHZ0pWVXlnQVAB?hl=en-GB&gl=GB&ceid=GB:en",
  },
  {
    name: "Google News — Technology",
    url: "https://news.google.com/rss/topics/CAAqJggKIiBDQkFTRWdvSUwyMHZNRGRqTVhZU0FtVnVHZ0pWVXlnQVAB?hl=en-GB&gl=GB&ceid=GB:en",
  },
];

// Fallback feeds in case Google News is unavailable
const FALLBACK_FEEDS = [
  { name: "BBC Science", url: "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml" },
  { name: "BBC Technology", url: "https://feeds.bbci.co.uk/news/technology/rss.xml" },
  { name: "Ars Technica", url: "https://feeds.arstechnica.com/arstechnica/science" },
  { name: "Reuters Science", url: "https://www.reutersagency.com/feed/?best-topics=science&post_type=best" },
  { name: "Nature", url: "https://www.nature.com/nature.rss" },
];

// Extract real source name from Google News item
function extractSource(item) {
  // Google News RSS items have a <source> element with the outlet name
  if (item.source && typeof item.source === "string") return item.source;
  if (item.source && item.source._) return item.source._;
  if (item.source && item.source.$text) return item.source.$text;
  // Sometimes embedded in title as "Headline - Source Name"
  const titleParts = (item.title || "").split(" - ");
  if (titleParts.length > 1) return titleParts[titleParts.length - 1].trim();
  return "Unknown";
}

// Clean headline — Google News often appends " - Source Name"
function cleanHeadline(title, sourceName) {
  if (!title) return "Untitled";
  // Remove trailing " - Source Name" if present
  const suffix = ` - ${sourceName}`;
  if (title.endsWith(suffix)) return title.slice(0, -suffix.length).trim();
  return title.trim();
}

// Check if an article is from today (within last 36 hours to be safe across timezones)
function isRecent(item) {
  if (!item.pubDate && !item.isoDate) return true; // assume recent if no date
  const pubDate = new Date(item.isoDate || item.pubDate);
  const ageMs = Date.now() - pubDate.getTime();
  const hours36 = 36 * 60 * 60 * 1000;
  return ageMs < hours36;
}

// Collect candidate headlines from all feeds
async function fetchAllCandidates() {
  const candidates = [];
  let googleNewsWorked = false;

  // Try Google News first (aggregated, multi-source)
  for (const feed of GOOGLE_NEWS_FEEDS) {
    try {
      const parsed = await parser.parseURL(feed.url);
      const items = (parsed.items || []).filter(isRecent).slice(0, 15);
      if (items.length > 0) googleNewsWorked = true;

      for (const item of items) {
        const sourceName = extractSource(item);
        candidates.push({
          headline: cleanHeadline(item.title, sourceName),
          sourceUrl: item.link || "",
          source: sourceName,
          summary: item.contentSnippet || item.content || "",
        });
      }
    } catch (err) {
      console.error(`Failed to fetch ${feed.name}:`, err.message);
    }
  }

  // If Google News didn't return enough, use fallback feeds
  if (candidates.length < 5) {
    console.log("Google News returned few results, adding fallback feeds...");
    for (const feed of FALLBACK_FEEDS) {
      try {
        const parsed = await parser.parseURL(feed.url);
        for (const item of (parsed.items || []).filter(isRecent).slice(0, 8)) {
          candidates.push({
            headline: item.title || "Untitled",
            sourceUrl: item.link || "",
            source: feed.name,
            summary: item.contentSnippet || item.content || "",
          });
        }
      } catch (err) {
        console.error(`Failed to fetch ${feed.name}:`, err.message);
      }
    }
  }

  // Deduplicate by headline similarity
  const seen = new Set();
  return candidates.filter(c => {
    const key = c.headline.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 50);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Normalise a headline for similarity comparison
function normHeadline(s) {
  return (s || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 50);
}

// Use Gemini to pick the most positive/breakthrough story
async function pickGoodNews(candidates, apiKey) {
  const numbered = candidates.map((c, i) => `${i + 1}. [${c.source}] ${c.headline}`).join("\n");

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `You are a news curator for a daily "good news in science & technology" experience. From the headlines below, pick the ONE story that would make the most INSPIRING, visually interesting dream scene. Prioritise:
- Scientific breakthroughs and discoveries
- Space exploration milestones
- Medical advances and health breakthroughs
- Environmental wins and conservation successes
- Remarkable engineering or technology achievements
- Stories about the natural world (animals, geology, astronomy)

AVOID: politics, corporate news, funding cuts, data breaches, AI hype/drama, lawsuits, layoffs, anything negative or mundane.

The ideal pick is something a reader goes "wow, that's amazing!" — a story that sparks wonder and translates well into dreamy, surrealist artwork.

Headlines:
${numbered}

Reply with ONLY the number of your pick (e.g. "7"). Nothing else.`
          }]
        }],
      }),
    }
  );

  if (!res.ok) {
    console.error("Gemini headline picker failed, falling back to keyword filter");
    return null;
  }

  const data = await res.json();
  const text = (data.candidates?.[0]?.content?.parts?.[0]?.text || "").trim();
  const num = parseInt(text, 10);

  if (num >= 1 && num <= candidates.length) {
    return candidates[num - 1];
  }
  return null;
}

// Keyword fallback: filter for positive-sounding headlines
const POSITIVE_KEYWORDS = [
  "discover", "breakthrough", "first", "new", "cure", "success",
  "launch", "mission", "record", "innovation", "solve", "hope",
  "achieve", "advance", "reveal", "create", "develop", "detect",
  "map", "grow", "restore", "protect", "save", "heal",
  "ancient", "fossil", "planet", "star", "galaxy", "species",
];

const NEGATIVE_KEYWORDS = [
  "death", "die", "kill", "war", "conflict", "crisis", "fail",
  "cut", "slash", "ban", "threat", "attack", "fraud", "scam",
  "collapse", "disaster", "destroy", "worst", "fear", "alarm",
  "layoff", "lawsuit", "breach", "hack", "leak", "fine",
];

function keywordFilter(candidates) {
  const scored = candidates.map(c => {
    const h = c.headline.toLowerCase();
    let score = 0;
    for (const kw of POSITIVE_KEYWORDS) { if (h.includes(kw)) score += 2; }
    for (const kw of NEGATIVE_KEYWORDS) { if (h.includes(kw)) score -= 5; }
    return { ...c, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0] || candidates[0];
}

async function fetchDailyNews(apiKey, options = {}) {
  const { excludeHeadlines = [], excludeUrls = [] } = options;
  const all = await fetchAllCandidates();
  if (all.length === 0) throw new Error("All news feeds failed");

  // Exclude stories already used on recent days (by headline similarity or sourceUrl)
  const excludedKeys = new Set(excludeHeadlines.map(normHeadline).filter(Boolean));
  const excludedUrls = new Set(excludeUrls.filter(Boolean));
  const candidates = all.filter(c => {
    if (excludedUrls.has(c.sourceUrl)) return false;
    if (excludedKeys.has(normHeadline(c.headline))) return false;
    return true;
  });

  // If exclusions wiped everything out, fall back to the full list rather than failing
  const pool = candidates.length > 0 ? candidates : all;

  console.log(`Collected ${all.length} candidates (${pool.length} after excluding ${all.length - pool.length} recent)`);

  // Try Gemini-based selection first
  if (apiKey) {
    const pick = await pickGoodNews(pool, apiKey);
    if (pick) {
      console.log(`Gemini picked: "${pick.headline}" [${pick.source}]`);
      return pick;
    }
  }

  // Fallback to keyword scoring
  const pick = keywordFilter(pool);
  console.log(`Keyword filter picked: "${pick.headline}" [${pick.source}]`);
  return pick;
}

module.exports = { fetchDailyNews };
