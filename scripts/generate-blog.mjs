// Static blog generator for SKILLBOOK (skillbook786.com).
// Reads blog/posts.json and writes crawlable static HTML into dist/blog/
// plus dist/sitemap.xml. Runs automatically at the end of `npm run build`.
// To publish a new post: add an entry to blog/posts.json, rebuild, deploy.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const SITE = 'https://skillbook786.com';
const WHATSAPP = 'https://wa.me/923198345849';

const posts = JSON.parse(readFileSync(join(ROOT, 'blog', 'posts.json'), 'utf8'))
  .sort((a, b) => b.date.localeCompare(a.date));

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// Supports **bold** and [text](url) after escaping.
const inline = (s) =>
  esc(s)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');

const fmtDate = (iso) =>
  new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

function renderBlock(block) {
  switch (block.type) {
    case 'h2':
      return `<h2>${inline(block.text)}</h2>`;
    case 'h3':
      return `<h3>${inline(block.text)}</h3>`;
    case 'ul':
      return `<ul>${block.items.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>`;
    case 'ol':
      return `<ol>${block.items.map((i) => `<li>${inline(i)}</li>`).join('')}</ol>`;
    default:
      return `<p>${inline(block.text)}</p>`;
  }
}

const CSS = `
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #0f172a; background: #f8fafc; line-height: 1.7; }
  a { color: #0e7490; }
  header.site { background: #1b4353; color: #fff; }
  header.site .wrap { max-width: 960px; margin: 0 auto; padding: 14px 20px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
  header.site .brand { color: #fff; text-decoration: none; font-weight: 800; font-size: 20px; letter-spacing: .5px; }
  header.site .brand span { color: #67e8f9; }
  header.site nav { display: flex; gap: 18px; align-items: center; font-size: 14px; }
  header.site nav a { color: #e2e8f0; text-decoration: none; }
  header.site nav a:hover { color: #fff; }
  .wa-btn { background: #22c55e; color: #052e16 !important; font-weight: 700; padding: 8px 14px; border-radius: 999px; }
  main { max-width: 760px; margin: 0 auto; padding: 32px 20px 56px; }
  main.wide { max-width: 960px; }
  .crumb { font-size: 13px; color: #64748b; margin-bottom: 14px; }
  .crumb a { color: #64748b; }
  h1 { font-size: 32px; line-height: 1.25; margin: 0 0 10px; color: #12303c; }
  .meta { color: #64748b; font-size: 14px; margin-bottom: 26px; }
  article h2 { font-size: 23px; margin: 34px 0 10px; color: #12303c; }
  article h3 { font-size: 18px; margin: 26px 0 8px; color: #12303c; }
  article p { margin: 0 0 16px; font-size: 16.5px; }
  article ul, article ol { margin: 0 0 16px; padding-left: 22px; font-size: 16.5px; }
  article li { margin-bottom: 8px; }
  .tags { margin: 28px 0 0; font-size: 13px; color: #64748b; }
  .cta { background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 14px; padding: 22px; margin: 36px 0 0; }
  .cta h2 { margin: 0 0 8px; font-size: 20px; color: #065f46; }
  .cta p { margin: 0 0 14px; font-size: 15.5px; }
  .cta a.btn { display: inline-block; background: #22c55e; color: #052e16; font-weight: 700; text-decoration: none; padding: 11px 20px; border-radius: 999px; }
  .faq { margin-top: 40px; }
  .faq h2 { font-size: 23px; color: #12303c; }
  .faq h3 { font-size: 17px; margin: 22px 0 6px; color: #12303c; }
  .faq p { margin: 0; font-size: 16px; }
  .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 22px; margin-bottom: 16px; }
  .card h2 { margin: 0 0 8px; font-size: 21px; line-height: 1.35; }
  .card h2 a { color: #12303c; text-decoration: none; }
  .card h2 a:hover { color: #0e7490; }
  .card p { margin: 0 0 10px; color: #334155; font-size: 15.5px; }
  .card .meta { margin: 0; }
  footer.site { background: #1b4353; color: #cbd5e1; font-size: 13px; }
  footer.site .wrap { max-width: 960px; margin: 0 auto; padding: 26px 20px; display: flex; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
  footer.site a { color: #e2e8f0; }
  @media (max-width: 600px) { h1 { font-size: 26px; } main { padding-top: 22px; } }
`;

function layout({ title, description, canonical, ogType, jsonLd, content, wide }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<meta name="robots" content="index, follow" />
<meta name="theme-color" content="#0E4B5E" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="canonical" href="${canonical}" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:type" content="${ogType}" />
<meta property="og:url" content="${canonical}" />
<meta property="og:image" content="${SITE}/skillbook.png" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="${SITE}/skillbook.png" />
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet" />
<style>${CSS}</style>
</head>
<body>
<header class="site">
  <div class="wrap">
    <a class="brand" href="/">SKILL<span>BOOK</span></a>
    <nav>
      <a href="/">Shop Laptops</a>
      <a href="/blog/">Blog</a>
      <a class="wa-btn" href="${WHATSAPP}">WhatsApp Us</a>
    </nav>
  </div>
</header>
<main${wide ? ' class="wide"' : ''}>
${content}
</main>
<footer class="site">
  <div class="wrap">
    <span>© 2026 SKILLBOOK — Verified laptops &amp; Chromebooks in Pakistan. 7-day checking warranty, COD on confirmed orders.</span>
    <span><a href="/">Home</a> · <a href="/blog/">Blog</a> · <a href="${WHATSAPP}">WhatsApp: 0319 8345849</a> · <a href="mailto:skillbook786@gmail.com">skillbook786@gmail.com</a></span>
  </div>
</footer>
</body>
</html>
`;
}

const cta = `
  <div class="cta">
    <h2>Looking for a verified laptop?</h2>
    <p>Every SKILLBOOK device is component-tested and comes with a 7-day checking warranty. Cash on Delivery is available across Pakistan on confirmed orders. Prices vary by model and condition — message us for current stock.</p>
    <a class="btn" href="${WHATSAPP}">Ask on WhatsApp</a>
  </div>`;

function postPage(post) {
  const canonical = `${SITE}/blog/${post.slug}/`;
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: post.title,
      description: post.description,
      datePublished: post.date,
      dateModified: post.date,
      author: { '@type': 'Organization', name: post.author || 'SKILLBOOK Team' },
      publisher: {
        '@type': 'Organization',
        name: 'SKILLBOOK',
        logo: { '@type': 'ImageObject', url: `${SITE}/skillbook.png` },
      },
      mainEntityOfPage: canonical,
      image: `${SITE}/skillbook.png`,
    },
  ];
  if (post.faq?.length) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: post.faq.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    });
  }
  const others = posts.filter((p) => p.slug !== post.slug).slice(0, 3);
  const content = `
  <p class="crumb"><a href="/">Home</a> / <a href="/blog/">Blog</a> / ${esc(post.title)}</p>
  <h1>${esc(post.title)}</h1>
  <p class="meta">By ${esc(post.author || 'SKILLBOOK Team')} · ${fmtDate(post.date)}</p>
  <article>
${post.body.map(renderBlock).join('\n')}
  </article>
  ${post.tags?.length ? `<p class="tags">Topics: ${post.tags.map(esc).join(' · ')}</p>` : ''}
  ${cta}
  ${
    post.faq?.length
      ? `<section class="faq"><h2>Frequently Asked Questions</h2>${post.faq
          .map((f) => `<h3>${esc(f.q)}</h3><p>${inline(f.a)}</p>`)
          .join('')}</section>`
      : ''
  }
  ${
    others.length
      ? `<section class="faq"><h2>More From the Blog</h2>${others
          .map((p) => `<p><a href="/blog/${p.slug}/">${esc(p.title)}</a></p>`)
          .join('')}</section>`
      : ''
  }`;
  return layout({
    title: `${post.title} | SKILLBOOK Blog`,
    description: post.description,
    canonical,
    ogType: 'article',
    jsonLd,
    content,
  });
}

function indexPage() {
  const canonical = `${SITE}/blog/`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'SKILLBOOK Blog',
    url: canonical,
    description:
      'Buying guides and honest advice on used laptops, Chromebooks and MacBooks in Pakistan from SKILLBOOK.',
    publisher: { '@type': 'Organization', name: 'SKILLBOOK', url: SITE },
  };
  const cards = posts
    .map(
      (p) => `
  <div class="card">
    <h2><a href="/blog/${p.slug}/">${esc(p.title)}</a></h2>
    <p>${esc(p.description)}</p>
    <p class="meta">${fmtDate(p.date)} · ${esc(p.author || 'SKILLBOOK Team')}</p>
  </div>`,
    )
    .join('');
  const content = `
  <p class="crumb"><a href="/">Home</a> / Blog</p>
  <h1>SKILLBOOK Blog</h1>
  <p class="meta">Buying guides and honest advice on used laptops, Chromebooks and MacBooks in Pakistan.</p>
${cards}
  ${cta}`;
  return layout({
    title: 'Blog — Laptop Buying Guides in Pakistan | SKILLBOOK',
    description:
      'Buying guides and honest advice on used laptops, Chromebooks and MacBooks in Pakistan from SKILLBOOK — verified devices, 7-day checking warranty, COD on confirmed orders.',
    canonical,
    ogType: 'website',
    jsonLd,
    content,
    wide: true,
  });
}

function sitemap() {
  const latest = posts[0]?.date || new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: `${SITE}/`, lastmod: latest, priority: '1.0' },
    { loc: `${SITE}/blog/`, lastmod: latest, priority: '0.8' },
    ...posts.map((p) => ({ loc: `${SITE}/blog/${p.slug}/`, lastmod: p.date, priority: '0.7' })),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url><loc>${u.loc}</loc><lastmod>${u.lastmod}</lastmod><priority>${u.priority}</priority></url>`,
  )
  .join('\n')}
</urlset>
`;
}

mkdirSync(join(DIST, 'blog'), { recursive: true });
writeFileSync(join(DIST, 'blog', 'index.html'), indexPage());
for (const post of posts) {
  const dir = join(DIST, 'blog', post.slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), postPage(post));
}
writeFileSync(join(DIST, 'sitemap.xml'), sitemap());
console.log(`Blog generated: ${posts.length} post(s), blog index, sitemap.xml`);
