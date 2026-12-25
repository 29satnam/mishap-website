// Asks Apple's public lookup about the game, and keeps the version, the notes and the link in data/.
// If Apple doesn't answer, or doesn't know the game yet, nothing that was known before is lost.
import fs from 'node:fs';

const { appId } = JSON.parse(fs.readFileSync('site.config.json'));
const read = f => JSON.parse(fs.readFileSync(f));
const write = (f, v) => { const s = JSON.stringify(v, null, '\t') + '\n'; if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== s) { fs.writeFileSync(f, s); console.log('changed', f); } };

export function take(answer, releases) {
	const a = answer && answer.results && answer.results.find(r => String(r.trackId) === appId);
	if (!a) return null;
	const app = {
		released: true, url: `https://apps.apple.com/app/id${appId}`, version: a.version, date: a.currentVersionReleaseDate, first: a.releaseDate,
		price: a.price ?? 0, currency: a.currency || 'USD', minimum: a.minimumOsVersion || '', seller: a.sellerName || '',
	};
	const one = { version: a.version, date: a.currentVersionReleaseDate, notes: a.releaseNotes || '' };
	const rest = releases.filter(r => r.version !== one.version);
	return { app, releases: [one, ...rest].sort((x, y) => y.date.localeCompare(x.date)) };
}

if (process.argv[1] && import.meta.url.endsWith('fetch-appstore.mjs') && process.argv[1].endsWith('fetch-appstore.mjs')) {
	try {
		const r = await fetch(`https://itunes.apple.com/lookup?id=${appId}&t=${Date.now()}`, { signal: AbortSignal.timeout(20000) });
		if (!r.ok) throw new Error(`Apple answered ${r.status}`);
		const got = take(await r.json(), read('data/releases.json'));
		if (got) { write('data/appstore.json', got.app); write('data/releases.json', got.releases); console.log(`on the App Store: ${got.app.version}`); }
		else console.log('not on the App Store yet');
	} catch (e) { console.log(`left as it was: ${e.message}`); }
}
