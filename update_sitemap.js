const fs = require('fs');
const path = require('path');
const { initializeApp } = require('firebase/app');
const { getFirestore, collection, getDocs } = require('firebase/firestore');

const SITE_ORIGIN = 'https://neoservice.ks.ua';

const firebaseConfig = {
  apiKey: "AIzaSyBlKoP6-M8tdrKq88bSdnWSnak5Gpddnpk",
  authDomain: "neoservice-ks-ua.firebaseapp.com",
  projectId: "neoservice-ks-ua",
  storageBucket: "neoservice-ks-ua.firebasestorage.app",
  messagingSenderId: "528941827813",
  appId: "1:528941827813:web:354ef989d200087634b60c"
};

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toLastModDate(rawDate) {
  const fallback = new Date().toISOString().slice(0, 10);
  if (!rawDate) return fallback;
  if (typeof rawDate.toDate === 'function') {
    const d = rawDate.toDate();
    return isNaN(d.getTime()) ? fallback : d.toISOString().slice(0, 10);
  }
  if (typeof rawDate === 'object' && typeof rawDate.seconds === 'number') {
    const d = new Date(rawDate.seconds * 1000);
    return isNaN(d.getTime()) ? fallback : d.toISOString().slice(0, 10);
  }
  const parsed = new Date(rawDate);
  return isNaN(parsed.getTime()) ? fallback : parsed.toISOString().slice(0, 10);
}

async function main() {
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);

  const today = new Date().toISOString().slice(0, 10);
  const urls = new Map();

  const staticPages = [
    { loc: `${SITE_ORIGIN}/`, lastmod: today, changefreq: 'daily', priority: '1.0' },
    { loc: `${SITE_ORIGIN}/gnews.html`, lastmod: today, changefreq: 'hourly', priority: '0.9' },
    { loc: `${SITE_ORIGIN}/city.html`, lastmod: today, changefreq: 'daily', priority: '0.8' },
    { loc: `${SITE_ORIGIN}/news.html`, lastmod: today, changefreq: 'daily', priority: '0.8' },
    { loc: `${SITE_ORIGIN}/service.html`, lastmod: today, changefreq: 'weekly', priority: '0.7' },
  ];

  for (const p of staticPages) {
    urls.set(p.loc, p);
  }

  const collections = ['google_news', 'city_news'];
  for (const colName of collections) {
    const snap = await getDocs(collection(db, colName));
    snap.forEach((docSnap) => {
      const data = docSnap.data() || {};
      const id = docSnap.id;
      const loc = `${SITE_ORIGIN}/news.html?id=${encodeURIComponent(id)}&channel=${encodeURIComponent(colName)}`;
      const lastmod = toLastModDate(data.updatedAt || data.createdAt || data.date);
      urls.set(loc, {
        loc,
        lastmod,
        changefreq: 'daily',
        priority: colName === 'google_news' ? '0.85' : '0.75',
      });
    });
  }

  const xmlEntries = Array.from(urls.values())
    .map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${escapeXml(u.lastmod)}</lastmod>
    <changefreq>${escapeXml(u.changefreq)}</changefreq>
    <priority>${escapeXml(u.priority)}</priority>
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlEntries}
</urlset>
`;

  const outPath = path.resolve(process.cwd(), 'update_sitemap.xml');
  const mainSitemapPath = path.resolve(process.cwd(), 'sitemap.xml');
  fs.writeFileSync(outPath, xml, 'utf8');
  fs.writeFileSync(mainSitemapPath, xml, 'utf8');
  console.log(`Updated sitemap.xml and update_sitemap.xml with ${urls.size} URLs.`);
}

main().catch((err) => {
  console.error('Sitemap generation failed:', err);
  process.exit(1);
});