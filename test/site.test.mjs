// After `node build.mjs`: every link inside the site leads somewhere, and the App Store reader works.
import assert from 'node:assert';
import fs from 'node:fs';
import { take } from '../tools/fetch-appstore.mjs';

const cfg = JSON.parse(fs.readFileSync('site.config.json')), base = new URL(cfg.url).pathname;
let links = 0;
for (const p of ['', 'whats-new/', 'support/', 'press/', 'privacy/', '404.html']) {
	const html = fs.readFileSync('dist/' + (p.endsWith('.html') ? p : p + 'index.html'), 'utf8');
	assert.equal((html.match(/<h1/g) || []).length, 1, `${p}: one main heading`);
	for (const [, json] of html.matchAll(/ld\+json">(.*?)<\/script>/gs)) JSON.parse(json);
	const about = html.match(/name="description" content="(.*?)"/)[1], title = html.match(/<title>(.*?)</)[1];
	assert(about.length <= 165 && title.length <= 65, `${p}: title ${title.length}, description ${about.length}`);
	for (const [, u] of html.matchAll(/(?:href|src|srcset)="(.*?)"/g)) for (const one of u.split(', ')) {
		if (!one.startsWith(base)) continue;
		const [path, hash] = one.split(' ')[0].slice(base.length).split('#');
		const f = 'dist/' + (path === '' || path.endsWith('/') ? path + 'index.html' : path);
		assert(fs.existsSync(f), `${p}: ${one}`);
		if (hash) assert(fs.readFileSync(f, 'utf8').includes(`id="${hash}"`), `${p}: #${hash}`);
		links++;
	}
	assert(!/undefined|NaN|\[object/.test(html), `${p}: something is missing`);
	assert(!/github\.com\/[^"]*issues/.test(html));      // help comes by email
}
const a = { trackId: Number(cfg.appId), version: '2.1.0', currentVersionReleaseDate: '2027-01-05T08:00:00Z', releaseDate: '2027-01-05T08:00:00Z', releaseNotes: 'First release.', price: 0, currency: 'USD' };
assert.equal(take({ results: [] }, []), null);
const one = take({ results: [a] }, []);
const two = take({ results: [{ ...a, version: '2.2.0', currentVersionReleaseDate: '2027-02-01T08:00:00Z', releaseNotes: 'More.' }] }, one.releases);
assert.deepEqual(two.releases.map(r => r.version), ['2.2.0', '2.1.0']);
console.log(`ok: ${links} links, App Store reader`);
