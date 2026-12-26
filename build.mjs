// node build.mjs: makes the whole site in dist/. No packages needed.
import fs from 'node:fs';
import { heroes, worlds, faq, support } from './src/content.mjs';
import { privacy } from './src/privacy.mjs';

const read = f => JSON.parse(fs.readFileSync(f));
const cfg = read('site.config.json'), app = read('data/appstore.json'), releases = read('data/releases.json');
const css = fs.readFileSync('src/style.css', 'utf8').replace(/\/\*.*?\*\//gs, '').replace(/\s*\n\s*/g, '');
const base = new URL(cfg.url).pathname, store = `https://apps.apple.com/app/id${cfg.appId}`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const day = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const profiles = Object.entries(cfg.profiles).filter(([, u]) => u);
const mail = cfg.email ? `<a href="mailto:${cfg.email}">${cfg.email}</a>` : '';

const apple = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M16.7 12.8c0-2.300 1.900-3.400 2-3.500-1.100-1.600-2.800-1.800-3.400-1.800-1.400-.1-2.800.9-3.500.9s-1.800-.8-3-.8c-1.500 0-2.900.9-3.700 2.200-1.600 2.700-.4 6.800 1.100 9 .8 1.100 1.700 2.300 2.900 2.300s1.600-.7 3-.7 1.800.7 3 .7c1.300 0 2.100-1.100 2.800-2.200.9-1.300 1.300-2.500 1.300-2.600-.1 0-2.500-1-2.500-3.500zM14.400 6c.6-.8 1.100-1.900 1-3-1 .1-2.100.7-2.800 1.500-.6.7-1.200 1.800-1 2.900 1.100.1 2.200-.6 2.800-1.400z"/></svg>';
const get = app.released ? `<a class="btn yellow" href="${store}">${apple}Get it on the App Store</a>` : `<span class="btn soon">${apple}Coming soon to the App Store</span>`;
const pic = (n, alt, sizes, eager) => `<img src="${base}img/${n}-640.webp" srcset="${base}img/${n}-640.webp 640w, ${base}img/${n}-1280.webp 1280w" sizes="${sizes}" width="1280" height="800" alt="${esc(alt)}"${eager ? '' : ' loading="lazy"'} decoding="async">`;
const qa = list => list.map(([q, a]) => `<details><summary>${q}</summary>${[].concat(a).map(p => `<p>${p}</p>`).join('')}</details>`).join('');
const share = (label = 'Share Mishap') => {
	const u = encodeURIComponent(cfg.url), t = encodeURIComponent('Mishap: 120 rooms with very bad manners. Try the first one here:');
	return `<div class="share" data-share><button class="btn plain" type="button" data-native hidden>${label}</button><button class="btn plain" type="button" data-copy>Copy link</button>
<a href="https://wa.me/?text=${t}%20${u}" rel="noopener" target="_blank">WhatsApp</a><a href="https://www.facebook.com/sharer/sharer.php?u=${u}" rel="noopener" target="_blank">Facebook</a><a href="https://x.com/intent/post?text=${t}&amp;url=${u}" rel="noopener" target="_blank">X</a><a href="https://www.reddit.com/submit?url=${u}&amp;title=${t}" rel="noopener" target="_blank">Reddit</a></div>`;
};
const notes = r => `<article class="note"><h2>Version ${esc(r.version)}</h2><p class="when"><time datetime="${r.date}">${day(r.date)}</time></p>${esc(r.notes || 'No notes for this version.').split(/\n{2,}/).map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('')}</article>`;

// ---------- what search engines read
const org = { '@type': 'WebSite', '@id': cfg.url + '#site', url: cfg.url, name: cfg.name, alternateName: cfg.fullName, inLanguage: 'en' };
const game = {
	'@type': ['VideoGame', 'MobileApplication'], '@id': cfg.url + '#game', name: cfg.name, alternateName: cfg.fullName, url: cfg.url, image: cfg.url + 'img/share.jpg',
	description: 'A funny, hard adventure about 120 small rooms that cheat, with six heroes, six bosses, and bodies that stay where they fell.',
	applicationCategory: 'GameApplication', operatingSystem: 'iOS 17, iPadOS 17, macOS 14', gamePlatform: ['iPhone', 'iPad', 'Mac'], genre: ['Adventure', 'Arcade', 'Funny'], playMode: 'SinglePlayer', inLanguage: 'en', isAccessibleForFree: true,
	screenshot: worlds.map(w => `${cfg.url}img/${w[0]}-1280.webp`),
	...(profiles.length ? { sameAs: profiles.map(p => p[1]) } : {}),
	...(app.released ? { softwareVersion: app.version, datePublished: app.first, installUrl: store, offers: { '@type': 'Offer', price: String(app.price), priceCurrency: app.currency, url: store } } : {}),
};
const crumbs = (name, path) => ({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: cfg.name, item: cfg.url }, { '@type': 'ListItem', position: 2, name, item: cfg.url + path }] });
const faqLd = list => ({ '@type': 'FAQPage', mainEntity: list.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: [].concat(a).join(' ') } })) });

const nav = [['', 'Play'], ['whats-new/', 'What’s new'], ['support/', 'Support'], ['press/', 'Creators']];
const page = ({ path, title, about, body, ld = [], cls = '', index = true }) => {
	const url = cfg.url + path;
	return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title><meta name="description" content="${esc(about)}">${index ? `<link rel="canonical" href="${url}">` : '<meta name="robots" content="noindex">'}
<meta name="theme-color" content="#1b1311">${app.released ? `<meta name="apple-itunes-app" content="app-id=${cfg.appId}">` : ''}
<meta property="og:type" content="website"><meta property="og:site_name" content="${cfg.name}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${cfg.url}img/share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Strike, a grinning match with a shield, runs under a falling cleaver towards the exit"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${base}favicon.ico" sizes="32x32"><link rel="icon" type="image/png" sizes="192x192" href="${base}icons/icon-192.png"><link rel="apple-touch-icon" href="${base}icons/icon-180.png"><link rel="manifest" href="${base}manifest.webmanifest">
<link rel="preload" href="${base}fonts/bowlby.woff2" as="font" type="font/woff2" crossorigin>
<style>${css.replaceAll('/*base*/', '').replaceAll('url(~', `url(${base}`)}</style>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [org, ...ld] }).replaceAll('<', '\\u003c')}</script></head>
<body class="${cls}"><a class="skip" href="#main">Skip to the page</a>
<header><a class="logo" href="${base}">Mishap</a><nav aria-label="Main">${nav.map(([p, n]) => `<a href="${base}${p || '#play'}"${p && p === path ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav></header>
<main id="main">${body}</main>
<footer><div class="wrap"><p class="logo">Mishap</p><nav aria-label="More"><a href="${base}#play">Play a room</a><a href="${base}whats-new/">What’s new</a><a href="${base}support/">Support</a><a href="${base}support/#contact">Contact</a><a href="${base}press/">Creators and press</a><a href="${base}privacy/">Privacy</a>${profiles.map(([n, u]) => `<a href="${u}" rel="me noopener">${n}</a>`).join('')}</nav>
<p class="small">No cookies and no trackers here. Apple, the Apple logo, App Store, iPhone, iPad and Mac are trademarks of Apple Inc.</p></div></footer>
<script type="module" src="${base}js/site.js"></script></body></html>`;
};

// ---------- pages
const home = page({
	path: '', cls: 'home', title: 'Mishap: Ragebait Troll Game for iPhone, iPad and Mac', about: 'A funny, hard rage game: 120 small rooms that cheat, six heroes, six bosses, and bodies that stay where they fell. Play a room right here in your browser.',
	ld: [game, faqLd(faq)],
	body: `<section class="top"><picture><source media="(max-width:700px)" srcset="${base}img/hero-tall-900.webp" width="900" height="675"><img src="${base}img/hero-1920.webp" srcset="${base}img/hero-1000.webp 1000w, ${base}img/hero-1920.webp 1920w" sizes="100vw" width="1920" height="1200" alt="Strike, a grinning match with a shield, runs under a falling cleaver towards the exit" fetchpriority="high"></picture>
<div class="wrap intro"><div><h1>120 rooms with very bad manners</h1><p class="lead">The door is right there. You can see it. All you have to do is walk over.</p></div><div class="acts">${get}<a class="btn line" href="#play">Play a room now</a><p class="small">iPhone, iPad and Mac. Free, no ads, optional purchases.</p></div></div></section>

<section class="play" id="play"><div class="wrap"><h2>Go on, then</h2><p class="lead">One room, made for this page. Nothing to install.</p></div>
<div class="demo" id="demo" data-root="${base}"><div class="stage"><canvas tabindex="0" role="img" aria-label="A small playable room. Arrow keys or A and D to walk, space to jump."></canvas>
<div class="hud" aria-hidden="true"><span>Deaths <b data-deaths>0</b></span><span>Coins <b data-coins>0/7</b></span></div><p class="say" data-say aria-live="polite"></p>
<div class="over" data-start><div><p class="big">Reach the exit</p><p>It’s just over there.</p><button class="btn yellow" type="button" data-play>Play</button></div></div>
<div class="over" data-end hidden><div><p class="big">You got out!</p><p data-result></p><div class="row">${get}<button class="btn line" type="button" data-sharerun>Share it</button><button class="btn line" type="button" data-again>Again</button></div></div></div></div>
<div class="pads"><button type="button" data-key="left" aria-label="Left"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" data-key="right" aria-label="Right"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button><button type="button" class="jump" data-key="jump">Jump</button></div>
<div class="wrap keys"><p><kbd>←</kbd> <kbd>→</kbd> to walk, <kbd>Space</kbd> to jump. Controllers work too.</p><button class="text" type="button" data-sound aria-pressed="false">Sound on</button></div><noscript><p class="wrap">The room needs JavaScript. The rest of the page doesn’t.</p></noscript></div></section>

<section class="paper"><div class="wrap split"><div><h2>Your body stays where it fell</h2><p class="lead">Stand on it. Hide behind it. Leave it on a switch.</p><p>Some rooms can’t be finished until somebody has gone first. Dying is free, trying again is instant, and every trap can be seen before it goes off, if you look.</p></div><figure>${pic('grudge', 'Old Grudge, a furious barrel, rolls after Strike in a red cellar', '(max-width:900px) 92vw, 560px')}<figcaption>Old Grudge would like a word.</figcaption></figure></div></section>

<section class="paper heroes"><div class="wrap"><h2>Six heroes. All of them end badly</h2><p class="lead">Everybody is playable from the start, and everybody leaves something useful behind.</p><ul>${heroes.map(([id, n, who, what, col]) => `<li style="--c:${col}"><img src="${base}art/${id}-idle.svg" width="160" height="160" alt="${n}, ${who.toLowerCase()}" loading="lazy"><h3>${n}</h3><p class="who">${who}</p><p>${what}</p></li>`).join('')}</ul></div></section>

<section class="dark worlds"><div class="wrap"><h2>Six worlds, and who runs them</h2><ul>${worlds.map(([p, w, b, line, alt]) => `<li>${pic(p, alt, '(max-width:700px) 92vw, (max-width:1100px) 46vw, 540px')}<h3>${w}</h3><p><b>${b}.</b> ${line}</p></li>`).join('')}</ul></div></section>

<section class="paper"><div class="wrap split top-align"><div><h2>Also in there</h2><ul class="plain"><li><b>Dragon Night.</b> One life, and a wave of creatures after every wave.</li><li><b>Four weapons,</b> from a Popgun to a Bottle Rocket.</li><li><b>Four difficulties,</b> from slower with a few free revives to faster and back to front.</li><li><b>Speed runs</b> with Game Center leaderboards, and 30 achievements.</li><li><b>A mat to rest on</b> in every room. Stand still and everything waits, even the clock.</li><li><b>iCloud</b> carries your progress between iPhone, iPad and Mac.</li></ul></div><div class="fair"><h2>Fair about money</h2><p>No ads. Trying again is always free. Every level can be finished without buying anything.</p><p>You can buy Sparks to carry on from where you fell, and outfits, weapons and coins. Nothing for sale is random.</p></div></div></section>

<section class="paper questions"><div class="wrap narrow"><h2>Questions</h2>${qa(faq)}</div></section>

<section class="dark end"><div class="wrap"><h2>${app.released ? `New in ${esc(app.version)}` : 'Know somebody patient?'}</h2>${app.released && releases[0] ? `<p class="lead clamp">${esc(releases[0].notes)}</p><p><a href="${base}whats-new/">All the news</a></p>` : '<p class="lead">Send them the room above. Say it’s easy.</p>'}<div class="acts">${get}</div>${share()}</div></section>`,
});

const news = page({
	path: 'whats-new/', title: 'What’s new in Mishap', about: 'The latest version of Mishap for iPhone, iPad and Mac, with the notes from the App Store.', ld: [crumbs('What’s new', 'whats-new/')],
	body: `<section class="paper sub"><div class="wrap narrow"><h1>What’s new</h1>${releases.length ? `<p class="lead">Straight from the App Store.</p>${releases.map(notes).join('')}` : `<p class="lead">Mishap isn’t out yet. The notes for every version will appear here, straight from the App Store, from the first day.</p><article class="note"><h2>In the first version</h2><ul class="plain"><li>120 rooms in six worlds, and six bosses</li><li>Six heroes, all playable from the start</li><li>Bats, wasps and fire-breathing dragons, and Dragon Night</li><li>Four difficulties, four weapons, 30 achievements</li><li>Clips you can record and share from inside the game</li></ul></article>`}<div class="acts">${get}<a class="btn line" href="${base}#play">Play a room now</a></div></div></section>`,
});

const help = page({
	path: 'support/', title: 'Mishap support and contact', about: 'Help with Mishap: purchases, refunds, iCloud progress, controllers and recording clips, and how to reach us.', ld: [crumbs('Support', 'support/'), faqLd(support.map(([q, a]) => [q, a.map(x => x.replace(/<[^>]+>/g, ''))]))],
	body: `<section class="paper sub"><div class="wrap narrow"><h1>Support</h1><p class="lead">Stuck on something other than a room? The usual answers are here.</p>${qa(support)}
<h2 id="contact">Contact</h2>${mail ? `<p>Write to ${mail}.</p>` : ''}<p>${mail ? 'You can also ask' : 'Ask'} a question or report a problem on our public help page. You need a free GitHub account, and everybody can read what you write, so please leave out your name, email address and anything about payments.</p><div class="acts"><a class="btn yellow" href="${cfg.issues}/new/choose">Ask or report something</a><a class="btn line" href="${cfg.issues}">See what others asked</a></div>
<p>It helps to say which device you have, the version (in Settings, under Help and privacy), and the world and room number.</p><p>Payments and refunds are handled by Apple at <a href="https://reportaproblem.apple.com">reportaproblem.apple.com</a>.</p></div></section>`,
});

const shots = [['hero', 'Hero picture'], ['grudge', 'Old Grudge'], ['dragon', 'The Cellar'], ['theatre', 'The Theatre'], ['bodies', 'The Kitchen'], ['grandfather', 'The Clock Tower'], ['cursor', 'The Menu'], ['train', 'Night Train']];
const press = page({
	path: 'press/', title: 'Mishap for creators, streamers and press', about: 'Record, stream and share Mishap on YouTube, TikTok, Instagram and Twitch. Pictures to download and the facts in one place.', ld: [crumbs('Creators and press', 'press/')],
	body: `<section class="paper sub"><div class="wrap narrow"><h1>Record it. Stream it. Blame us</h1><p class="lead">Videos, streams and clips of Mishap are welcome on YouTube, TikTok, Instagram, Twitch and anywhere else. You don’t need to ask.</p>
<h2>From inside the game</h2><ul class="plain"><li><b>Record a clip.</b> Settings or the pause menu, then Share and record. When you stop, choose tall or wide and pick the app it goes to.</li><li><b>Tall or wide.</b> The same clip can be shared upright for TikTok, Reels and Shorts, or wide for YouTube.</li><li><b>Go live.</b> On iPhone and iPad, choose a streaming app you have installed. On a Mac, stream the window with your usual program.</li></ul><p class="small">Recording needs a device that allows it. Clips stay on your device until you share them.</p>
<h2>The facts</h2><dl><dt>Name</dt><dd>${cfg.fullName}</dd><dt>What it is</dt><dd>A funny, hard adventure: 120 rooms that cheat, six heroes, six bosses</dd><dt>Plays on</dt><dd>iPhone, iPad, Mac</dd><dt>Price</dt><dd>Free, optional purchases, no ads</dd><dt>Release</dt><dd>${app.released ? day(app.first) : 'Coming soon'}</dd>${app.released ? `<dt>App Store</dt><dd><a href="${store}">${store.replace('https://', '')}</a></dd>` : ''}</dl></div>
<div class="wrap narrow"><h2>Pictures</h2><p>Free to use when you write or talk about the game.</p><ul class="shots">${shots.map(([f, n]) => `<li><a href="${base}press/mishap-${f}.jpg" download><img src="${base}img/${f === 'hero' ? 'hero-1000' : f + '-640'}.webp" width="640" height="400" alt="${n}" loading="lazy"><span>${n}</span></a></li>`).join('')}</ul><div class="acts"><a class="btn line" href="${base}press/mishap-story.jpg" download>Tall picture for stories</a><a class="btn line" href="${base}press/mishap-icon.png" download>App icon</a></div>${share()}</div></section>`,
});

const policy = page({ path: 'privacy/', title: 'Mishap privacy policy', about: 'Mishap collects nothing unless you agree to send a crash report: no accounts, no ads, no analytics.', ld: [crumbs('Privacy', 'privacy/')], body: `<section class="paper sub"><div class="wrap narrow">${privacy({ day: day(cfg.changed.privacy), contact: mail ? `Write to ${mail}. In the game, Settings, Help and privacy, Report a problem opens a mail with the version, the kind of device, the level and the difficulty already in it. You see all of that before you send it.` : `Ask on our <a href="${base}support/#contact">contact page</a>. It is public, so please leave out personal details.` })}</div></section>` });
const lost = page({ path: '404.html', index: false, title: 'That wasn’t a page', about: 'This page is not here.', body: `<section class="paper sub"><div class="wrap narrow lost"><img src="${base}art/strike-dead.svg" width="260" height="260" alt="What is left of Strike"><h1>That wasn’t a page</h1><p class="lead">It looked like one. It always does.</p><div class="acts"><a class="btn yellow" href="${base}">Back to the start</a></div></div></section>` });

fs.rmSync('dist', { recursive: true, force: true });
fs.cpSync('static', 'dist', { recursive: true });
const out = { '': home, 'whats-new/': news, 'support/': help, 'press/': press, 'privacy/': policy };
for (const [p, html] of Object.entries(out)) { fs.mkdirSync('dist/' + p, { recursive: true }); fs.writeFileSync(`dist/${p}index.html`, html); }
fs.writeFileSync('dist/404.html', lost);
const newest = releases[0]?.date?.slice(0, 10);
fs.writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(out).map(p => { const m = p === 'privacy/' ? cfg.changed.privacy : p === 'whats-new/' || p === '' ? newest : null; return `<url><loc>${cfg.url}${p}</loc>${m ? `<lastmod>${m}</lastmod>` : ''}</url>`; }).join('\n')}\n</urlset>\n`);
fs.writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${cfg.url}sitemap.xml\n`);
fs.writeFileSync('dist/manifest.webmanifest', JSON.stringify({ name: cfg.name, short_name: cfg.name, start_url: base, scope: base, display: 'browser', background_color: '#1b1311', theme_color: '#1b1311', icons: [192, 512].map(s => ({ src: `${base}icons/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })) }));
fs.writeFileSync('dist/.nojekyll', '');
console.log(`built ${Object.keys(out).length + 1} pages, ${app.released ? 'version ' + app.version : 'not released yet'}`);
