const SOURCES = {
  ign: { name: 'IGN', url: 'https://www.ign.com/rss/v2/articles/feed', platform: 'Spēļu industrija' },
  pcgamer: { name: 'PC Gamer', url: 'https://www.pcgamer.com/rss/', platform: 'PC Gaming' },
  eurogamer: { name: 'Eurogamer', url: 'https://www.eurogamer.net/feed', platform: 'Spēļu industrija' },
  kotaku: { name: 'Kotaku', url: 'https://kotaku.com/feed', platform: 'Spēļu industrija' },
  playstation: { name: 'PlayStation Blog', url: 'https://blog.playstation.com/feed/', platform: 'PlayStation' },
  xbox: { name: 'Xbox Wire', url: 'https://news.xbox.com/en-us/feed/', platform: 'Xbox' },
  nintendo: { name: 'Nintendo Life', url: 'https://www.nintendolife.com/feeds/latest', platform: 'Nintendo' },
  esports: { name: 'HLTV', url: 'https://www.hltv.org/rss/news', platform: 'E-sports' },
  streamers: { name: 'Dexerto', url: 'https://www.dexerto.com/feed/', platform: 'Straumētāji un gaming' }
};

const CATEGORIES = {
  visi: Object.keys(SOURCES),
  playstation: ['playstation', 'ign', 'eurogamer'],
  xbox: ['xbox', 'ign', 'eurogamer'],
  pc: ['pcgamer', 'eurogamer', 'ign', 'kotaku'],
  nintendo: ['nintendo', 'ign', 'eurogamer'],
  esports: ['esports', 'ign', 'pcgamer'],
  straumetaji: ['streamers', 'ign']
};

function decode(value = '') {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).trim();
}
function tag(block, name) {
  const escaped = name.replace(':', '\\:');
  const match = block.match(new RegExp('<' + escaped + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + escaped + '>', 'i'));
  return match ? decode(match[1]) : '';
}
function attr(block, tagName, attributeName) {
  const escaped = tagName.replace(':', '\\:');
  const match = block.match(new RegExp('<' + escaped + '\\b[^>]*>', 'i'));
  if (!match) return '';
  const wanted = attributeName.toLowerCase();
  const found = match[0].matchAll(/([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g);
  for (const item of found) if (item[1].toLowerCase() === wanted) return decode(item[2] ?? item[3] ?? '');
  return '';
}
function cleanText(value) {
  return decode(value.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')).slice(0, 320);
}
function safeUrl(value, base) {
  try { const url = new URL(value, base); return url.protocol === 'https:' ? url.href : ''; } catch { return ''; }
}
function parseFeed(xml, source) {
  const rss = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  const atom = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
  const entries = rss.length ? rss : atom;
  return entries.map(entry => {
    const isAtom = !rss.length;
    const title = cleanText(tag(entry, 'title'));
    const link = isAtom ? (attr(entry, 'link', 'href') || tag(entry, 'id')) : tag(entry, 'link');
    const published = tag(entry, 'pubDate') || tag(entry, 'published') || tag(entry, 'updated') || tag(entry, 'dc:date');
    const rawDescription = tag(entry, 'description') || tag(entry, 'summary') || tag(entry, 'content:encoded') || tag(entry, 'content');
    const media = attr(entry, 'media:content', 'url') || attr(entry, 'media:thumbnail', 'url');
    const enclosure = attr(entry, 'enclosure', 'url');
    const enclosureType = attr(entry, 'enclosure', 'type').toLowerCase();
    const imageMatch = rawDescription.match(/<img\b[^>]*>/i);
    let image = media || (enclosureType.startsWith('image/') ? enclosure : '');
    if (!image && imageMatch) image = (imageMatch[0].match(/(?:src|data-src)=["']([^"']+)/i) || [])[1] || '';
    const url = safeUrl(link, source.url);
    const imageUrl = safeUrl(image, source.url);
    const date = published && !Number.isNaN(Date.parse(published)) ? new Date(published).toISOString() : null;
    return title && url ? { title, url, publishedAt: date, source: source.name, platform: source.platform, imageUrl: imageUrl || null, description: cleanText(rawDescription) || null } : null;
  }).filter(Boolean);
}
function metaContent(html, property) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const meta of tags) {
    const key = (meta.match(/\b(?:property|name)\s*=\s*["']([^"']+)["']/i) || [])[1]?.toLowerCase();
    if (key !== property.toLowerCase()) continue;
    const value = (meta.match(/\bcontent\s*=\s*["']([^"']+)["']/i) || [])[1];
    if (value) return decode(value);
  }
  return '';
}
async function findArticleImage(article) {
  try {
    const response = await fetch(article.url, {
      headers: { accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8', 'user-agent': 'Mozilla/5.0 (compatible; SavejieGamingNews/1.0; +https://www.savējie.id.lv)' },
      redirect: 'follow',
      signal: AbortSignal.timeout(4500),
      cf: { cacheTtl: 3600, cacheEverything: true }
    });
    if (!response.ok) return null;
    const html = (await response.text()).slice(0, 900000);
    const candidate = metaContent(html, 'og:image:secure_url')
      || metaContent(html, 'og:image')
      || metaContent(html, 'twitter:image')
      || metaContent(html, 'twitter:image:src')
      || ((html.match(/<link\b[^>]*rel=["']image_src["'][^>]*>/i) || [''])[0].match(/\bhref=["']([^"']+)["']/i) || [])[1]
      || '';
    return safeUrl(candidate, article.url) || null;
  } catch {
    return null;
  }
}
async function enrichImages(articles) {
  const missing = articles.filter(article => !article.imageUrl);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(8, missing.length) }, async () => {
    while (cursor < missing.length) {
      const index = cursor++;
      missing[index].imageUrl = await findArticleImage(missing[index]);
    }
  });
  await Promise.all(workers);
  // Rāda tikai tos rakstus, kuriem tiešām atrasts attēla URL.
  return articles.filter(article => article.imageUrl);
}

function belongsToCategory(article, category) {
  const text = (article.title + ' ' + (article.description || '') + ' ' + (article.platform || '')).toLowerCase();
  const rules = {
    playstation: /playstation|\bps[45]\b|ps5|ps4|sony interactive|dualsense/,
    xbox: /\bxbox\b|game pass|microsoft gaming/,
    pc: /pc gaming|steam|\bpc\b|nvidia|geforce|amd radeon|windows gaming/,
    nintendo: /nintendo|switch 2|switch oled|mario|zelda|pokemon/,
    esports: /esports|e-sports|counter[- ]?strike|\bcs2\b|valorant|league of legends|dota 2|tournament|championship/,
    straumetaji: /streamer|streaming|twitch|youtube gaming|kick streamer|creator/
  };
  return !rules[category] || rules[category].test(text);
}

export async function onRequestGet({ request }) {
  const requestUrl = new URL(request.url);
  const category = CATEGORIES[requestUrl.searchParams.get('category')] ? requestUrl.searchParams.get('category') : 'visi';
  const selected = CATEGORIES[category].map(key => SOURCES[key]);
  const cacheKey = new Request(requestUrl.origin + '/api/gaming-news?category=' + category + '&v=2');
  const cache = caches.default;
  try { const cached = await cache.match(cacheKey); if (cached) return cached; } catch {}

  const results = await Promise.all(selected.map(async source => {
    try {
      const response = await fetch(source.url, {
        headers: { accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8', 'user-agent': 'SavējieGamingNews/1.0 (+https://www.savējie.id.lv)' },
        cf: { cacheTtl: 300, cacheEverything: true }
      });
      if (!response.ok) return [];
      return parseFeed(await response.text(), source);
    } catch { return []; }
  }));

  const unique = new Map();
  for (const article of results.flat()) {
    if (!belongsToCategory(article, category)) continue;
    if (!unique.has(article.url)) unique.set(article.url, article);
  }
  const ranked = [...unique.values()]
    .sort((a, b) => (Date.parse(b.publishedAt || '') || 0) - (Date.parse(a.publishedAt || '') || 0))
    .slice(0, 60);
  const articles = await enrichImages(ranked);
  const updatedAt = new Date().toISOString();
  const response = Response.json({ category, articles, updatedAt, sources: selected.map(source => source.name) }, {
    headers: { 'cache-control': 'public, max-age=120, s-maxage=300', 'x-content-type-options': 'nosniff' }
  });
  try { await cache.put(cacheKey, response.clone()); } catch {}
  return response;
}
