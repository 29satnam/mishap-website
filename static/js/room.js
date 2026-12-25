// The rules of the little room, without any graphics. One step() is 1/60 of a second.
// Running, jumping and the size of the hero are the numbers of the real game.
export const T = 40, H = 440, W = 2000, FLOOR = 360, CEIL = 40;
export const PW = 22, PH = 42, BW = 34, BH = 28;
const RUN = 4.6, ACCEL = 0.95, AIR = 0.62, FRICTION = 1.05, TURN = 2, GRAVITY = 0.62, JUMP = 11.8, MAX_FALL = 14;
const COYOTE = 7, BUFFER = 9, LEDGE = 8, DEAD = 40, MAX_BODIES = 4;

export const HOLE = { x: 440, w: 80 };
export const CHOP = { x: 700, w: 60, h: 84, from: 590 };
export const POP = { x: 1000, w: 120 };
export const WALL = { x: 1120, w: 80, y: 228 };
export const SPIKES = { x: 1770, w: 40 };
export const DRAGON = { x: 1660, y: 168 };
export const DOOR = { w: 36, h: 58, x: 1440, far: 1886 };
const COINS = [[280, 300], [480, 222], [860, 300], [1160, 170], [1400, 250], [1600, 300], [1790, 210]];

const toward = (v, to, by) => v < to ? Math.min(v + by, to) : Math.max(v - by, to);

export class Room {
	constructor() {
		this.deaths = 0; this.coins = COINS.map(([x, y]) => ({ x, y, got: false }));
		this.bodies = []; this.frame = 0; this.won = false; this.events = [];
		this.spawn();
	}

	spawn() {
		Object.assign(this, {
			x: 100, y: FLOOR - PH, vx: 0, vy: 0, face: 1, ground: true, coyote: 0, buffer: 0, held: true, dead: 0,
			hole: { on: 0, y: 0 }, chop: { on: 0, y: CEIL, vy: 0, down: false }, pop: { t: 0, up: 0, jam: this.jammed() },
			door: this.door && this.door.run ? { x: DOOR.far, run: true } : { x: DOOR.x, run: false }, fire: { t: 0, ball: null },
		});
	}

	get score() { return this.coins.filter(c => c.got).length; }
	jammed() { return this.bodies.some(b => b.x + BW > POP.x + 4 && b.x < POP.x + POP.w - 4 && b.y > FLOOR - BH - 3); }

	// Everything that can be stood on or walked into
	solids() {
		const open = this.hole.y > 6;
		const s = [
			{ x: -60, y: 0, w: 100, h: H }, { x: W - 40, y: 0, w: 100, h: H }, { x: 0, y: -60, w: W, h: 60 + CEIL },
			{ x: 0, y: FLOOR, w: HOLE.x, h: 200 }, { x: HOLE.x + HOLE.w, y: FLOOR, w: W, h: 200 },
			{ x: WALL.x, y: WALL.y, w: WALL.w, h: 400 },
		];
		if (!open) s.push({ x: HOLE.x, y: FLOOR, w: HOLE.w, h: 12, trap: true });
		if (this.chop.down) s.push({ x: CHOP.x, y: this.chop.y, w: CHOP.w, h: CHOP.h });
		for (const b of this.bodies) s.push({ x: b.x, y: b.y, w: BW, h: BH, body: true });
		return s;
	}

	hit(x, y, w = PW, h = PH) { return this.solids().find(s => x + w > s.x && x < s.x + s.w && y + h > s.y && y < s.y + s.h); }
	touch(x, y, w, h) { return this.x + PW > x && this.x < x + w && this.y + PH > y && this.y < y + h; }

	die(why) {
		if (this.dead) return;
		this.dead = DEAD; this.deaths++; this.why = why; this.events.push('die');
		this.bodies.push({ x: Math.max(40, Math.min(W - 40 - BW, this.x + (PW - BW) / 2)), y: this.y + PH - BH, vy: 0 });
		if (this.bodies.length > MAX_BODIES) {      // the one that holds the spikes down stays
			const i = this.bodies.findIndex(b => !(b.x + BW > POP.x && b.x < POP.x + POP.w));
			this.bodies.splice(Math.max(i, 0), 1);
		}
	}

	step({ left, right, jump }) {
		this.events = [];
		if (this.won) return;
		this.frame++;
		this.fall();
		if (this.dead) { if (--this.dead === 0) { this.spawn(); this.events.push('spawn'); } return; }
		this.traps();
		if (this.dead) return;
		this.move(left, right, jump);
		this.hazards();
	}

	// Bodies drop until something holds them
	fall() {
		for (const b of this.bodies) {
			b.vy = Math.min(b.vy + GRAVITY, MAX_FALL);
			const inHole = b.x + BW / 2 > HOLE.x && b.x + BW / 2 < HOLE.x + HOLE.w && (this.hole.y > 6 || b.y > FLOOR);
			const on = [inHole ? FLOOR + 62 : FLOOR];
			if (b.x + BW > WALL.x && b.x < WALL.x + WALL.w) on.push(WALL.y);
			for (const o of this.bodies) if (o !== b && Math.abs(o.x - b.x) < BW && o.y >= b.y + BH - 1) on.push(o.y);
			const floor = Math.min(...on.filter(y => y >= b.y + BH - 15));
			if (inHole) b.x = Math.max(HOLE.x + 2, Math.min(HOLE.x + HOLE.w - BW - 2, b.x));
			b.y += b.vy;
			if (b.y + BH >= floor) { b.y = floor - BH; b.vy = 0; }
		}
	}

	move(left, right, jump) {
		const dir = (right ? 1 : 0) - (left ? 1 : 0);
		if (dir) { this.face = dir; this.vx = toward(this.vx, dir * RUN, (this.ground ? ACCEL : AIR) * (this.vx * dir < 0 ? TURN : 1)); }
		else this.vx = toward(this.vx, 0, this.ground ? FRICTION : AIR * 0.6);
		if (jump && !this.held) this.buffer = BUFFER; else if (this.buffer) this.buffer--;
		if (!jump && this.held && this.vy < -4) this.vy *= 0.45;
		this.held = jump;
		this.coyote = this.ground ? COYOTE : Math.max(this.coyote - 1, 0);
		if (this.buffer && this.coyote) { this.vy = -JUMP * (jump ? 1 : 0.6); this.buffer = this.coyote = 0; this.events.push('jump'); }
		this.vy = Math.min(this.vy + GRAVITY, MAX_FALL);

		let s = this.hit(this.x + this.vx, this.y);
		if (!s) this.x += this.vx;
		else {
			const up = this.y + PH - s.y;      // feet this close to the top step onto it
			if (up > 0 && up <= LEDGE && this.vy >= 0 && !this.hit(this.x + this.vx, s.y - PH)) { this.y = s.y - PH; this.x += this.vx; }
			else { this.x = this.vx > 0 ? s.x - PW : s.x + s.w; if (this.hit(this.x, this.y)) this.x -= this.vx; this.vx = 0; }
		}
		const was = this.ground, speed = this.vy;
		this.ground = false;
		s = this.hit(this.x, this.y + this.vy);
		if (!s) this.y += this.vy;
		else {
			if (this.vy > 0) { this.y = s.y - PH; this.ground = true; this.on = s; if (!was && speed > 5) this.events.push('land'); }
			else this.y = s.y + s.h;
			this.vy = 0;
		}
	}

	traps() {
		const mid = this.x + PW / 2, h = this.hole, c = this.chop, p = this.pop, f = this.fire, d = this.door;
		// A piece of floor that isn't
		if (!h.on && this.ground && mid > HOLE.x + 4 && mid < HOLE.x + HOLE.w - 4 && Math.abs(this.y + PH - FLOOR) < 2) { h.on = 1; this.events.push('drop'); }
		if (h.on && ++h.on > 9) h.y = Math.min(h.y + 9, 90);
		// Look up
		if (!c.on && mid > CHOP.from && mid < CHOP.x + CHOP.w) { c.on = 1; this.events.push('warn'); }
		if (c.on && !c.down && ++c.on > 10) {
			c.vy = Math.min(c.vy + 1.15, 22); c.y += c.vy;
			if (this.touch(CHOP.x + 5, c.y, CHOP.w - 10, CHOP.h)) this.die('chop');
			if (c.y + CHOP.h >= FLOOR) { c.y = FLOOR - CHOP.h; c.down = true; this.events.push('thud'); }
		}
		// Spikes that wait for somebody, and stay down once somebody lies on them
		p.jam = this.jammed();
		const over = !p.jam && this.ground && mid > POP.x && mid < POP.x + POP.w && Math.abs(this.y + PH - FLOOR) < 3;
		if (!p.t && over) { p.t = 1; this.events.push('warn'); }
		if (p.t) p.t = p.t > 74 ? 0 : p.t + 1;
		p.up = p.jam ? 0 : p.t > 26 && p.t < 60 ? Math.min((p.t - 26) / 4, 1) : p.t > 4 && p.t <= 26 ? 0.2 : 0;
		// The door is shy, once
		if (!d.run && mid > DOOR.x - 96 && mid < DOOR.x + 160) { d.run = true; this.events.push('door'); }
		if (d.run && d.x < DOOR.far) d.x = Math.min(d.x + 7.5, DOOR.far);
		// The dragon breathes low. A dashed line shows it first
		if (mid > WALL.x + WALL.w && mid < DRAGON.x - 30) { if (++f.t > 130) f.t = 1; } else if (!f.ball) f.t = Math.min(f.t, 60) * (f.t < 70 ? 1 : 0);
		if (f.t === 70) this.events.push('warn');
		if (f.t === 112) { f.ball = { x: DRAGON.x - 36, y: DRAGON.y + 4 }; this.events.push('fire'); }
		if (f.ball) {
			f.ball.x -= 5.6; f.ball.y = Math.min(f.ball.y + 7.5, FLOOR - 24);
			if (f.ball.x < WALL.x + WALL.w + 14) f.ball = null;
		}
	}

	hazards() {
		if (this.y > FLOOR + 14) return this.die('hole');
		if (this.pop.up > 0.5 && this.touch(POP.x + 4, FLOOR - 30, POP.w - 8, 30)) return this.die('pop');
		if (this.touch(SPIKES.x + 7, FLOOR - 26, SPIKES.w - 14, 26)) return this.die('spikes');
		const b = this.fire.ball;
		if (b && this.touch(b.x - 11, b.y - 11, 22, 22)) return this.die('fire');
		for (const c of this.coins) if (!c.got && this.touch(c.x - 15, c.y - 15, 30, 30)) { c.got = true; this.events.push('coin'); }
		const d = this.door;
		if (d.x === DOOR.far && this.touch(d.x + 8, FLOOR - DOOR.h, DOOR.w - 8, DOOR.h)) { this.won = true; this.events.push('win'); }
	}
}
