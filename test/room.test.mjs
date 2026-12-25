// Can the room be finished, and does it really need somebody to go first?
import assert from 'node:assert';
import { Room, FLOOR, PH } from '../static/js/room.js';

// Keeps a set of the best different situations at every moment (a beam search)
function solve(room, ticks, goal, keep = 900) {
	let set = [{ r: room, path: '' }];
	const copy = r => Object.setPrototypeOf(structuredClone({ ...r }), Room.prototype);
	for (let t = 0; t < ticks; t += 5) {
		const next = new Map();
		for (const { r, path } of set) for (const [k, inp] of [['.', {}], ['r', { right: 1 }], ['R', { right: 1, jump: 1 }], ['l', { left: 1 }], ['J', { jump: 1 }]]) {
			const c = copy(r);
			for (let i = 0; i < 5 && !c.dead && !c.won; i++) c.step(inp);
			if (goal(c)) return { ticks: t, path: path + k, room: c };
			if (c.dead) continue;
			const key = [c.x / 12 | 0, c.y / 12 | 0, c.vy / 3 | 0, c.held, c.hole.on > 0, c.chop.on > 0, c.pop.t / 15 | 0, c.fire.t / 12 | 0].join();
			if (!next.has(key)) next.set(key, { r: c, path: path + k });
		}
		set = [...next.values()].sort((a, b) => b.r.x - a.r.x);
		if (set.length > keep) set = set.slice(0, keep / 2).concat(set.slice(keep / 2).filter((_, i, a) => i % Math.ceil(a.length / (keep / 2)) === 0));
	}
	return null;
}

const alone = solve(new Room(), 900, r => r.x > 1130);
assert.equal(alone, null, 'nobody gets over the wall alone');

// Walk to the spikes and stand there
const first = solve(new Room(), 700, r => r.x > 1040 && r.x < 1090 && r.ground && r.y === FLOOR - PH);
assert(first, 'the spikes can be reached alive');
const r = first.room;
for (let i = 0; i < 300 && !r.deaths; i++) r.step({});
assert.equal(r.why, 'pop');
while (r.dead) r.step({});
for (let i = 0; i < 60; i++) r.step({});
assert(r.jammed(), 'the body holds them down');
const second = solve(r, 1500, c => c.won);
assert(second, 'then the room can be finished');
console.log(`ok: ${(first.ticks / 60).toFixed(1)} s to the spikes, ${(second.ticks / 60).toFixed(1)} s to the way out after one death`);

// Running straight on without looking
const blind = new Room(), causes = [];
for (let i = 0; i < 4000 && causes.length < 4; i++) { blind.step({ right: 1 }); if (blind.events.includes('die')) causes.push(blind.why); }
console.log('running blindly:', causes.join(', '));
