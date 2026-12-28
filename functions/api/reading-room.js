const FEEDS = {
  latvija: [{ name: 'LSM · Latvijā', url: 'https://www.lsm.lv/rss/?lang=lv&catid=20' }, { name: 'LSM · Rīga', url: 'https://www.lsm.lv/rss/?lang=lv&catid=22695' }, { name: 'LSM · Reģioni', url: 'https://www.lsm.lv/rss/?lang=lv&catid=22679' }],
  pasaule: [{ name: 'LSM · Pasaulē', url: 'https://www.lsm.lv/rss/?lang=lv&catid=21' }],
  sports: [
    { name: 'LSM · Sports', url: 'https://www.lsm.lv/rss/?lang=lv&catid=15' },
    { name: 'LSM · Futbols', url: 'https://www.lsm.lv/rss/?lang=lv&catid=54' },
    { name: 'LSM · Hokejs', url: 'https://www.lsm.lv/rss/?lang=lv&catid=32' },
    { name: 'LSM · Basketbols', url: 'https://www.lsm.lv/rss/?lang=lv&catid=33' },
    { name: 'LSM · Teniss', url: 'https://www.lsm.lv/rss/?lang=lv&catid=101' },
    { name: 'LSM · Volejbols', url: 'https://www.lsm.lv/rss/?lang=lv&catid=102' },
    { name: 'LSM · Vieglatlētika', url: 'https://www.lsm.lv/rss/?lang=lv&catid=78' },
    { name: 'LSM · Ziemas sports', url: 'https://www.lsm.lv/rss/?lang=lv&catid=12673' }
  ],
  izklaide: [{ name: 'LSM · Izklaide', url: 'https://www.lsm.lv/rss/?lang=lv&catid=23' }, { name: 'LSM · Kultūra', url: 'https://www.lsm.lv/rss/?lang=lv&catid=67' }],
  kultura: [{ name: 'LSM · Kultūra', url: 'https://www.lsm.lv/rss/?lang=lv&catid=67' }],
  dzive: [{ name: 'LSM · Dzīvei un prātam', url: 'https://www.lsm.lv/rss/?lang=lv&catid=267' }, { name: 'LSM · Veselība', url: 'https://www.lsm.lv/rss/?lang=lv&catid=51' }],
  tehnologijas: [{ name: 'LSM · Tehnoloģijas un zinātne', url: 'https://www.lsm.lv/rss/?lang=lv&catid=61' }],
  visi: [
    { name: 'LSM · Ziņas', url: 'https://www.lsm.lv/rss/?lang=lv&catid=14' },
    { name: 'LSM · Latvijā', url: 'https://www.lsm.lv/rss/?lang=lv&catid=20' },
    { name: 'LSM · Pasaulē', url: 'https://www.lsm.lv/rss/?lang=lv&catid=21' },
    { name: 'LSM · Ekonomika', url: 'https://www.lsm.lv/rss/?lang=lv&catid=22' },
    { name: 'LSM · Reģioni', url: 'https://www.lsm.lv/rss/?lang=lv&catid=22679' },
    { name: 'LSM · Rīga', url: 'https://www.lsm.lv/rss/?lang=lv&catid=22695' },
    { name: 'LSM · Sports', url: 'https://www.lsm.lv/rss/?lang=lv&catid=15' },
    { name: 'LSM · Kultūra', url: 'https://www.lsm.lv/rss/?lang=lv&catid=67' },
    { name: 'LSM · Izklaide', url: 'https://www.lsm.lv/rss/?lang=lv&catid=23' },
    { name: 'LSM · Dzīvei un prātam', url: 'https://www.lsm.lv/rss/?lang=lv&catid=267' },
    { name: 'LSM · Veselība', url: 'https://www.lsm.lv/rss/?lang=lv&catid=51' },
    { name: 'LSM · Tehnoloģijas un zinātne', url: 'https://www.lsm.lv/rss/?lang=lv&catid=61' },
    { name: 'LSM · Vecāki un bērni', url: 'https://www.lsm.lv/rss/?lang=lv&catid=21277' },
    { name: 'LSM · Laika ziņas', url: 'https://www.lsm.lv/rss/?lang=lv&catid=19' }
  ]
};

function decodeXml(value = '') {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).trim();
}

function tag(item, name) {
  const match = item.match(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + name + '>', 'i'));
  return match ? decodeXml(match[1].replace(/<[^>]+>/g, '')) : '';
}

function safeMediaUrl(value) {
  if (!value) return '';
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' && (parsed.hostname === 'lsm.lv' || parsed.hostname.endsWith('.lsm.lv')) ? parsed.href : '';
  } catch { return ''; }
}

function rawTag(item, name) {
  const match = item.match(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)<\\/' + name + '>', 'i'));
  return match ? decodeXml(match[1]) : '';
}

function attribute(item, tagName, attributeName) {
  const match = item.match(new RegExp("<" + tagName + "\\b[^>]*\\b" + attributeName + "=\\"([^\\"]+)\\"[^>]*>", "i"));
  return match ? decodeXml(match[1]) : '';
}

function parseFeed(xml, source) {
  const items = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  return items.map(item => {
    const title = tag(item, 'title');
    const link = tag(item, 'link');
    const published = tag(item, 'pubDate') || tag(item, 'dc:date');
    const rawDescription = rawTag(item, 'description');
    const description = rawDescription.replace(/<[^>]+>/g, '').trim();
    const encoded = rawTag(item, 'content:encoded');
    const enclosureUrl = attribute(item, 'enclosure', 'url');
    const enclosureType = attribute(item, 'enclosure', 'type');
    const mediaContentUrl = attribute(item, 'media:content', 'url');
    const mediaThumbnailUrl = attribute(item, 'media:thumbnail', 'url');
    const htmlImage = (encoded || rawDescription).match(/<img[^>]+src=["']([^"']+)["']/i);
    const imageUrl = safeMediaUrl(mediaContentUrl) || safeMediaUrl(mediaThumbnailUrl) ||
      safeMediaUrl(enclosureType.startsWith('image/') ? enclosureUrl : '') ||
      safeMediaUrl(htmlImage?.[1] || '');
    const videoUrl = enclosureType.startsWith('video/') ? safeMediaUrl(enclosureUrl) : '';
    const date = published && !Number.isNaN(Date.parse(published)) ? new Date(published).toISOString() : null;
    let safeUrl = '';
    try {
      const parsed = new URL(link);
      if (parsed.protocol === 'https:' && (parsed.hostname === 'www.lsm.lv' || parsed.hostname === 'lsm.lv')) safeUrl = parsed.href;
    } catch {}
    return title && safeUrl ? { title, url: safeUrl, publishedAt: date, source, imageUrl: imageUrl || null, videoUrl: videoUrl || null, description: description.replace(/<[^>]+>/g, '').slice(0, 280) || null } : null;
  }).filter(Boolean);
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const category = url.searchParams.get('category') || 'visi';
  const feeds = FEEDS[category] || FEEDS.visi;
  const cacheKey = new Request(url.origin + '/api/reading-room?category=' + encodeURIComponent(category));
  const cache = caches.default;
  try {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  } catch {}

  const results = await Promise.all(feeds.map(async feed => {
    try {
      const response = await fetch(feed.url, {
        headers: { accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8', 'user-agent': 'SavejieNewsReader/1.0 (+https://www.savējie.id.lv)' },
        cf: { cacheTtl: 600, cacheEverything: true }
      });
      if (!response.ok) return [];
      const xml = await response.text();
      return parseFeed(xml, feed.name);
    } catch {
      return [];
    }
  }));

  const unique = new Map();
  for (const article of results.flat()) {
    if (!unique.has(article.url)) unique.set(article.url, article);
  }
  const articles = [...unique.values()].sort((a, b) => (Date.parse(b.publishedAt || '') || 0) - (Date.parse(a.publishedAt || '') || 0)).slice(0, 80);
  const response = Response.json({ category, articles, updatedAt: new Date().toISOString(), sources: feeds.length }, {
    headers: { 'cache-control': 'public, max-age=120, s-maxage=600', 'x-content-type-options': 'nosniff' }
  });
  try { await cache.put(cacheKey, response.clone()); } catch {}
  return response;
}
