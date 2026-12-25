import './demo.js';

const home = document.querySelector('.logo').href;
const words = 'Mishap: 120 rooms with very bad manners. Try the first one here:';
const copy = async (b, s) => { const was = b.textContent; try { await navigator.clipboard.writeText(s); b.textContent = 'Copied'; } catch { b.textContent = s; } setTimeout(() => { b.textContent = was; }, 2200); };
const send = async text => { try { await navigator.share({ title: 'Mishap', text, url: home }); } catch { /* closed */ } };

for (const box of document.querySelectorAll('[data-share]')) {
	const n = box.querySelector('[data-native]');
	if (navigator.share) { n.hidden = false; n.addEventListener('click', () => send(words)); }
	box.querySelector('[data-copy]').addEventListener('click', e => copy(e.currentTarget, home));
}
const run = document.querySelector('[data-sharerun]');
if (run) run.addEventListener('click', () => { const t = document.getElementById('demo').dataset.text || words; if (navigator.share) send(t); else copy(run, `${t} ${home}`); });
