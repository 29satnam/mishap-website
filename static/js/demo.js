// Draws the little room and takes the keys, fingers and controllers. The rules are in room.js.
import { Room, H, W, FLOOR, CEIL, PW, PH, BW, BH, HOLE, CHOP, POP, WALL, SPIKES, DRAGON, DOOR } from './room.js';

const box = document.getElementById('demo');
if (box) start(box);

function start(box) {
	const cv = box.querySelector('canvas'), g = cv.getContext('2d');
	const el = n => box.querySelector(`[data-${n}]`);
	const root = box.dataset.root;
	const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const C = { ink: '#1b1311', wall: '#d8432f', shade: '#b83226', deep: '#6d1a20', hi: '#ec6a48', ground: '#2a0f16', fleck: '#3d1720', beam: '#4a1a1e', trim: '#ffc31f', gold: '#d98c12', light: '#ffe9a8', cream: '#fff3d9', metal: '#eef4f7', metal2: '#b9cbd6', red: '#e8322b', green: '#2fbd80' };
	const SAY = { hole: ['Mind the floor.', 'That was not floor.', 'Going down.'], chop: ['Look up!', 'Special delivery.', 'That was heavy.'], pop: ['Thank you for going first.', 'Now stand on yourself.'], spikes: ['Those were in plain sight.', 'Pointy.'], fire: ['Well done. No, really.', 'Dragons: 1. You: 0.'] };
	const art = {};
	for (const p of ['idle', 'run', 'pass', 'jump', 'dead']) { art[p] = new Image(); art[p].src = `${root}art/strike-${p}.svg`; }

	let room = new Room(), playing = false, last = 0, acc = 0, cam = 0, vw = 780, scale = 1, shake = 0, bits = [], time = 0, loud = true;
	const keys = {}, touch = {};

	// ---------- sound
	let audio; const sounds = {};
	const load = () => {
		if (audio || !(window.AudioContext || window.webkitAudioContext)) return;
		audio = new (window.AudioContext || window.webkitAudioContext)();
		for (const n of ['jump', 'land', 'die', 'coin', 'door', 'drop', 'win', 'warn']) fetch(`${root}sound/${n}.mp3`).then(r => r.arrayBuffer()).then(b => audio.decodeAudioData(b)).then(b => { sounds[n] = b; }).catch(() => {});
	};
	const play = (n, v = 0.5) => {
		if (!loud || !sounds[n]) return;
		const s = audio.createBufferSource(), a = audio.createGain(); s.buffer = sounds[n]; a.gain.value = v; s.connect(a).connect(audio.destination); s.start();
	};

	// ---------- drawing helpers
	const poly = pts => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
	const ink = (fill, w = 4, line = C.ink) => { g.lineJoin = g.lineCap = 'round'; if (w) { g.lineWidth = w * 2; g.strokeStyle = line; g.stroke(); } g.fillStyle = fill; g.fill(); };
	const rect = (x, y, w, h, fill) => { g.fillStyle = fill; g.fillRect(x, y, w, h); };
	const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
	const disc = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); };
	const text = (t, x, y, size, fill) => { g.font = `${size}px Bowlby, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fill; g.fillText(t, x, y); };
	const at = (x, y, a, f) => { g.save(); g.translate(x, y); if (a) g.rotate(a); f(); g.restore(); };

	const spike = (x, y, w, h, n) => {
		for (let i = 0; i < n; i++) {
			const a = x + i * w / n, m = a + w / n / 2;
			poly([[a + 2, y], [m, y - h], [a + w / n - 2, y]]); ink('#fff', 3);
			poly([[m, y - h], [a + w / n - 2, y], [m, y]]); g.fillStyle = C.metal2; g.fill();
			poly([[m - w / n * .17, y - h * .66], [m, y - h], [m + w / n * .17, y - h * .66]]); g.fillStyle = C.red; g.fill();
		}
	};
	const sign = (t, x, y, w) => {
		g.strokeStyle = C.ink; g.lineWidth = 4;
		for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * (w / 2 - 20), CEIL); g.lineTo(x + s * (w / 2 - 20), y - 16); g.stroke(); }
		rr(x - w / 2, y - 17, w, 36, 7); ink(C.cream, 4); rect(x - w / 2 + 4, y + 12, w - 8, 5, '#e3cba4'); text(t, x, y, 16, C.ink);
	};
	const strip = (x, w) => {
		rr(x + 2, FLOOR, w - 4, 11, 5); ink(C.trim, 4); rr(x + 3, FLOOR + 6, w - 6, 5, 3); g.fillStyle = C.gold; g.fill();
	};
	const lamp = x => {
		g.strokeStyle = C.ink; g.lineWidth = 5; g.beginPath(); g.moveTo(x, CEIL); g.lineTo(x, 66); g.stroke();
		const l = g.createLinearGradient(0, 90, 0, FLOOR); l.addColorStop(0, 'rgba(255,233,168,.34)'); l.addColorStop(1, 'rgba(255,233,168,.04)');
		poly([[x - 22, 90], [x + 22, 90], [x + 96, FLOOR], [x - 96, FLOOR]]); g.fillStyle = l; g.fill();
		disc(x, 90, 9); ink(C.light, 3); g.beginPath(); g.arc(x, 90, 30, Math.PI, 0); g.closePath(); ink(C.trim, 4);
		g.beginPath(); g.arc(x, 90, 28, -1.0, 0); g.lineTo(x + 14, 90); g.closePath(); g.fillStyle = C.gold; g.fill();
	};
	const barrel = (x, y, r) => {
		disc(x, y, r); g.lineWidth = 7; g.strokeStyle = '#8b2420'; g.stroke(); g.fillStyle = '#d5633a'; g.fill();
		disc(x, y, r - 13); g.lineWidth = 5; g.stroke();
		g.beginPath(); for (const k of [-.36, .36]) { const q = Math.sqrt(1 - k * k) * r; g.moveTo(x - q, y + k * r); g.lineTo(x + q, y + k * r); } g.stroke();
		disc(x, y + r * .36, 6); g.lineWidth = 6; g.stroke(); g.fillStyle = '#ffb52e'; g.fill();
	};

	function scenery() {
		rect(cam, 0, vw, H, C.wall);
		for (let r = 0; r < 10; r++) for (let q = Math.floor(cam / 62) - 1; q < (cam + vw) / 62; q++) if ((r * 7 + q * 11 + 990) % 6 === 0) { rr(q * 62 + (r % 2) * 31, 44 + r * 32, 52, 20, 5); g.globalAlpha = (r + q) % 2 ? .7 : .4; g.fillStyle = (r + q) % 2 ? C.shade : C.hi; g.fill(); g.globalAlpha = 1; }
		rect(cam, 268, vw, 9, C.deep + '88'); rect(cam, 277, vw, 90, C.shade);
		g.globalAlpha = .75;
		for (const x of [235, 1000, 1555]) { barrel(x - 47, 314, 42); barrel(x + 47, 314, 42); barrel(x, 236, 42); }
		for (const x of [560, 1290]) {
			for (let i = 0; i < 6; i++) { if (i === 4) continue; const b = x + 12 + i * 32, h = 44 + i * 11 % 15; poly([[b, 206], [b, 184 - h / 3], [b + 7, 172 - h / 3], [b + 7, 158 - h / 3], [b + 15, 158 - h / 3], [b + 15, 172 - h / 3], [b + 22, 184 - h / 3], [b + 22, 206]]); ink(['#7c2a48', '#b3601f', '#5a5a3a'][i % 3], 2.5, '#5c1620'); rect(b + 2, 190, 18, 9, '#e8a488'); }
			rr(x, 206, 208, 12, 4); ink('#8b2420', 2, '#5c1620');
		}
		g.globalAlpha = 1;
		for (const x of [330, 930, 1340, 1880]) lamp(x);
		rect(cam, 0, vw, CEIL, C.ground); rect(cam, CEIL - 4, vw, 7, C.ink); rect(cam, CEIL + 3, vw, 12, 'rgba(27,19,17,.18)');
		rect(-600, 0, 640, H, C.ground); rect(W - 40, 0, 700, H, C.ground); rect(36, CEIL, 7, FLOOR - CEIL, C.ink); rect(W - 43, CEIL, 7, FLOOR - CEIL, C.ink);
	}

	function floor() {
		rect(cam, FLOOR, vw, 90, C.ground);
		for (let x = Math.floor(cam / 90) * 90; x < cam + vw; x += 90) { rr(x + 20 + x % 7 * 4, 392 + x % 11 * 2, 44, 8, 4); g.fillStyle = C.fleck; g.fill(); }
		rect(HOLE.x, FLOOR, HOLE.w, 90, '#12070a'); spike(HOLE.x + 3, H + 2, HOLE.w - 6, 26, 3);
		strip(40, HOLE.x - 40); strip(HOLE.x + HOLE.w, WALL.x - HOLE.x - HOLE.w); strip(WALL.x + WALL.w, W - 40 - WALL.x - WALL.w);
		// the wall in the middle
		rect(WALL.x, WALL.y, WALL.w, 300, C.ground); g.strokeStyle = C.ink; g.lineWidth = 7; g.strokeRect(WALL.x, WALL.y, WALL.w, 300);
		rr(WALL.x + 2, WALL.y - 2, WALL.w - 4, 12, 5); ink(C.trim, 4); rr(WALL.x + 14, 280, 38, 9, 4); g.fillStyle = C.fleck; g.fill(); rr(WALL.x + 34, 320, 34, 9, 4); g.fill();
	}

	function trapdoor() {
		const y = room.hole.y, open = Math.min(y / 60, 1) * 1.35, r = room.hole.on && !y ? Math.sin(time * 70) * 1.5 : 0;
		for (const s of [-1, 1]) at(s < 0 ? HOLE.x : HOLE.x + HOLE.w, FLOOR + 5 + r, s < 0 ? open : -open, () => {
			rr(s < 0 ? 2 : -38, -6, 36, 13, 4); ink(C.red, 4); poly(s < 0 ? [[12, -5], [20, -5], [14, 6], [6, 6]] : [[-20, -5], [-12, -5], [-18, 6], [-26, 6]]); g.fillStyle = '#fff'; g.fill();
		});
	}

	function cleaver() {
		const c = room.chop, x = CHOP.x, y = c.y, w = CHOP.w;
		if (!c.down) for (let i = 0; i < 4; i++) { disc(x + 9 + i * 14, FLOOR - 5, 4.5); ink(C.red, 2.5); }
		const a = c.on && !c.vy ? Math.sin(time * 60) * .05 : 0;
		at(x + w / 2, y, a, () => {
			if (!c.on) { g.strokeStyle = C.ink; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -6); g.stroke(); }
			rr(-7, -4, 14, 32, 6); ink('#7a4320', 4);
			poly([[-w / 2, 24], [w / 2, 24], [w / 2, CHOP.h - 6], [0, CHOP.h], [-w / 2, CHOP.h - 6]]); ink(C.metal, 4.5);
			poly([[w / 2 - 14, 24], [w / 2, 24], [w / 2, CHOP.h - 6], [w / 2 - 14, CHOP.h - 3]]); g.fillStyle = C.metal2; g.fill();
			disc(w / 2 - 10, 34, 4); g.fillStyle = C.ink; g.fill();
			for (const s of [-1, 1]) { disc(s * 11, 54, 6); g.fillStyle = '#fff'; g.fill(); disc(s * 11 + 1, 56, 3.4); g.fillStyle = C.ink; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 4; g.beginPath(); g.moveTo(s * 20, 44); g.lineTo(s * 5, 50); g.stroke(); }
			g.beginPath(); g.arc(0, 74, 6, Math.PI, 0); g.lineWidth = 3.5; g.stroke();
		});
	}

	function popper() {
		const p = room.pop, r = p.t > 4 && p.t < 26 ? Math.sin(time * 80) * 1.5 : 0;
		if (p.up) spike(POP.x + 6, FLOOR + 2, POP.w - 12, 34 * p.up, 6);
		rr(POP.x + 3, FLOOR - 4 + r, POP.w - 6, 13, 5); ink('#8a8294', 4);
		for (let i = 0; i < 6; i++) { disc(POP.x + 15 + i * 18, FLOOR + 2 + r, 3.6); g.fillStyle = C.ink; g.fill(); }
	}

	function dragon() {
		const f = room.fire, near = f.t >= 70 && f.t < 116, y = DRAGON.y + Math.sin(time * 3) * 5, up = Math.sin(time * 9) * 14;
		if (near) { g.globalAlpha = .55 + .4 * Math.sin(time * 22); for (let x = WALL.x + WALL.w + 12; x < DRAGON.x - 40; x += 36) rect(x, FLOOR - 27, 22, 6, '#ffef9e'); g.globalAlpha = 1; }
		at(DRAGON.x, y, 0, () => {
			g.scale(room.x > DRAGON.x ? 1.05 : -1.05, 1.05);
			const G = '#7ed348', D = '#58a32c', O = '#ff8a3d';
			poly([[-2, -14], [-4, -34 + up], [-22, -48 + up], [-24, -30 + up * .6], [-17, -14]]); ink('#c9612a', 3.5);
			poly([[-18, -4], [-34, 8], [-46, 4], [-52, -6], [-56, 10], [-46, 16], [-32, 19], [-14, 12]]); ink(G, 3.5);
			for (const x of [-10, 6]) { poly([[x, 10], [x + 9, 10], [x + 11, 24], [x + 1, 24]]); ink(D, 3); }
			g.beginPath(); g.ellipse(-3, 1, 23, 18, 0, 0, 7); ink(G, 4); g.beginPath(); g.ellipse(4, 7, 12, 9, 0, 0, 7); g.fillStyle = '#ffe0a3'; g.fill();
			at(20, -14, near ? .42 : 0, () => {
				for (const x of [-8, 0]) { poly([[x, -11], [x - 9, -23], [x + 7, -12]]); ink(C.cream, 3); }
				if (near) { poly([[4, 5], [27, 11], [23, 18], [2, 13]]); ink(D, 3); disc(21, 7, 8); g.fillStyle = '#ffb02e'; g.fill(); disc(21, 7, 4.5); g.fillStyle = '#fff0b0'; g.fill(); }
				poly([[-13, 4], [-12, -10], [-2, -15], [10, -12], [28, -6], [31, 1], [28, 6], [8, 8], [-6, 12]]); ink(G, 4);
				disc(7, -5, 6); g.fillStyle = '#fff'; g.fill(); disc(9, -4, 3.2); g.fillStyle = C.ink; g.fill(); disc(26, -2, 2); g.fill();
				g.strokeStyle = C.ink; g.lineWidth = 3.5; g.beginPath(); g.moveTo(0, -13); g.lineTo(13, -8); g.stroke();
			});
			poly([[-4, -10], [-12, -40 + up], [-36, -50 + up], [-33, -34 + up * .8], [-41, -26 + up * .6], [-29, -18 + up * .4], [-24, -5]]); ink(O, 3.5);
		});
		const b = f.ball;
		if (b) at(b.x, b.y, 0, () => { poly([[-15, 0], [0, -15], [44, -2], [0, 15]]); g.fillStyle = '#ff5a1f'; g.fill(); disc(0, 0, 15); g.fill(); disc(0, 0, 10); g.fillStyle = '#ffb02e'; g.fill(); disc(-1, 0, 5.5); g.fillStyle = '#fff0b0'; g.fill(); });
	}

	function door() {
		const d = room.door, x = d.x + DOOR.w / 2, run = d.run && d.x < DOOR.far, hop = run ? Math.abs(Math.sin(time * 26)) * 9 + 10 : 0;
		if (run) for (const s of [-1, 1]) { g.strokeStyle = C.ink; g.lineWidth = 6; g.beginPath(); g.moveTo(x + s * 9, FLOOR - 14); g.lineTo(x + s * 9 + Math.sin(time * 26 + s) * 12, FLOOR - 2); g.stroke(); }
		at(x, FLOOR - hop, run ? .1 : 0, () => {
			const arch = (w, h) => { g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w, -h + w); g.arc(0, -h + w, w, Math.PI, 0); g.lineTo(w, 0); g.closePath(); };
			arch(25, 70); ink(C.trim, 4); arch(17, 60); ink(room.won ? C.ink : '#fff3c4', 3.5);
			if (!room.won) { disc(9, -26, 3.5); g.fillStyle = C.ink; g.fill(); }
			rr(-27, -101, 54, 22, 5); ink(C.green, 3.5); text('EXIT', 0, -89, 13, '#fff');
		});
	}

	function hero() {
		const r = room; if (r.dead || r.won) return;
		const pose = !r.ground ? 'jump' : Math.abs(r.vx) > .6 ? (Math.floor(r.frame / 6) % 2 ? 'run' : 'pass') : 'idle';
		const k = .27, i = art[pose];
		g.globalAlpha = .25; g.beginPath(); g.ellipse(r.x + PW / 2, Math.min(r.y + PH, FLOOR) + 2, 17, 4, 0, 0, 7); g.fillStyle = C.ink; g.fill(); g.globalAlpha = 1;
		if (i.complete && i.naturalWidth) at(r.x + PW / 2, r.y + PH + 1, 0, () => { g.scale(r.face * k, k); g.filter = 'none'; g.drawImage(i, -150, -300, 320, 320); });
	}

	function bodies() {
		for (const b of room.bodies) at(b.x + BW / 2, b.y + BH, 0, () => {
			const i = art.dead; if (i.complete && i.naturalWidth) { g.scale(.3, .3); g.drawImage(i, -150, -300, 320, 320); }
		});
	}

	function draw() {
		g.setTransform(scale, 0, 0, scale, 0, 0);
		const s = calm ? 0 : shake; g.translate(-Math.round(cam * 2) / 2 + (Math.random() - .5) * s, (Math.random() - .5) * s);
		scenery(); sign('JUST WALK', 215, 118, 132); sign(room.jammed() ? 'HOW KIND' : 'SOMEONE HAS TO GO FIRST', 1010, 118, room.jammed() ? 120 : 264); if (!room.door.run) sign('SO CLOSE', 1450, 118, 118);
		door(); floor(); bodies(); trapdoor(); popper(); spike(SPIKES.x, FLOOR + 2, SPIKES.w, 30, 2); cleaver();
		for (const c of room.coins) if (!c.got) at(c.x, c.y + Math.sin(time * 3 + c.x) * 3, 0, () => { g.scale(Math.max(Math.abs(Math.cos(time * 2.4 + c.x)), .18), 1); disc(0, 0, 11); ink(C.trim, 3.5); rr(-2.5, -5, 5, 10, 2); g.fillStyle = C.gold; g.fill(); });
		dragon(); hero();
		for (const b of bits) { g.save(); g.translate(b.x, b.y); g.rotate(b.a); rect(-b.s / 2, -b.s / 2, b.s, b.s, b.c); g.restore(); }
	}

	// ---------- running
	const input = () => {
		const pad = navigator.getGamepads ? [...navigator.getGamepads()].find(Boolean) : null, ax = pad ? pad.axes[0] : 0, b = i => pad && pad.buttons[i] && pad.buttons[i].pressed;
		return { left: keys.left || touch.left || ax < -.4 || b(14), right: keys.right || touch.right || ax > .4 || b(15), jump: keys.jump || touch.jump || b(0) || b(1) };
	};
	const burst = (x, y, n, cols) => { for (let i = 0; i < n; i++) bits.push({ x, y, vx: (Math.random() - .5) * 11, vy: -Math.random() * 10, a: Math.random() * 6, s: 5 + Math.random() * 8, c: cols[i % cols.length], t: 50 }); };

	function tick() {
		room.step(input());
		for (const e of room.events) {
			if (e === 'die') { play('die'); shake = 10; burst(room.x + PW / 2, room.y + PH / 2, 16, ['#ff7a1a', '#ffd84a', '#3b2a24']); const l = SAY[room.why]; say(l[room.deaths % l.length]); }
			else if (e === 'win') finish();
			else if (e === 'thud') { play('land', .8); shake = 8; }
			else if (e === 'fire') play('warn', .3);
			else if (e === 'coin') { play('coin', .4); }
			else play(e, e === 'warn' ? .35 : .45);
		}
		shake *= .85;
		for (const b of bits) { b.vy += .5; b.x += b.vx; b.y += b.vy; b.a += .2; b.t--; } bits = bits.filter(b => b.t > 0);
		const to = Math.max(0, Math.min(W - vw, room.x + PW / 2 - vw * .42 + room.face * 40)); cam += (to - cam) * .1;
		el('deaths').textContent = room.deaths; el('coins').textContent = `${room.score}/${room.coins.length}`;
	}
	let hush; const say = t => { const s = el('say'); s.textContent = t; s.classList.add('on'); clearTimeout(hush); hush = setTimeout(() => s.classList.remove('on'), 1900); };

	function loop(now) {
		if (!playing) return;
		acc += Math.min(now - last, 100); last = now;
		while (acc >= 1000 / 60) { acc -= 1000 / 60; time += 1 / 60; tick(); }
		draw(); requestAnimationFrame(loop);
	}
	const go = () => { if (playing || document.hidden) return; playing = true; last = performance.now(); acc = 0; box.classList.add('playing'); requestAnimationFrame(loop); };
	const stop = () => { playing = false; for (const o of [keys, touch]) for (const k in o) o[k] = false; };

	function begin() {
		load(); if (audio) audio.resume();
		if (room.won) { room = new Room(); cam = 0; }
		el('start').hidden = el('end').hidden = true; box.classList.add('live'); cv.focus({ preventScroll: true }); go();
	}
	function finish() {
		play('win', .5); burst(room.x, room.y, 40, ['#ffc31f', '#fff', '#2fbd80', '#ef5b5f']);
		const d = room.deaths;
		setTimeout(() => {
			stop(); box.classList.remove('live');
			el('result').textContent = `${d} ${d === 1 ? 'death' : 'deaths'} and ${room.score} of ${room.coins.length} coins. That was one room. There are 120 more, and they are worse.`;
			box.dataset.text = `I got out of Mishap's first room in ${d} ${d === 1 ? 'death' : 'deaths'}. Your turn:`;
			el('end').hidden = false; el('again').focus({ preventScroll: true });
		}, 1100);
	}

	function size() {
		const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
		cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); scale = cv.height / H; vw = cv.width / scale; if (!playing) draw();
	}

	const KEY = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump' };
	cv.addEventListener('keydown', e => { const k = KEY[e.code]; if (e.code === 'Escape') { cv.blur(); return; } if (k && box.classList.contains('live')) { keys[k] = true; e.preventDefault(); go(); } });
	cv.addEventListener('keyup', e => { const k = KEY[e.code]; if (k) keys[k] = false; });
	cv.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
	cv.addEventListener('pointerdown', () => { if (box.classList.contains('live')) { cv.focus({ preventScroll: true }); go(); } });
	for (const b of box.querySelectorAll('[data-key]')) {
		const k = b.dataset.key, off = () => { touch[k] = false; b.classList.remove('down'); };
		b.addEventListener('pointerdown', e => { e.preventDefault(); touch[k] = true; b.classList.add('down'); go(); });
		for (const n of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) b.addEventListener(n, off);
		b.addEventListener('contextmenu', e => e.preventDefault());
	}
	el('play').addEventListener('click', begin); el('again').addEventListener('click', begin);
	el('sound').addEventListener('click', e => { loud = !loud; e.currentTarget.setAttribute('aria-pressed', String(!loud)); e.currentTarget.textContent = loud ? 'Sound on' : 'Sound off'; });
	document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (box.classList.contains('live')) go(); });
	new IntersectionObserver(([e]) => { if (!box.classList.contains('live')) return; if (e.isIntersecting) go(); else stop(); }, { threshold: .15 }).observe(cv);
	new ResizeObserver(size).observe(cv);
	Promise.all([document.fonts ? document.fonts.load('16px Bowlby') : 0, ...Object.values(art).map(i => i.decode().catch(() => {}))]).then(size);
	box.demo = { get room() { return room; }, tick, draw };      // for the tests
}
