// Tiny Town Drive 3D, small-town edition. Small software 3D renderer on canvas. Play money only, nothing violent.
// Road geometry: (c) OpenStreetMap contributors (ODbL), simplified, 1 metre = 6 game units. Everything else is original.
import { KN } from './citymap-nodes';
import { KE } from './citymap-edges';
import { KP } from './citymap-places';

export type Input = { left: boolean; right: boolean; gas: boolean; brake: boolean; tilt: number | null; look?: number; throttle?: number; jgas?: boolean; jbrake?: boolean };
export type Shape = 'normal' | 'tesla' | 'cyber' | 'super' | 'f1' | 'police' | 'bicycle' | 'moto' | 'hatch' | 'classic' | 'swift' | 'mpv' | 'suv' | 'auto';
export type CarDef = { id: string; name: string; emoji: string; price: number; top: number; acc: number; shape: Shape; blurb: string; minLevel: number };
export type Custom = { stripe: string; wheels: string; spoiler: boolean; glow: string; roof: string };
export type Look = { skin: string; hair: string; hairStyle: number; shirt: string; pants: string; shoes: string; hat: string; acc: string; gift: string; build: number; outfit?: string };
export type Leg = { x: number; y: number; label: string; emoji: string; node: number };
export type Job = { id: string; type: string; title: string; emoji: string; legs: Leg[]; reward: number; xp: number; minLevel: number; par: number; foot: boolean; chase?: boolean; blurb: string };
export type GameEvent =
    | { type: 'earn'; coins: number; xp: number; label: string }
    | { type: 'stat'; key: string; v: number }
    | { type: 'try'; id: string }
    | { type: 'visit'; name: string };
export type Villa = { id: string; name: string; x: number; y: number; price: number; minLevel: number; emoji: string };
export type Poi = { name: string; x: number; y: number; k: string; node: number; emoji: string };
export type Opts = {
    getCar: () => CarDef; getColor: () => string; getCustom: () => Custom; getLook: () => Look;
    getMoney: () => number; getXp: () => [number, number, number]; getHomes: () => string[];
    onEvent: (e: GameEvent) => void;
};
export type Snapshot = { dest: { x: number; y: number; label: string } | null; x: number; y: number; a: number; walking: boolean; parked: { x: number; y: number } | null; target: { x: number; y: number } | null; route: number[]; job: Job | null; leg: number; chase: boolean };
export type GameHandle = {
    stop: () => void; honk: () => void; setPaused: (p: boolean) => void; genJobs: (level: number) => Job[]; accept: (j: Job) => void; cancelJob: () => void;
    soundTest: () => string; dbg: () => any; autoInfo: () => { on: boolean; why: string }; snapshot: () => Snapshot; toggleFoot: () => string; swapVehicle: () => void; teleport: (x: number, y: number) => void; fanfare: (t: string) => void; walking: () => boolean; setTuning: (t: Partial<Tuning>) => void; takeNearbyCar: () => string | null; tourFlight: () => string; setAuto: (on: boolean) => string; auto: () => boolean; toggleFly: () => string; flying: () => boolean;
    setDest: (x: number, y: number, label: string) => void; clearDest: () => void; quality: () => number; hudMap: () => { x: number; y: number; r: number };
};
export type Tuning = { sound: boolean; steer: number; quality: string; cam: number; weather: string; night: boolean; music: boolean; mode: string; haze: number; wind: number };
let soundOn = true;

// ---------- world ----------
const WID = [90, 120, 150], GRID = 1000;
const NN = KN.length / 2, NE = KE.length / 3;
const nx = new Float32Array(NN), ny = new Float32Array(NN);
for (let i = 0; i < NN; i++) { nx[i] = KN[i * 2]; ny[i] = KN[i * 2 + 1]; }
const ea = new Int32Array(NE), eb = new Int32Array(NE), ec = new Uint8Array(NE), elen = new Float32Array(NE);
const adj: number[][] = Array.from({ length: NN }, () => []);
for (let e = 0; e < NE; e++) { ea[e] = KE[e * 3]; eb[e] = KE[e * 3 + 1]; ec[e] = KE[e * 3 + 2]; elen[e] = Math.hypot(nx[eb[e]] - nx[ea[e]], ny[eb[e]] - ny[ea[e]]); adj[ea[e]].push(e); adj[eb[e]].push(e); }
const gkey = (cx: number, cy: number) => (cx + 300) * 1000 + (cy + 300);
const grid = new Map<number, number[]>();
for (let e = 0; e < NE; e++) {
    const steps = Math.max(1, Math.ceil(elen[e] / 400));
    const seen = new Set<number>();
    for (let s = 0; s <= steps; s++) {
        const t = s / steps, x = nx[ea[e]] + (nx[eb[e]] - nx[ea[e]]) * t, y = ny[ea[e]] + (ny[eb[e]] - ny[ea[e]]) * t;
        const k = gkey(Math.floor(x / GRID), Math.floor(y / GRID));
        if (!seen.has(k)) { seen.add(k); const l = grid.get(k); if (l) l.push(e); else grid.set(k, [e]); }
    }
}
const stamp = new Int32Array(NE); let stampN = 0;
function edgesNear(x: number, y: number, r: number): number[] {
    stampN++; const out: number[] = [];
    const x0 = Math.floor((x - r) / GRID), x1 = Math.floor((x + r) / GRID), y0 = Math.floor((y - r) / GRID), y1 = Math.floor((y + r) / GRID);
    for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) { const l = grid.get(gkey(cx, cy)); if (l) for (const e of l) if (stamp[e] !== stampN) { stamp[e] = stampN; out.push(e); } }
    return out;
}
function segDist(px: number, py: number, e: number) {
    const ax = nx[ea[e]], ay = ny[ea[e]], bx = nx[eb[e]], by = ny[eb[e]], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
    return { d: Math.hypot(px - (ax + dx * t), py - (ay + dy * t)), t };
}
function nearestRoad(x: number, y: number) {
    for (const r of [300, 1200, 4000]) {
        let best = -1, bd = 1e9, bt = 0;
        for (const e of edgesNear(x, y, r)) { const s = segDist(x, y, e); if (s.d < bd) { bd = s.d; best = e; bt = s.t; } }
        if (best >= 0) return { e: best, d: bd, t: bt, w: WID[ec[best]] };
    }
    return { e: 0, d: 1e9, t: 0, w: 90 };
}
function nearestNode(x: number, y: number) { const e = nearestRoad(x, y).e, a = ea[e], b = eb[e]; return Math.hypot(nx[a] - x, ny[a] - y) < Math.hypot(nx[b] - x, ny[b] - y) ? a : b; }
const hash = (i: number, j: number) => { let h = (Math.round(i) * 374761393 + Math.round(j) * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const mod = (n: number, m: number) => ((n % m) + m) % m;
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

function route(src: number, dst: number): number[] {
    if (src === dst) return [src];
    const dist = new Float32Array(NN).fill(1e12), prev = new Int32Array(NN).fill(-1), done = new Uint8Array(NN);
    const heap: [number, number][] = [[0, src]]; dist[src] = 0;
    const push = (it: [number, number]) => { heap.push(it); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    while (heap.length) {
        const [d, u] = pop(); if (done[u]) continue; done[u] = 1; if (u === dst) break;
        for (const e of adj[u]) { const v = ea[e] === u ? eb[e] : ea[e], nd = d + elen[e] / (ec[e] === 2 ? 1.3 : 1); if (nd < dist[v]) { dist[v] = nd; prev[v] = u; push([nd, v]); } }
    }
    if (prev[dst] < 0) return [];
    const path: number[] = []; for (let v = dst; v >= 0; v = prev[v]) path.push(v);
    return path.reverse();
}

const EMOJI: Record<string, string> = { H: '🏥', F: '🍕', G: '⛽', W: '🛕', S: '🏫', B: '🏦', M: '🛒', P: '💊', C: '🎬', K: '🛍️', T: '🏨', R: '🌳' };
const KCOL: Record<string, string> = { H: '#ff8f9a', F: '#ffb347', G: '#7fd1ff', W: '#ffd98a', S: '#a0e07a', B: '#b9a3ff', M: '#ffa3d1', P: '#9be6c5', C: '#ff9a62', K: '#ffc2e3', T: '#9ec9ff', R: '#8fdc8f' };
export const POIS: Poi[] = KP.map(([name, x, y, k, node]) => ({ name, x, y, k, node, emoji: EMOJI[k] || '📍' }));
const AIR = { x: 26689, y: -18905 };
POIS.push({ name: 'Flying Club (airfield)', x: AIR.x, y: AIR.y, k: 'A', node: (() => { let b = 0, bd = 1e18; for (let i = 0; i < NN; i++) { const d = (nx[i] - AIR.x) ** 2 + (ny[i] - AIR.y) ** 2; if (d < bd) { bd = d; b = i; } } return b; })(), emoji: '✈️' } as any);
// Two landmarks that are not in the map data. Positions are in the same local game units as
// everything else; nothing here refers to a real latitude or longitude.
for (const [nm, px, py, em] of [['Central Railway Station', -12346, -5772, '🚉'], ['Chinar Medical College', 394, -7636, '🏥']] as [string, number, number, string][]) {
    let b = 0, bd = 1e18; for (let i = 0; i < NN; i++) { const d = (nx[i] - px) ** 2 + (ny[i] - py) ** 2; if (d < bd) { bd = d; b = i; } }
    POIS.push({ name: nm, x: px, y: py, k: 'T', node: b, emoji: em } as any);
}
const SPAWN_NODE = (() => { const p = POIS.find(q => /patang chowk/i.test(q.name)); if (p) return p.node; let b = 0, bd = 1e12; for (let i = 0; i < NN; i++) { const d = nx[i] * nx[i] + ny[i] * ny[i]; if (d < bd) { bd = d; b = i; } } return b; })();
const SX = nx[SPAWN_NODE], SY = ny[SPAWN_NODE];

const VILLA_DEFS: [string, number, number, string, number][] = [
    ['Sunny Cottage', 120, 1, '🏡', 700], ['Mango Manor', 400, 2, '🥭', 1800], ['Rocket House', 900, 3, '🚀', 3200], ['Tiger Lodge', 1800, 4, '🐯', 5000],
    ['Ocean View Villa', 3500, 5, '🌊', 8000], ['Cloud Castle', 6000, 6, '🏰', 12000], ['Moon Tower', 10000, 8, '🌙', 17000], ['Palace', 20000, 10, '👑', 24000],
];
export const VILLAS: Villa[] = VILLA_DEFS.map(([name, price, minLevel, emoji, dist], k) => {
    let best = SPAWN_NODE, bd = 1e12;
    for (let i = 0; i < NN; i++) {
        if (adj[i].length < 2) continue;
        const d = Math.abs(Math.hypot(nx[i] - SX, ny[i] - SY) - dist);
        const ang = Math.atan2(ny[i] - SY, nx[i] - SX), want = k * 2.4;
        const da = Math.abs(Math.atan2(Math.sin(ang - want), Math.cos(ang - want)));
        const score = d + da * 600;
        if (score < bd) { bd = score; best = i; }
    }
    const e = adj[best][0], o = ea[e] === best ? eb[e] : ea[e];
    let dx = nx[o] - nx[best], dy = ny[o] - ny[best]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const side = k % 2 ? 1 : -1; let vx = nx[best] - dy * side * 150, vy = ny[best] + dx * side * 150;
    if (nearestRoad(vx, vy).d < 120) { vx = nx[best] + dy * side * 150; vy = ny[best] - dx * side * 150; }
    return { id: 'v' + k, name, x: vx, y: vy, price, minLevel, emoji };
});

// The opening view is the first thing anyone sees, so start where the car has open road ahead
// and room behind for the camera. Places of interest are drawn as 90x90x130 boxes and villas as
// 150x120 boxes, and the old spawn sat inside one of them, which read as a blank wall.
const CLEAR_SPAWN = (() => {
    const clearSpot = (x: number, y: number, poiR: number, vilR: number) =>
        !POIS.some(q => Math.hypot(q.x - x, q.y - y) < poiR) && !VILLAS.some(v => Math.hypot(v.x - x, v.y - y) < vilR);
    const ok = (n: number) => {
        const e = adj[n][0]; if (!e) return false;
        const x = nx[n], y = ny[n], o = ea[e] === n ? eb[e] : ea[e];
        const dx = nx[o] - x, dy = ny[o] - y, L = Math.hypot(dx, dy) || 1;
        return clearSpot(x, y, 300, 240)
            && clearSpot(x - dx / L * 320, y - dy / L * 320, 200, 200)
            && clearSpot(x + dx / L * 520, y + dy / L * 520, 200, 200);
    };
    const pref = POIS.find(q => /patang chowk/i.test(q.name));
    if (pref && ok(pref.node)) return pref.node;
    let best = -1, bd = 1e18;
    for (let i = 0; i < NN; i++) {
        if (adj[i].length < 2 || !ok(i)) continue;
        const d = nx[i] * nx[i] + ny[i] * ny[i];
        if (d < bd) { bd = d; best = i; }
    }
    return best >= 0 ? best : SPAWN_NODE;
})();

type House = { x: number; y: number; s: number; h: number; col: string; ang: number; roof: boolean; tree: boolean };
const houseCache = new Map<number, House[]>();
const HPAL = ['#ff9aa8', '#ffc86b', '#8fd3f4', '#b5e48c', '#cdb4ff', '#ffadad', '#f7e1a0', '#a5e3d0'];
function housesIn(cx: number, cy: number): House[] {
    const k = gkey(cx, cy), got = houseCache.get(k); if (got) return got;
    const out: House[] = [];
    for (const e of edgesNear(cx * GRID + GRID / 2, cy * GRID + GRID / 2, GRID * 0.75)) {
        const L = elen[e], steps = Math.floor(L / 190);
        const dx = (nx[eb[e]] - nx[ea[e]]) / (L || 1), dy = (ny[eb[e]] - ny[ea[e]]) / (L || 1);
        for (let s = 0; s <= steps; s++) {
            const t = (s + 0.5) / (steps + 1);
            const px = nx[ea[e]] + (nx[eb[e]] - nx[ea[e]]) * t, py = ny[ea[e]] + (ny[eb[e]] - ny[ea[e]]) * t;
            if (Math.floor(px / GRID) !== cx || Math.floor(py / GRID) !== cy) continue;
            for (const side of [1, -1]) {
                const hh = hash(px * 3 + side, py * 7 - side), size = 66 + hh * 36, off = WID[ec[e]] / 2 + 38 + size / 2;
                if (hh > 0.8) continue;
                const hx = px - dy * side * off, hy = py + dx * side * off;
                const nr = nearestRoad(hx, hy);
                if (nr.d - nr.w / 2 < size * 0.72 + 14) continue;
                if (VILLAS.some(v => Math.hypot(v.x - hx, v.y - hy) < 200)) continue;
                const tall = hash(hx, hy) > 0.88;
                out.push({ x: hx, y: hy, s: size, h: tall ? 130 + hh * 120 : 46 + hh * 70, col: HPAL[Math.floor(hash(hy, hx) * HPAL.length)], ang: Math.atan2(dy, dx), roof: hh > 0.35, tree: hash(hx + 1, hy) > 0.55 });
            }
        }
    }
    houseCache.set(k, out); return out;
}

// ---------- car and person models ----------
type Box = { dx: number; dy: number; l: number; w: number; z: number; h: number; col: string; top?: string };
const SKY: [number, number, number] = [196, 228, 250];
const rgbCache: Record<string, [number, number, number]> = {};
function rgb(hex: string): [number, number, number] { if (rgbCache[hex]) return rgbCache[hex]; const n = parseInt(hex.slice(1), 16); return (rgbCache[hex] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]); }

function hatBoxes(hat: string, dx: number, topZ: number, s: number): Box[] {
    switch (hat) {
        case 'cap': return [{ dx, dy: 0, l: 18 * s, w: 18 * s, z: topZ, h: 5 * s, col: '#3a86ff' }, { dx: dx + 12 * s, dy: 0, l: 10 * s, w: 16 * s, z: topZ, h: 2 * s, col: '#2a6ad6' }];
        case 'crown': return [{ dx, dy: 0, l: 18 * s, w: 18 * s, z: topZ, h: 7 * s, col: '#ffd23f' }, { dx: dx + 5 * s, dy: 6 * s, l: 4 * s, w: 4 * s, z: topZ + 7 * s, h: 5 * s, col: '#ffd23f' }, { dx: dx - 5 * s, dy: -6 * s, l: 4 * s, w: 4 * s, z: topZ + 7 * s, h: 5 * s, col: '#ffd23f' }];
        case 'party': return [{ dx, dy: 0, l: 16 * s, w: 16 * s, z: topZ, h: 6 * s, col: '#b388ff' }, { dx, dy: 0, l: 10 * s, w: 10 * s, z: topZ + 6 * s, h: 6 * s, col: '#ff6b8b' }, { dx, dy: 0, l: 5 * s, w: 5 * s, z: topZ + 12 * s, h: 6 * s, col: '#ffd23f' }];
        case 'cowboy': return [{ dx, dy: 0, l: 30 * s, w: 30 * s, z: topZ, h: 2.5 * s, col: '#a56a3a' }, { dx, dy: 0, l: 16 * s, w: 16 * s, z: topZ + 2.5 * s, h: 8 * s, col: '#b97b46' }];
        case 'pagdi': return [{ dx, dy: 0, l: 21 * s, w: 21 * s, z: topZ - 5 * s, h: 8 * s, col: '#ff7a00' }, { dx, dy: 0, l: 18 * s, w: 18 * s, z: topZ + 3 * s, h: 5 * s, col: '#ff9f1c' }, { dx: dx + 9 * s, dy: 0, l: 2 * s, w: 6 * s, z: topZ - 1 * s, h: 3 * s, col: '#ffd23f' }];
        case 'topi': return [{ dx, dy: 0, l: 17 * s, w: 19 * s, z: topZ - 2 * s, h: 5 * s, col: '#f4f4f4' }];
        default: return [];
    }
}
function personBoxes(look: Look, phase: number, sitting: boolean, dx: number, z0: number, moving: number): Box[] {
    const s = look.build, sw = Math.sin(phase) * 7 * moving, b: Box[] = [];
    const legH = 26 * s;
    if (sitting) {
        b.push({ dx: dx + 8, dy: 6, l: 18, w: 8, z: z0 + 4, h: 8, col: look.pants }, { dx: dx + 8, dy: -6, l: 18, w: 8, z: z0 + 4, h: 8, col: look.pants });
        b.push({ dx, dy: 0, l: 14 * s, w: 22 * s, z: z0 + 10, h: 26 * s, col: look.shirt });
        b.push({ dx: dx + 14, dy: 11, l: 22, w: 6, z: z0 + 28 * s, h: 6, col: look.shirt }, { dx: dx + 14, dy: -11, l: 22, w: 6, z: z0 + 28 * s, h: 6, col: look.shirt });
        b.push({ dx, dy: 0, l: 17 * s, w: 17 * s, z: z0 + 36 * s, h: 17 * s, col: look.skin });
        if (look.hairStyle !== 3) b.push({ dx: dx - 1, dy: 0, l: 18 * s, w: 18 * s, z: z0 + 50 * s, h: 5 * s, col: look.hair });
        if (look.acc === 'shades') b.push({ dx: dx + 9 * s, dy: 0, l: 3, w: 15 * s, z: z0 + 45 * s, h: 4, col: '#111' });
        b.push(...hatBoxes(look.hat, dx, z0 + 53 * s, s));
        return b;
    }
    b.push({ dx: dx + sw, dy: 5 * s, l: 10 * s, w: 9 * s, z: 5, h: legH - 5, col: look.pants }, { dx: dx - sw, dy: -5 * s, l: 10 * s, w: 9 * s, z: 5, h: legH - 5, col: look.pants });
    b.push({ dx: dx + sw + 2, dy: 5 * s, l: 14 * s, w: 10 * s, z: 0, h: 5, col: look.shoes }, { dx: dx - sw + 2, dy: -5 * s, l: 14 * s, w: 10 * s, z: 0, h: 5, col: look.shoes });
    b.push({ dx, dy: 0, l: 14 * s, w: 24 * s, z: legH, h: 26 * s, col: look.shirt });
    const of = look.outfit;
    if (of === 'kurta' || of === 'sherwani') { b.push({ dx, dy: 0, l: 15 * s, w: 25 * s, z: legH - 13 * s, h: 14 * s, col: look.shirt }); if (of === 'sherwani') b.push({ dx: dx + 7.6 * s, dy: 0, l: 1.5, w: 3, z: legH - 12 * s, h: 38 * s, col: '#ffd23f' }); }
    if (of === 'salwar') b.push({ dx, dy: 0, l: 16 * s, w: 26 * s, z: legH - 10 * s, h: 11 * s, col: look.shirt });
    if (of === 'lehenga' || of === 'sari') { b.push({ dx, dy: 0, l: 26 * s, w: 34 * s, z: 2, h: legH - 2 * s, col: of === 'sari' ? look.shirt : '#d9486a' }, { dx, dy: 0, l: 27 * s, w: 35 * s, z: 2, h: 4 * s, col: '#ffd23f' }); if (of === 'sari') b.push({ dx: dx - 1, dy: 8 * s, l: 16 * s, w: 7 * s, z: legH + 4, h: 24 * s, col: '#ff9f1c' }); }
    b.push({ dx: dx - sw * 0.8, dy: 15 * s, l: 8 * s, w: 7 * s, z: legH + 4, h: 22 * s, col: look.shirt }, { dx: dx + sw * 0.8, dy: -15 * s, l: 8 * s, w: 7 * s, z: legH + 4, h: 22 * s, col: look.shirt });
    const hz = legH + 26 * s;
    b.push({ dx, dy: 0, l: 18 * s, w: 18 * s, z: hz, h: 18 * s, col: look.skin });
    if (look.hairStyle !== 3) b.push({ dx: dx - 1, dy: 0, l: 19 * s, w: 19 * s, z: hz + 14 * s, h: 5 * s, col: look.hair });
    if (look.hairStyle === 2) b.push({ dx: dx - 8 * s, dy: 0, l: 4 * s, w: 19 * s, z: hz - 6 * s, h: 20 * s, col: look.hair });
    if (look.acc === 'dupatta') b.push({ dx, dy: 0, l: 20 * s, w: 21 * s, z: hz - 4 * s, h: 5 * s, col: '#ff6b8b' }, { dx: dx - 10 * s, dy: 7 * s, l: 3 * s, w: 9 * s, z: legH - 6 * s, h: 30 * s, col: '#ff6b8b' });
    if (look.acc === 'jootis') b.push({ dx: dx + sw + 4, dy: 5 * s, l: 18 * s, w: 11 * s, z: 0, h: 6, col: '#e0a93a' }, { dx: dx - sw + 4, dy: -5 * s, l: 18 * s, w: 11 * s, z: 0, h: 6, col: '#e0a93a' });
    if (look.acc === 'shades') b.push({ dx: dx + 9.5 * s, dy: 0, l: 3, w: 16 * s, z: hz + 9 * s, h: 4, col: '#111' });
    b.push(...hatBoxes(look.hat, dx, hz + 18 * s, s));
    if (look.gift) b.push({ dx: dx + 8, dy: 17 * s, l: 10, w: 10, z: legH + 2, h: 10, col: '#ff6b8b' });
    return b;
}
function planeBoxes(color: string): Box[] {
    return [{ dx: 0, dy: 0, l: 90, w: 20, z: 12, h: 18, col: color }, { dx: 50, dy: 0, l: 14, w: 16, z: 13, h: 14, col: '#f4f4f4' }, { dx: 6, dy: 0, l: 26, w: 140, z: 22, h: 4, col: '#ffd23f' }, { dx: -46, dy: 0, l: 14, w: 3, z: 28, h: 26, col: '#d9486a' }, { dx: -46, dy: 0, l: 12, w: 46, z: 30, h: 3, col: '#ffd23f' }, { dx: 14, dy: 0, l: 22, w: 14, z: 30, h: 8, col: '#bfe6ff' }, { dx: 58, dy: 0, l: 3, w: 40, z: 14, h: 3, col: '#333' }, { dx: 20, dy: 18, l: 10, w: 5, z: 0, h: 12, col: '#222' }, { dx: 20, dy: -18, l: 10, w: 5, z: 0, h: 12, col: '#222' }];
}
function vehicleBoxes(def: CarDef, color: string, custom: Custom, look: Look, braking: boolean, t: number): Box[] {
    const wc = custom.wheels;
    const wheel = (x: number, y: number, l = 20, w = 9, h = 16): Box => ({ dx: x, dy: y, l, w, z: 0, h, col: wc });
    const tail = (dx: number, w: number): Box => ({ dx, dy: 0, l: 4, w, z: 12, h: 6, col: braking ? '#ff2d2d' : '#b3263a' });
    const head = (dx: number, w: number): Box => ({ dx, dy: 0, l: 4, w, z: 12, h: 6, col: '#fff3a6' });
    let b: Box[];
    switch (def.shape) {
        case 'hatch': b = [wheel(-26, 20, 18, 8, 15), wheel(-26, -20, 18, 8, 15), wheel(26, 20, 18, 8, 15), wheel(26, -20, 18, 8, 15), { dx: 0, dy: 0, l: 80, w: 38, z: 8, h: 18, col: color }, { dx: -4, dy: 0, l: 58, w: 34, z: 26, h: 18, col: '#bfe6ff', top: color }, tail(-40, 30), head(40, 30)]; break;
        case 'classic': b = [wheel(-32, 22, 20, 9, 16), wheel(-32, -22, 20, 9, 16), wheel(32, 22, 20, 9, 16), wheel(32, -22, 20, 9, 16), { dx: 0, dy: 0, l: 104, w: 46, z: 8, h: 20, col: color }, { dx: -2, dy: 0, l: 60, w: 38, z: 28, h: 15, col: '#bfe6ff', top: color }, { dx: 52, dy: 0, l: 3, w: 30, z: 14, h: 8, col: '#cfd6dc' }, tail(-52, 38), head(52, 38)]; break;
        case 'swift': b = [wheel(-28, 21, 19, 9, 16), wheel(-28, -21, 19, 9, 16), wheel(28, 21, 19, 9, 16), wheel(28, -21, 19, 9, 16), { dx: 0, dy: 0, l: 86, w: 40, z: 8, h: 16, col: color }, { dx: 24, dy: 0, l: 32, w: 38, z: 22, h: 6, col: color }, { dx: -8, dy: 0, l: 50, w: 34, z: 24, h: 15, col: '#bfe6ff', top: color }, tail(-43, 32), head(43, 32)]; break;
        case 'mpv': b = [wheel(-34, 22, 20, 9, 16), wheel(-34, -22, 20, 9, 16), wheel(34, 22, 20, 9, 16), wheel(34, -22, 20, 9, 16), { dx: 0, dy: 0, l: 112, w: 44, z: 8, h: 20, col: color }, { dx: -8, dy: 0, l: 80, w: 40, z: 28, h: 20, col: '#bfe6ff', top: color }, { dx: 50, dy: 0, l: 3, w: 36, z: 22, h: 6, col: '#e8edf0' }, tail(-56, 38), head(56, 38)]; break;
        case 'suv': b = [wheel(-30, 24, 24, 10, 22), wheel(-30, -24, 24, 10, 22), wheel(30, 24, 24, 10, 22), wheel(30, -24, 24, 10, 22), { dx: 0, dy: 0, l: 92, w: 46, z: 12, h: 20, col: color }, { dx: -8, dy: 0, l: 60, w: 44, z: 32, h: 18, col: '#9fd0ee', top: color }, { dx: -48, dy: 0, l: 8, w: 16, z: 14, h: 18, col: '#222' }, { dx: 46, dy: 0, l: 3, w: 40, z: 22, h: 4, col: '#222' }, tail(-47, 40), head(47, 40)]; break;
        case 'auto': b = [wheel(30, 0, 18, 8, 15), wheel(-26, 22, 18, 8, 15), wheel(-26, -22, 18, 8, 15), { dx: -4, dy: 0, l: 66, w: 40, z: 8, h: 18, col: '#2e9e57' }, { dx: -8, dy: 0, l: 52, w: 40, z: 26, h: 20, col: '#ffd23f', top: '#3a3a3a' }, { dx: 26, dy: 0, l: 12, w: 26, z: 8, h: 26, col: '#ffd23f' }, { dx: 30, dy: 0, l: 3, w: 18, z: 16, h: 6, col: '#fff3a6' }, tail(-38, 22)]; break;
        case 'tesla': b = [wheel(-32, 22), wheel(-32, -22), wheel(32, 22), wheel(32, -22), { dx: 0, dy: 0, l: 108, w: 44, z: 8, h: 17, col: color }, { dx: -4, dy: 0, l: 66, w: 38, z: 25, h: 14, col: '#bfe6ff', top: color }, tail(-54, 38), head(54, 38)]; break;
        case 'cyber': b = [wheel(-36, 25, 24, 10, 20), wheel(-36, -25, 24, 10, 20), wheel(36, 25, 24, 10, 20), wheel(36, -25, 24, 10, 20),
            { dx: 0, dy: 0, l: 124, w: 52, z: 10, h: 18, col: color }, { dx: 30, dy: 0, l: 46, w: 48, z: 28, h: 12, col: color }, { dx: -2, dy: 0, l: 46, w: 48, z: 28, h: 22, col: '#9fd0ee', top: color }, { dx: -40, dy: 0, l: 44, w: 50, z: 28, h: 14, col: color },
            { dx: 60, dy: 0, l: 3, w: 50, z: 26, h: 3, col: '#ffffff' }, tail(-62, 50)]; break;
        case 'super': b = [wheel(-34, 25, 22, 10, 17), wheel(-34, -25, 22, 10, 17), wheel(34, 25, 22, 10, 17), wheel(34, -25, 22, 10, 17), { dx: 0, dy: 0, l: 114, w: 50, z: 6, h: 14, col: color }, { dx: 6, dy: 0, l: 36, w: 36, z: 20, h: 11, col: '#bfe6ff', top: color }, tail(-57, 40), head(57, 40)]; break;
        case 'f1': b = [wheel(-36, 31, 24, 13, 20), wheel(-36, -31, 24, 13, 20), wheel(38, 29, 22, 11, 18), wheel(38, -29, 22, 11, 18), { dx: 0, dy: 0, l: 96, w: 26, z: 8, h: 12, col: color }, { dx: 50, dy: 0, l: 40, w: 12, z: 8, h: 8, col: color }, { dx: 68, dy: 0, l: 8, w: 62, z: 6, h: 4, col: '#222' }, { dx: -56, dy: 0, l: 10, w: 50, z: 22, h: 16, col: '#222' }, { dx: -8, dy: 0, l: 14, w: 14, z: 20, h: 13, col: look.shirt }]; break;
        case 'police': b = [wheel(-30, 21), wheel(-30, -21), wheel(30, 21), wheel(30, -21), { dx: 0, dy: 0, l: 100, w: 44, z: 8, h: 20, col: '#22262e' }, { dx: 0, dy: 0, l: 46, w: 45, z: 12, h: 12, col: '#f4f4f4' }, { dx: -4, dy: 0, l: 46, w: 36, z: 28, h: 16, col: '#bfe6ff', top: '#f4f4f4' },
            { dx: -4, dy: 12, l: 12, w: 12, z: 44, h: 6, col: Math.floor(t * 6) % 2 ? '#ff2d2d' : '#7a1a1a' }, { dx: -4, dy: -12, l: 12, w: 12, z: 44, h: 6, col: Math.floor(t * 6) % 2 ? '#2d6bff' : '#ffffff' }, tail(-50, 34), head(50, 34)]; break;
        case 'bicycle': b = [{ dx: 28, dy: 0, l: 34, w: 4, z: 0, h: 30, col: '#222' }, { dx: -28, dy: 0, l: 34, w: 4, z: 0, h: 30, col: '#222' }, { dx: 0, dy: 0, l: 56, w: 4, z: 14, h: 5, col: color }, { dx: 24, dy: 0, l: 4, w: 4, z: 14, h: 22, col: color }, { dx: 24, dy: 0, l: 4, w: 24, z: 34, h: 3, col: '#444' }, { dx: -10, dy: 0, l: 14, w: 8, z: 30, h: 4, col: '#333' }, ...personBoxes(look, t * 6, true, -10, 26, 0)]; break;
        case 'moto': b = [{ dx: 30, dy: 0, l: 34, w: 8, z: 0, h: 30, col: '#222' }, { dx: -30, dy: 0, l: 34, w: 8, z: 0, h: 30, col: '#222' }, { dx: 0, dy: 0, l: 66, w: 14, z: 14, h: 16, col: color }, { dx: 26, dy: 0, l: 6, w: 30, z: 36, h: 4, col: '#444' }, tail(-33, 12), head(33, 12), ...personBoxes(look, 0, true, -8, 28, 0)]; break;
        default: b = [wheel(-30, 21), wheel(-30, -21), wheel(30, 21), wheel(30, -21), { dx: 0, dy: 0, l: 96, w: 42, z: 8, h: 22, col: color }, { dx: -6, dy: 0, l: 46, w: 36, z: 30, h: 17, col: '#bfe6ff', top: color }, tail(-48, 34), head(48, 34)];
    }
    if (def.shape !== 'bicycle' && def.shape !== 'moto' && def.shape !== 'police') {
        const body = b.find(p => p.col === color && p.w > 20);
        if (custom.stripe && body && def.shape !== 'f1') b.push({ dx: 0, dy: 0, l: body.l - 4, w: 9, z: body.z + body.h + 0.2, h: 0.6, col: custom.stripe }, { dx: -4, dy: 0, l: 40, w: 9, z: 40, h: 0.6, col: custom.stripe });
        if (custom.spoiler && def.shape !== 'f1') b.push({ dx: -48, dy: 15, l: 4, w: 4, z: 24, h: 10, col: '#222' }, { dx: -48, dy: -15, l: 4, w: 4, z: 24, h: 10, col: '#222' }, { dx: -50, dy: 0, l: 12, w: 50, z: 34, h: 3, col: custom.stripe || '#222' });
        if (custom.roof && def.shape !== 'cyber') { const r = b.find(p => p.top === color); if (r) r.top = custom.roof; }
    }
    return b;
}

// ---------- game ----------
type Npc = { from: number; to: number; t: number; v: number; a: number; color: string; len: number; sneaky: boolean; x: number; y: number };
export function startGame(canvas: HTMLCanvasElement, input: Input, opts: Opts): GameHandle {
    const c = canvas.getContext('2d')!;
    let raf = 0, last = performance.now(), running = true, t = 0, paused = false;
    const startE = adj[CLEAR_SPAWN][0], so = ea[startE] === CLEAR_SPAWN ? eb[startE] : ea[startE];
    const SXS = nx[CLEAR_SPAWN], SYS = ny[CLEAR_SPAWN];
    const veh = { x: SXS, y: SYS, a: Math.atan2(ny[so] - SYS, nx[so] - SXS), v: 0 };
    const walker = { x: SXS, y: SYS, a: veh.a, phase: 0, v: 0 };
    let walking = false, camA = veh.a, bump = 0, honkT = 0, msg = '', msgT = 0, banner = '', bannerT = 0, grass = false;
    let job: Job | null = null, leg = 0, jobT0 = 0, chaseMode = false, chaseT = 0;
    let routePts: number[] = [], routeT = 0, wayNext: { x: number; y: number } | null = null, visitT = 0;
    const acc = { driven: 0, walked: 0, biked: 0 };
    const visited = new Set<string>(), tried = new Set<string>();
    const me = () => (walking ? walker : veh);
    let wantFly = false, wantTour = false, tour: { x: number; y: number }[] | null = null;
    let autoAvoid = 0, autoTight = 0, autoIdx = 0, autoUT = 0, stuckT = 0, revT = 0, autoStucks = 0, autoWhy = ''; let jobBumps = 0, auto = false, autoGas = false, autoBrk = false;
    let flying = false, pv = 0, alt = 0, flyT = 0;
    let zoff = 0, zv = 0, vz = 0, airT = 0, driftT = 0;
    const ramps: { x: number; y: number; a: number }[] = [];
    for (let i = 0; i < 10; i++) { const n = Math.floor(Math.random() * nx.length); ramps.push({ x: nx[n] + 140, y: ny[n] + 60, a: Math.random() * 6.28 }); }
    const say = (s: string) => { msg = s; msgT = 2.4; };
    const conf: { x: number; y: number; vx: number; vy: number; c: string }[] = [], pet = { x: SXS - 150, y: SYS };
    const burst = () => { for (let i = 0; i < 46; i++) conf.push({ x: 0.15 + Math.random() * 0.7, y: -0.05 - Math.random() * 0.1, vx: (Math.random() - 0.5) * 0.3, vy: 0.3 + Math.random() * 0.5, c: pick(['#ffd23f', '#ff6b8b', '#38d6a7', '#6bb6ff', '#b388ff']) }); };
    const ev = (e: GameEvent) => { if (e.type === 'earn' && e.coins >= 10) { burst(); setTimeout(() => { beep(660, 0.12, 'sine', 0.1); beep(990, 0.2, 'sine', 0.1); }, 60); } opts.onEvent(e); };
    let honkI = 0;

    const npcs: Npc[] = [];
    let dest: { x: number; y: number; label: string } | null = null;
    let qual = 1, RS = 1, slowN = 0, fastN = 0, steerS = 0, yawRate = 0, skyGrad: CanvasGradient | null = null, skyKey = ''; const tune = { steer: 1, cam: 1, q: 'auto', wx: 'sun', night: false, music: true, mode: 'chase', haze: 0, wind: 0 }; const STARS = Array.from({ length: 50 }, () => [Math.random(), Math.random() * 0.3, Math.random()]);
    type Ped = { e: number; t: number; dir: number; side: number; x: number; y: number; a: number; phase: number; sp: number; look: Look };
    const peds: Ped[] = [];
    const SK = ['#ffe0c2', '#f1c27d', '#d29a66', '#a96b3e', '#6b4226'], HC = ['#2b1d12', '#6b3f1d', '#e0b04a', '#d9482b', '#3a86ff', '#b388ff'], CC = ['#ff5d73', '#3a86ff', '#ffbe0b', '#2ec27e', '#9b5de5', '#ff8a3d', '#ffffff'], PC = ['#2b4a8a', '#23303d', '#6b4a2b', '#cfd6df'];
    function pedPlace(p: Ped) {
        const e = p.e, ax = nx[ea[e]], ay = ny[ea[e]], bx = nx[eb[e]], by = ny[eb[e]], L = Math.max(1, elen[e]), ux = (bx - ax) / L, uy = (by - ay) / L, off = (WID[ec[e]] / 2 + 30) * p.side;
        p.x = ax + (bx - ax) * p.t - uy * off; p.y = ay + (by - ay) * p.t + ux * off; p.a = Math.atan2(uy * p.dir, ux * p.dir);
    }
    function nextTurn(px: number, py: number): { dir: number; dist: number } | null {
        const n = routePts.length / 2; if (n < 3) return null;
        let bi = 0, bd = 1e12; for (let i = 0; i < n; i++) { const d = Math.hypot(routePts[i * 2] - px, routePts[i * 2 + 1] - py); if (d < bd) { bd = d; bi = i; } }
        let dist = bd, prev = bi, hd: number | null = null;
        for (let i = bi + 1; i < n; i++) {
            const ax = routePts[prev * 2], ay = routePts[prev * 2 + 1], bx = routePts[i * 2], by = routePts[i * 2 + 1], L = Math.hypot(bx - ax, by - ay); if (L < 25) continue;
            const h = Math.atan2(by - ay, bx - ax);
            if (hd != null) { let dh = h - hd; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); if (Math.abs(dh) > 0.6) return { dir: dh > 0 ? 1 : -1, dist }; }
            hd = h; dist += L; prev = i; if (dist > 9000) break;
        }
        return null;
    }
    function updatePeds(dt: number) {
        const q = me();
        let tries = 0;
        while (peds.length < 22 && tries++ < 2) {
            const es = edgesNear(q.x, q.y, 1700).filter(e => elen[e] > 120 && Math.hypot(nx[ea[e]] - q.x, ny[ea[e]] - q.y) > 350); if (!es.length) break;
            const e = pick(es), p: Ped = { e, t: Math.random(), dir: Math.random() < 0.5 ? 1 : -1, side: Math.random() < 0.5 ? 1 : -1, x: 0, y: 0, a: 0, phase: Math.random() * 6, sp: rnd(45, 85), look: { skin: pick(SK), hair: pick(HC), hairStyle: Math.floor(rnd(0, 4)), shirt: pick(CC), pants: pick(PC), shoes: '#23303d', hat: Math.random() < 0.18 ? pick(['pagdi', 'topi']) : '', acc: Math.random() < 0.3 ? 'dupatta' : '', gift: '', outfit: pick(['', 'kurta', 'kurta', 'salwar', 'sari', 'lehenga', 'sherwani']), build: rnd(0.85, 1.1) } };
            pedPlace(p); peds.push(p);
        }
        for (let i = peds.length - 1; i >= 0; i--) {
            const p = peds[i]; p.t += p.dir * p.sp * dt / Math.max(1, elen[p.e]); p.phase += dt * 8;
            if (p.t > 1 || p.t < 0) { const node = p.t > 1 ? eb[p.e] : ea[p.e], opts2 = adj[node].filter(e => e !== p.e); if (!opts2.length) { p.dir = -p.dir; p.t = Math.max(0, Math.min(1, p.t)); } else { const ne = pick(opts2); p.e = ne; if (ea[ne] === node) { p.t = 0; p.dir = 1; } else { p.t = 1; p.dir = -1; } } }
            pedPlace(p);
            if (Math.hypot(p.x - q.x, p.y - q.y) > 2300) peds.splice(i, 1);
        }
    }
    let sneaky: Npc | null = null;
    const NPC_COLORS = ['#f6a5b8', '#9bd4f5', '#f9d56e', '#b9e3a0', '#d3b4f0', '#ffb98a', '#f5f5f5'];
    function npcPos(n: Npc) {
        const dx = nx[n.to] - nx[n.from], dy = ny[n.to] - ny[n.from], l = Math.hypot(dx, dy) || 1, lane = n.sneaky ? 26 : 30;
        n.x = nx[n.from] + dx * n.t + (dy / l) * lane; n.y = ny[n.from] + dy * n.t - (dx / l) * lane;
    }
    function spawnNpc(n?: Npc, sn = false): Npc {
        const p = me();
        const cand = edgesNear(p.x, p.y, 2200).filter(e => { const s = segDist(p.x, p.y, e).d; return s > (sn ? 900 : 700) && s < 2200; });
        const e = cand.length ? pick(cand) : adj[SPAWN_NODE][0];
        const fwd = Math.random() < 0.5, o: Npc = n || ({} as Npc);
        Object.assign(o, { from: fwd ? ea[e] : eb[e], to: fwd ? eb[e] : ea[e], t: Math.random() * 0.8, v: 0, a: 0, color: sn ? '#ffd23f' : pick(NPC_COLORS), len: rnd(84, 104), sneaky: sn, x: 0, y: 0 });
        npcPos(o); o.a = Math.atan2(ny[o.to] - ny[o.from], nx[o.to] - nx[o.from]);
        return o;
    }
    for (let i = 0; i < 12; i++) npcs.push(spawnNpc());

    const starsL: { x: number; y: number }[] = [];
    const seedStar = () => {
        const p = me(), cand = edgesNear(p.x, p.y, 1800);
        if (!cand.length) return;
        const e = pick(cand), tt = Math.random();
        starsL.push({ x: nx[ea[e]] + (nx[eb[e]] - nx[ea[e]]) * tt, y: ny[ea[e]] + (ny[eb[e]] - ny[ea[e]]) * tt });
    };
    for (let i = 0; i < 18; i++) seedStar();
    const parts: { x: number; y: number; z: number; vx: number; vy: number; vz: number; l: number; c: string }[] = [];
    const confetti = (x: number, y: number) => { for (let i = 0; i < 46; i++) { const a = rnd(0, 6.28), s = rnd(60, 260); parts.push({ x, y, z: 30, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rnd(150, 420), l: 1.6, c: ['#ff6b8b', '#ffd23f', '#4cc9f0', '#7bd88f', '#b388ff'][i % 5] }); } };
    let actx: AudioContext | null = null;
    const beep = (f: number, d: number, type: OscillatorType = 'square', g = 0.08) => {
        if (!soundOn) return;
        try {
            actx = actx || new (window.AudioContext || (window as any).webkitAudioContext)(); if (actx.state !== 'running') void actx.resume();
            const o = actx.createOscillator(), gn = actx.createGain();
            o.type = type; o.frequency.value = f; gn.gain.value = g; o.connect(gn); gn.connect(actx.destination);
            o.start(); gn.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d); o.stop(actx.currentTime + d);
        } catch { /* sound is optional */ }
    };
    let eng: { o: OscillatorNode; g: GainNode; f: BiquadFilterNode } | null = null, rainG: GainNode | null = null, screechG: GainNode | null = null;
    const startAmbient = () => {
        if (!actx || eng) return;
        try {
            const o = actx.createOscillator(); o.type = 'sawtooth'; const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380; const gn = actx.createGain(); gn.gain.value = 0; o.connect(f); f.connect(gn); gn.connect(actx.destination); o.start(); eng = { o, g: gn, f };
            const buf = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
            const n = actx.createBufferSource(); n.buffer = buf; n.loop = true; const nf = actx.createBiquadFilter(); nf.type = 'highpass'; nf.frequency.value = 1500; const ng = actx.createGain(); ng.gain.value = 0; n.connect(nf); nf.connect(ng); ng.connect(actx.destination); n.start(); rainG = ng;
            const n2 = actx.createBufferSource(); n2.buffer = buf; n2.loop = true; const bf = actx.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 2400; bf.Q.value = 6; const sg = actx.createGain(); sg.gain.value = 0; n2.connect(bf); bf.connect(sg); sg.connect(actx.destination); n2.start(); screechG = sg;
            const scale = [523, 587, 659, 784, 880, 784, 659, 587]; let mi = 0;
            musicTimer = window.setInterval(() => { if (!tune.music || !soundOn || paused) return; beep(scale[mi % 8] * (mi % 16 < 8 ? 1 : 0.75), 0.35, 'triangle', 0.05); mi++; }, 420);
        } catch { /* sound is optional */ }
    };
    let musicTimer = 0;
    let sil: HTMLAudioElement | null = null, audErr = '';
    const unlock = () => { try {
        actx = actx || new (window.AudioContext || (window as any).webkitAudioContext)();
        if (actx.state !== 'running') void actx.resume().catch((e: any) => { audErr = String(e); });
        const b = actx.createBuffer(1, 1, 22050), src = actx.createBufferSource(); src.buffer = b; src.connect(actx.destination); src.start(0);
        if (!sil) { sil = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA='); sil.loop = true; sil.setAttribute('playsinline', ''); (sil as any).playsInline = true; sil.volume = 0.01; void sil.play().catch((e: any) => { audErr = 'silent track: ' + String(e); }); }
        startAmbient();
    } catch (e: any) { audErr = String(e); } };
    const soundTest = () => { try { unlock(); beep(660, 0.25, 'sine', 0.25); setTimeout(() => beep(880, 0.25, 'sine', 0.25), 280); return 'AudioContext: ' + (actx ? actx.state : 'none') + ' | sound ' + (soundOn ? 'on' : 'OFF') + ' | silent-track: ' + (sil ? (sil.paused ? 'paused' : 'playing') : 'none') + (audErr ? ' | error: ' + audErr : ' | no error'); } catch (e: any) { return 'error: ' + String(e); } };
    const tapSound = (e: Event) => { const el = e.target as HTMLElement | null; if (el && el.closest && el.closest('button')) beep(760, 0.05, 'sine', 0.05); };
    window.addEventListener('pointerdown', unlock, { passive: true }); window.addEventListener('touchend', unlock, { passive: true }); window.addEventListener('pointerup', unlock, { passive: true }); window.addEventListener('keydown', unlock); window.addEventListener('click', tapSound);
    const audioTick = () => {
        if (!actx || !eng) return; const now = actx.currentTime, sp = walking ? 0 : Math.abs(veh.v);
        eng.g.gain.setTargetAtTime(soundOn && !walking && !paused ? 0.03 + Math.min(0.05, sp / 9000) : 0, now, 0.08);
        eng.o.frequency.setTargetAtTime(flying ? 90 + sp * 0.35 : 45 + sp * 0.25, now, 0.1); eng.f.frequency.setTargetAtTime(flying ? 900 : 300 + sp * 1.2, now, 0.1);
        rainG?.gain.setTargetAtTime(soundOn && !paused && tune.wx === 'rain' ? 0.05 : 0, now, 0.3);
        screechG?.gain.setTargetAtTime(soundOn && !paused && driftT > 0.2 ? 0.05 : 0, now, 0.05);
    };
    const chime = (fs: number[]) => fs.forEach((f, k) => setTimeout(() => beep(f, 0.2, 'sine', 0.12), k * 110));

    // ----- jobs -----
    const legFromPoi = (p: Poi, emoji?: string): Leg => ({ x: p.x, y: p.y, label: p.name, emoji: emoji || p.emoji, node: p.node });
    const legFromPoint = (x: number, y: number, label: string, emoji: string): Leg => { const n = nearestNode(x, y); return { x: nx[n], y: ny[n], label, emoji, node: n }; };
    function genJobs(level: number): Job[] {
        const p = me(), out: Job[] = [];
        const near = POIS.filter(q => { const d = Math.hypot(q.x - p.x, q.y - p.y); return d > 500 && d < 7000; });
        const nearAny = () => (near.length ? pick(near) : pick(POIS));
        const far = (from: { x: number; y: number }, lo: number, hi: number) => { const l = POIS.filter(q => { const d = Math.hypot(q.x - from.x, q.y - from.y); return d > lo && d < hi; }); return l.length ? pick(l) : pick(POIS); };
        const reward = (d: number, mult = 1) => Math.round((25 + d / 90) * mult * (1 + level * 0.08));
        const xpf = (d: number, mult = 1) => Math.round((15 + d / 200) * mult);
        const food = POIS.filter(q => q.k === 'F' || q.k === 'K' || q.k === 'M');
        const mk = (type: string, title: string, emoji: string, legs: Leg[], minLevel: number, mult = 1, foot = false, blurb = ''): Job => {
            let d = 0; for (let i = 0; i < legs.length; i++) { const a = i ? legs[i - 1] : { x: p.x, y: p.y }; d += Math.hypot(legs[i].x - a.x, legs[i].y - a.y); }
            return { id: type + Math.random().toString(36).slice(2, 7), type, title, emoji, legs, reward: reward(d, mult), xp: xpf(d, mult), minLevel, par: Math.round(d / 220 + 25), foot, blurb: blurb || `${Math.round(d / 6)} m of driving` };
        };
        const templates: (() => Job)[] = [
            () => { const a = food.length ? pick(food) : pick(POIS), b = far(a, 800, 4500); return mk('pizza', `Pizza from ${a.name}`, '🍕', [legFromPoi(a, '🍕'), legFromPoi(b, '🏠')], 1); },
            () => { const a = nearAny(), b = far(a, 800, 5000); return mk('parcel', `Parcel to ${b.name}`, '📦', [legFromPoi(a, '📦'), legFromPoi(b, '📬')], 1); },
            () => { const a = pick(POIS.filter(q => q.k === 'M' || q.k === 'K').concat(POIS.slice(0, 3))), b = pick(VILLAS); return mk('grocery', `Groceries for ${b.name}`, '🛒', [legFromPoi(a, '🛒'), legFromPoint(b.x, b.y, b.name, '🏠')], 1); },
            () => { const a = nearAny(), b = far(a, 600, 3500); return mk('balloon', `Balloons for ${b.name}`, '🎈', [legFromPoi(a, '🎈'), legFromPoi(b, '🎉')], 1); },
            () => { const px2 = p.x + rnd(-1500, 1500), py2 = p.y + rnd(-1500, 1500), who = pick(['Little Tara', 'Grandpa Joe', 'Mr Banana', 'Tiny Tim', 'Auntie Mango']), b = far({ x: px2, y: py2 }, 1500, 5500); return mk('taxi', `Taxi for ${who}`, '🚕', [legFromPoint(px2, py2, `${who} is waiting`, '🧒'), legFromPoi(b, '🏁')], 2, 1.2); },
            () => { const rs = POIS.find(q => /Railway/.test(q.name)); if (!rs) return mk('taxi', 'Taxi fare', '🚕', [legFromPoint(p.x + 300, p.y, 'Passenger', '🧒'), legFromPoint(p.x + 1800, p.y, 'Drop-off', '🏁')], 1, 1.2); const b = far(rs, 800, 6500); return mk('taxi', `Taxi: ${rs.name} to ${b.name}`, '🚕', [legFromPoi(rs, '🧳'), legFromPoi(b, '🏁')], 1, 1.2, false, 'Made-up town-style places. Smooth ride = tip!'); },
            () => { const rs = POIS.find(q => /Medical College/.test(q.name)), a = nearAny(); if (!rs) return mk('taxi', 'Rickshaw fare', '🛺', [legFromPoint(p.x - 300, p.y, 'Passenger', '🧒'), legFromPoint(p.x - 1500, p.y + 500, 'Drop-off', '🏁')], 1, 1.1); return mk('taxi', `Rickshaw: ${a.name} to ${rs.name}`, '🛺', [legFromPoi(a, '🧒'), legFromPoi(rs, '🏁')], 1, 1.1, false, 'Smooth ride = tip!'); },
            () => { const a = pick(POIS.filter(q => q.k === 'F').concat(POIS.slice(0, 2))), b = far(a, 700, 3500); return mk('icecream', `Ice cream to ${b.name}`, '🍦', [legFromPoi(a, '🍦'), legFromPoi(b, '😋')], 2, 1.3, false, 'Be quick, it melts!'); },
            () => { const pts: Leg[] = []; let cur = { x: p.x, y: p.y }; for (let i = 0; i < 4; i++) { const ang = rnd(0, 6.28), d = rnd(500, 1000); const l = legFromPoint(cur.x + Math.cos(ang) * d, cur.y + Math.sin(ang) * d, `Checkpoint ${i + 1}`, '🏁'); pts.push(l); cur = { x: l.x, y: l.y }; } return mk('race', 'Checkpoint race', '🏎️', pts, 4, 1.6, false, 'Hit all four flags'); },
            () => { const a = nearAny(); return mk('letter', `Walk a letter to ${a.name}`, '✉️', [legFromPoint(p.x + rnd(-300, 300), p.y + rnd(-300, 300), 'Pick up the letter', '✉️'), legFromPoint(p.x + rnd(-900, 900), p.y + rnd(-900, 900), a.name, '📬')], 1, 1.1, true, 'Do this on foot or by bike'); },
            () => ({ id: 'chase' + Math.random().toString(36).slice(2, 6), type: 'chase', title: 'Catch the cheeky cake car', emoji: '🚓', legs: [], reward: 100 + level * 10, xp: 60, minLevel: 3, par: 90, foot: false, chase: true, blurb: 'Stay close to it. A friendly catch, no crashing!' }),
        ];
        for (const f of templates.slice().sort(() => Math.random() - 0.5)) { const j = f(); if (j.legs.every(l => Number.isFinite(l.x))) out.push(j); if (out.length >= 9) break; }
        return out.sort((a, b) => a.minLevel - b.minLevel);
    }
    function currentTarget(): { x: number; y: number } | null {
        if (chaseMode && sneaky) return { x: sneaky.x, y: sneaky.y };
        if (job && job.legs[leg]) return job.legs[leg];
        if (dest) return dest;
        return null;
    }
    function startRoute() {
        const tgt = currentTarget(); if (!tgt) { routePts = []; wayNext = null; return; }
        const p = me(), path = route(nearestNode(p.x, p.y), nearestNode(tgt.x, tgt.y));
        routePts = []; path.forEach(n => routePts.push(nx[n], ny[n])); routePts.push(tgt.x, tgt.y); autoIdx = 0;
        wayNext = null;
        for (let i = 0; i < routePts.length; i += 2) if (Math.hypot(routePts[i] - p.x, routePts[i + 1] - p.y) > 160) { wayNext = { x: routePts[i], y: routePts[i + 1] }; break; }
    }
    function startPlane() { flying = true; pv = 0; alt = 0; flyT = 0; veh.x = AIR.x - 600; veh.y = AIR.y; veh.a = 0; camA = 0; auto = false; if (wantTour) { tour = POIS.slice().sort(() => Math.random() - 0.5).slice(0, 5).map(q => ({ x: q.x, y: q.y })); pv = 200; alt = 1; flyT = 0.1; say('Sightseeing flight! Touch the controls to fly yourself'); } else say('Plane ready! Hold GO to take off'); wantFly = false; wantTour = false; }
    function dropSneaky() { if (sneaky) { const i = npcs.indexOf(sneaky); if (i >= 0) npcs.splice(i, 1); sneaky = null; } }
    function accept(j: Job) {
        dropSneaky(); job = j; leg = 0; jobT0 = t; chaseMode = false; chaseT = 0;
        if (j.chase) { chaseMode = true; sneaky = spawnNpc(undefined, true); npcs.push(sneaky); say('Chase the cheeky cake car!'); }
        else say(`${j.emoji} ${j.legs[0].label}`);
        startRoute(); routeT = 2;
    }
    function cancelJob() { job = null; chaseMode = false; routePts = []; wayNext = null; dropSneaky(); }
    function finishJob(extra = '') {
        if (!job) return;
        const j = job, fast = t - jobT0 < j.par, tip = j.type === 'taxi' ? Math.max(0, 20 - jobBumps * 7) : 0, coins = Math.round(j.reward * (fast ? 1.5 : 1)) + tip; if (tip) extra = ` (fare + ${tip} tip for a smooth ride!)`;
        ev({ type: 'earn', coins, xp: j.xp, label: j.title }); ev({ type: 'stat', key: 'jobs', v: 1 }); ev({ type: 'stat', key: j.type, v: 1 });
        say(`${fast ? 'Speedy! ' : ''}+${coins} coins${extra}`); chime(fast ? [660, 880, 1100, 1320] : [660, 880, 1100]);
        const p = me(); confetti(p.x, p.y); cancelJob();
    }
    function blockedAt(x: number, y: number, r: number) {
        const cx = Math.floor(x / GRID), cy = Math.floor(y / GRID);
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const h of housesIn(cx + i, cy + j)) if (Math.hypot(x - h.x, y - h.y) < h.s * 0.62 + r) return true;
        for (const v of VILLAS) if (Math.hypot(x - v.x, y - v.y) < 85 + r) return true;
        return false;
    }
    function bumpHouses(p: { x: number; y: number }, r: number) {
        const cx = Math.floor(p.x / GRID), cy = Math.floor(p.y / GRID); let hit = false;
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const h of housesIn(cx + i, cy + j)) {
            const d = Math.hypot(p.x - h.x, p.y - h.y), rr = h.s * 0.62 + r;
            if (d < rr) { const k = (rr - d) / (d || 1); p.x += (p.x - h.x) * k; p.y += (p.y - h.y) * k; hit = true; }
        }
        for (const v of VILLAS) { const d = Math.hypot(p.x - v.x, p.y - v.y), rr = 85 + r; if (d < rr) { const k = (rr - d) / (d || 1); p.x += (p.x - v.x) * k; p.y += (p.y - v.y) * k; hit = true; } }
        return hit;
    }

    function update(dt: number) {
        t += dt; audioTick();
        if (wantFly && !walking && !flying && Math.hypot(veh.x - AIR.x, veh.y - AIR.y) < 4200) startPlane();
        for (let i = conf.length - 1; i >= 0; i--) { const p = conf[i]; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > 1.1) conf.splice(i, 1); }
        if (!walking) { const q = me(); const tx = q.x + Math.cos(q.a) * 120 - Math.sin(q.a) * 110, ty = q.y + Math.sin(q.a) * 120 + Math.cos(q.a) * 110; pet.x += (tx - pet.x) * Math.min(1, dt * 3); pet.y += (ty - pet.y) * Math.min(1, dt * 3); } else { const q = walker; pet.x += (q.x + 80 - pet.x) * Math.min(1, dt * 3); pet.y += (q.y + 60 - pet.y) * Math.min(1, dt * 3); }
        const def = opts.getCar(); const ig = !!(input.gas || input.jgas), ib = !!(input.brake || input.jbrake);
        updatePeds(dt);
        if (!tried.has(def.id) && !walking) { tried.add(def.id); ev({ type: 'try', id: def.id }); }
        const steerRaw = input.tilt != null && Math.abs(input.tilt) > 0.12 ? Math.max(-1, Math.min(1, input.tilt * 1.4)) : (input.right ? 1 : 0) - (input.left ? 1 : 0);
        steerS += (Math.max(-1, Math.min(1, steerRaw * tune.steer)) - steerS) * Math.min(1, dt * 11); if (Math.abs(steerS) < 0.01) steerS = 0; let steerIn = steerS;
        if (auto) {
            const usr = ig || ib || input.left || input.right || Math.abs(input.tilt || 0) > 0.5;
            autoUT = usr ? autoUT + dt : 0;
            if (walking || flying) { auto = false; autoWhy = 'stopped: ' + (walking ? 'you got out' : 'plane mode'); say('Auto-drive stopped'); }
            else if (autoUT > 0.35) { auto = false; autoWhy = 'stopped: you touched the controls'; say('You are driving!'); }
            else {
                let tg: { x: number; y: number } | null = wayNext || dest;
                if (routePts.length >= 4) {
                    const np = routePts.length / 2; let bs = autoIdx, bd = 1e18, bt = 0;
                    for (let k = Math.max(0, autoIdx - 1); k < Math.min(np - 1, autoIdx + 6); k++) {
                        const ax = routePts[k * 2], ay = routePts[k * 2 + 1], bx = routePts[k * 2 + 2], by = routePts[k * 2 + 3], ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey || 1;
                        const tt = Math.max(0, Math.min(1, ((veh.x - ax) * ex + (veh.y - ay) * ey) / l2)), d = Math.hypot(ax + ex * tt - veh.x, ay + ey * tt - veh.y);
                        if (d < bd - 1) { bd = d; bs = k; bt = tt; }
                    }
                    autoIdx = bs; autoTight = Math.max(0, autoTight - dt);
                    let rem = (autoTight > 0 ? 70 : 130 + Math.abs(veh.v) * 0.35) + Math.min(bd, 200) * 0.5, k2 = bs, px = routePts[k2 * 2] + (routePts[k2 * 2 + 2] - routePts[k2 * 2]) * bt, py = routePts[k2 * 2 + 1] + (routePts[k2 * 2 + 3] - routePts[k2 * 2 + 1]) * bt;
                    while (k2 < np - 1) { const bx = routePts[k2 * 2 + 2], by = routePts[k2 * 2 + 3], sl = Math.hypot(bx - px, by - py); if (sl >= rem) { px += (bx - px) / sl * rem; py += (by - py) / sl * rem; rem = 0; break; } rem -= sl; px = bx; py = by; k2++; }
                    tg = { x: px, y: py };
                }
                if (!tg) { auto = false; autoWhy = 'finished: no more destination'; say('Auto-drive finished'); }
                else {
                    let df = Math.atan2(tg.y - veh.y, tg.x - veh.x) - veh.a; df = Math.atan2(Math.sin(df), Math.cos(df));
                    if (revT > 0) { revT -= dt; steerIn = df > 0 ? -1 : 1; autoGas = false; autoBrk = true; if (revT <= 0) { startRoute(); routeT = 2; stuckT = 0; } }
                    else {
                        steerIn = Math.max(-1, Math.min(1, df * 1.6)); { const pr = (da: number, dd: number) => blockedAt(veh.x + Math.cos(veh.a + da) * dd, veh.y + Math.sin(veh.a + da) * dd, 34); const near = pr(0, 70) || pr(0, 130); if (near) { const L = pr(-0.7, 90), R2 = pr(0.7, 90); steerIn = (L && !R2) ? 1 : (R2 && !L) ? -1 : (df > 0 ? 1 : -1); autoAvoid = 0.5; } else if (autoAvoid > 0) { autoAvoid -= dt; } } const adf = Math.abs(df); autoGas = veh.v < (adf < 0.5 ? 270 : adf < 0.9 ? 170 : 90); autoBrk = (adf > 1.1 && veh.v > 130) || (autoAvoid > 0 && veh.v > 150); if (autoAvoid > 0 && veh.v < 150) autoGas = true; 
                        if (Math.abs(veh.v) < 15) stuckT += dt; else stuckT = Math.max(0, stuckT - dt);
                        if (stuckT > 1.4) { stuckT = 0; revT = 1.1; autoStucks++; autoTight = 7; if (autoStucks >= 3 && routePts.length >= 4) { const np2 = routePts.length / 2; let kk = autoIdx; while (kk < np2 - 1 && Math.hypot(routePts[kk * 2] - veh.x, routePts[kk * 2 + 1] - veh.y) < 140) kk++; veh.x = routePts[kk * 2]; veh.y = routePts[kk * 2 + 1]; if (kk + 1 < np2) veh.a = Math.atan2(routePts[kk * 2 + 3] - veh.y, routePts[kk * 2 + 2] - veh.x); veh.v = 0; revT = 0; autoStucks = 0; autoWhy = 'shortcut: hopped past a blocked spot'; say('Whoosh! Shortcut past the blocked spot'); } else autoWhy = 'stuck, backing up and re-routing (' + autoStucks + ')'; if (autoStucks > 8) { auto = false; autoWhy = 'stopped: stuck too many times'; say('Auto-drive got stuck. You drive!'); } }
                    }
                    if (auto && !autoWhy.startsWith('stuck')) autoWhy = 'driving to ' + (dest ? dest.label : 'target');
                }
            }
        }
        const thr = ig && input.throttle != null ? Math.max(0.3, Math.min(1, input.throttle)) : 1;
        if (walking) {
            const sp = ig ? 140 * thr : ib ? -70 : 0;
            walker.a += steerIn * 2.6 * dt; walker.v = sp;
            walker.x += Math.cos(walker.a) * sp * dt; walker.y += Math.sin(walker.a) * sp * dt; if (sp) walker.phase += dt * 10;
            bumpHouses(walker, 16); acc.walked += Math.abs(sp) * dt;
        } else if (flying) {
            if (tour && (ig || ib || input.left || input.right || Math.abs(input.tilt || 0) > 0.12)) { tour = null; say('You are flying!'); }
            if (tour) {
                const tg = tour.length ? tour[0] : { x: AIR.x - 900, y: AIR.y }; let df = Math.atan2(tg.y - veh.y, tg.x - veh.x) - veh.a; df = Math.atan2(Math.sin(df), Math.cos(df));
                veh.a += Math.max(-1, Math.min(1, df * 1.5)) * 1.1 * dt;
                if (tour.length) { pv += (320 - pv) * Math.min(1, dt); alt += (420 - alt) * Math.min(1, dt * 0.6); if (Math.hypot(tg.x - veh.x, tg.y - veh.y) < 700) tour.shift(); }
                else { pv += (130 - pv) * Math.min(1, dt); alt -= 70 * dt; if (alt <= 0) { alt = 0; pv = Math.max(0, pv - 160 * dt); if (pv < 20) { tour = null; } } }
                veh.x += Math.cos(veh.a) * pv * dt; veh.y += Math.sin(veh.a) * pv * dt; veh.v = pv; if (alt > 8) flyT += dt; acc.driven += pv * dt * 0.5;
            } else {
            if (ig) pv += 260 * dt; else if (ib) pv -= 320 * dt; else pv -= 50 * dt; pv = Math.max(0, Math.min(720, pv));
            veh.a += steerIn * 1.3 * dt * Math.min(1, pv / 120);
            veh.x += Math.cos(veh.a) * pv * dt; veh.y += Math.sin(veh.a) * pv * dt; veh.v = pv;
            if (pv > 240 && !ib) alt += (pv - 200) * 0.35 * dt; else alt -= (ib ? 220 : 110) * dt;
            alt = Math.max(0, Math.min(600, alt)); if (alt > 8) flyT += dt;
            if (flyT > 0 && alt <= 0 && pv < 20 && !ig) { if (flyT > 6) { ev({ type: 'earn', coins: 15, xp: 3, label: 'flight' }); ev({ type: 'stat', key: 'flights', v: 1 }); } flying = false; flyT = 0; veh.v = 0; say('Landed safely! Welcome back.'); }
            acc.driven += pv * dt * 0.5;
            }
        } else {
            const rd = nearestRoad(veh.x, veh.y); grass = rd.d - rd.w / 2 > 25;
            const topS = def.top * thr * (grass ? (def.shape === 'bicycle' ? 0.8 : 0.55) : 1);
            // Weight: the engine pulls hardest from rest and fades as the car approaches its top
            // speed, the brakes bite harder the faster you are going, and coasting loses speed to
            // rolling resistance plus drag that grows with the square of speed. Before this the
            // throttle, brakes and coasting were all flat numbers, which is why it felt like a toy.
            const vAbs = Math.abs(veh.v);
            const pull = 1 - Math.min(1, vAbs / Math.max(1, topS));
            if (ig || (auto && autoGas)) veh.v += def.acc * dt * (0.4 + 0.6 * pull) * ((input as any).boost ? 1.5 : 1);
            else if (ib || (auto && autoBrk)) { const bf = (veh.v > 0 ? 430 : 210) + 260 * Math.min(1, vAbs / 320); const nv = veh.v - Math.sign(veh.v || 1) * bf * dt; veh.v = Math.sign(nv) === Math.sign(veh.v) || veh.v === 0 ? nv : 0; }
            else { const drag = 110 + 0.0012 * vAbs * vAbs; veh.v -= Math.sign(veh.v) * Math.min(vAbs, drag * dt); }
            if (veh.v > topS) veh.v -= (veh.v - topS) * Math.min(1, dt * 3);
            veh.v = Math.max(-150, veh.v);
            // Steering has inertia now: the yaw rate eases toward the target instead of snapping,
            // so a flick of the stick rolls the car into the turn rather than teleporting its nose.
            const sp = Math.min(1, Math.abs(veh.v) / 140);
            let targetYaw = steerIn * (2.5 / (1 + Math.abs(veh.v) / 600)) * sp * Math.sign(veh.v || 1);
            // A car has a tightest turn, so the yaw rate is capped at v / 120 (about three car
            // lengths). Below roughly 220 units per second that cap is what stops the car spinning
            // inside its own length on a full stick; above it the cap never binds.
            const yawCap = Math.abs(veh.v) / 120;
            if (targetYaw > yawCap) targetYaw = yawCap; else if (targetYaw < -yawCap) targetYaw = -yawCap;
            yawRate += (targetYaw - yawRate) * Math.min(1, dt * 7);
            if (Math.abs(yawRate) < 0.0004) yawRate = 0;
            veh.a += yawRate * dt;
            veh.x += Math.cos(veh.a) * veh.v * dt; veh.y += Math.sin(veh.a) * veh.v * dt;
            if (bumpHouses(veh, 30)) { if (Math.abs(veh.v) > 90) { bump = 0.5; jobBumps++; beep(120, 0.15, 'triangle', 0.1); say('Oops!'); } veh.v = -veh.v * 0.3; }
            if (zv <= 0 && vz <= 0 && veh.v > 160) for (const rp of ramps) if (Math.hypot(rp.x - veh.x, rp.y - veh.y) < 80) { vz = 260 + veh.v * 0.4; zv = 0.1; airT = 0; beep(520, 0.15, 'sine', 0.1); break; }
            if (zv > 0 || vz > 0) { zv += vz * dt; vz -= 650 * dt; airT += dt; if (zv <= 0) { zv = 0; vz = 0; if (airT > 0.35) { const pts = Math.round(airT * 100) + (airT > 1 ? 100 : 0); banner = (airT > 1 ? 'BIG FLIP! +' : 'JUMP! +') + pts; bannerT = 2; ev({ type: 'earn', coins: Math.round(pts / 10), xp: 1, label: 'stunt' }); ev({ type: 'stat', key: 'stunts', v: pts }); chime([523, 784]); } airT = 0; } }
            else if (Math.abs(steerIn) > 0.6 && veh.v > 260) driftT += dt;
            else { if (driftT > 0.8) { const pts = Math.round(driftT * 40); banner = 'DRIFT! +' + pts; bannerT = 2; ev({ type: 'earn', coins: Math.round(pts / 10), xp: 1, label: 'drift' }); ev({ type: 'stat', key: 'stunts', v: pts }); } driftT = 0; }
            const dist = Math.abs(veh.v) * dt;
            if (def.shape === 'bicycle') acc.biked += dist; else acc.driven += dist;
        }
        let da = me().a - camA; da = Math.atan2(Math.sin(da), Math.cos(da)); camA += da * Math.min(1, dt * 4);
        for (const k of ['driven', 'walked', 'biked'] as const) if (acc[k] > 300) { ev({ type: 'stat', key: k, v: acc[k] / 6 }); acc[k] = 0; }

        const pp = me();
        for (const n of npcs) {
            const fx2 = nx[n.to] - nx[n.from], fy2 = ny[n.to] - ny[n.from], L = Math.hypot(fx2, fy2) || 1, hx = fx2 / L, hy = fy2 / L;
            let blocked = false;
            if (!n.sneaky) {
                const others = [{ x: pp.x, y: pp.y }, ...npcs.filter(o => o !== n)];
                for (const o of others) { const dx = o.x - n.x, dy = o.y - n.y, f = dx * hx + dy * hy, s = Math.abs(dx * hy - dy * hx); if (f > 0 && f < 170 && s < 50) { blocked = true; break; } }
            }
            const goal = blocked ? 0 : n.sneaky ? 280 : 160;
            n.v += Math.sign(goal - n.v) * Math.min(Math.abs(goal - n.v), 260 * dt);
            n.t += n.v * dt / L;
            if (n.t >= 1) {
                const nbr = adj[n.to].map(e => (ea[e] === n.to ? eb[e] : ea[e])).filter(v => v !== n.from);
                const nxt = nbr.length ? pick(nbr) : n.from; n.from = n.to; n.to = nxt; n.t = 0;
            }
            npcPos(n);
            const ta = Math.atan2(fy2, fx2); let d2 = ta - n.a; d2 = Math.atan2(Math.sin(d2), Math.cos(d2)); n.a += d2 * Math.min(1, dt * 6);
            const dist = Math.hypot(n.x - pp.x, n.y - pp.y);
            if (dist > (n.sneaky ? 3200 : 2400)) spawnNpc(n, n.sneaky);
            if (!n.sneaky && !walking && !flying && dist < 62 && n.v > 5) { n.v = 0; if (Math.abs(veh.v) > 60) { veh.v *= 0.4; bump = 0.4; jobBumps++; beep(180, 0.12, 'triangle', 0.1); say('Bump! Sorry!'); } }
        }
        for (let i = starsL.length - 1; i >= 0; i--) {
            const s = starsL[i], d = Math.hypot(s.x - pp.x, s.y - pp.y);
            if (d < 60) { starsL.splice(i, 1); ev({ type: 'earn', coins: 5, xp: 1, label: 'star' }); ev({ type: 'stat', key: 'stars', v: 1 }); beep(880, 0.12, 'sine', 0.12); setTimeout(() => beep(1320, 0.14, 'sine', 0.1), 70); seedStar(); }
            else if (d > 2400) { starsL.splice(i, 1); seedStar(); }
        }
        visitT -= dt;
        if (visitT <= 0) { visitT = 0.6; for (const p of POIS) if (!visited.has(p.name) && Math.hypot(p.x - pp.x, p.y - pp.y) < 170) { visited.add(p.name); ev({ type: 'visit', name: p.name }); say(`${p.emoji} ${p.name}`); } }
        if (job) {
            const tgt = currentTarget();
            if (chaseMode && sneaky) {
                const d = Math.hypot(sneaky.x - pp.x, sneaky.y - pp.y), need = def.shape === 'police' ? 0.8 : 1.5;
                if (d < 130) chaseT += dt; else chaseT = Math.max(0, chaseT - dt * 0.5);
                if (chaseT >= need) { ev({ type: 'stat', key: 'caught', v: 1 }); finishJob(' for the catch!'); }
            } else if (tgt) {
                if (Math.hypot(tgt.x - pp.x, tgt.y - pp.y) < (walking ? 200 : 300)) {
                    if (job.foot && !walking && def.shape !== 'bicycle') { if (msgT <= 0) say('This job needs walking or a bike'); }
                    else if (leg + 1 < job.legs.length) { leg++; say(`${job.legs[leg].emoji} ${job.legs[leg].label}`); chime([520, 700]); startRoute(); routeT = 2; }
                    else finishJob();
                }
            }
            routeT -= dt; if (routeT <= 0 && job) { routeT = 6; startRoute(); }
        }
        if (!job && dest) {
            const pq = me();
            if (Math.hypot(dest.x - pq.x, dest.y - pq.y) < (walking ? 160 : 260)) { say('You arrived! ' + dest.label); chime([523, 659, 784]); dest = null; routePts = []; wayNext = null; }
            else { routeT -= dt; if (routeT <= 0) { routeT = 6; startRoute(); } }
        }
        for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 700 * dt; if (p.z < 0) { p.z = 0; p.vz = 0; p.vx *= 0.9; p.vy *= 0.9; } p.l -= dt; if (p.l <= 0) parts.splice(i, 1); }
        bump = Math.max(0, bump - dt); honkT = Math.max(0, honkT - dt); msgT = Math.max(0, msgT - dt); bannerT = Math.max(0, bannerT - dt);
    }

    // ---------- 3D drawing ----------
    let W = 0, H = 0, focal = 0, y0 = 0, cx = 0, cy = 0, cz = 0, fx = 1, fy = 0, PITCH = 0.3, sinP = Math.sin(0.3), cosP = Math.cos(0.3);
    const view = (x: number, y: number, z: number): [number, number, number] => {
        const dx = x - cx, dy = y - cy, dz = z - cz, h = dx * fx + dy * fy;
        return [dx * -fy + dy * fx, h * sinP + dz * cosP, h * cosP - dz * sinP];
    };
    const fog = (col: [number, number, number], d: number, shade = 1) => {
        const f = Math.max(0, Math.min(1, (d - 800) / 1700));
        return `rgb(${(col[0] * shade * (1 - f) + SKY[0] * f) | 0},${(col[1] * shade * (1 - f) + SKY[1] * f) | 0},${(col[2] * shade * (1 - f) + SKY[2] * f) | 0})`;
    };
    function poly(pts: number[][], fill: string, stroke?: string) {
        const v = pts.map(p => view(p[0], p[1], p[2]));
        const near = 20, out: number[][] = [];
        for (let i = 0; i < v.length; i++) {
            const a = v[i], b = v[(i + 1) % v.length], ina = a[2] >= near, inb = b[2] >= near;
            if (ina) out.push(a);
            if (ina !== inb) { const k = (near - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, near]); }
        }
        if (out.length < 3) return;
        c.beginPath();
        out.forEach((p, i) => { const sx = W / 2 + focal * p[0] / p[2], sy = y0 - focal * p[1] / p[2]; i ? c.lineTo(sx, sy) : c.moveTo(sx, sy); });
        c.closePath(); c.fillStyle = fill; c.fill();
        if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); }
    }
    const depthOf = (x: number, y: number) => view(x, y, 0)[2] / cosP;
    function box(bx: number, by: number, z0: number, l: number, w: number, h: number, ang: number, col: string, topCol?: string, soft = true) {
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const cs: number[][] = [[l / 2, w / 2], [l / 2, -w / 2], [-l / 2, -w / 2], [-l / 2, w / 2]].map(([px, py]) => [bx + px * ca - py * sa, by + px * sa + py * ca]);
        const base = rgb(col), dd = depthOf(bx, by);
        for (let i = 0; i < 4; i++) {
            const a = cs[i], b = cs[(i + 1) % 4], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
            let nxn = b[1] - a[1], nyn = -(b[0] - a[0]); const nl = Math.hypot(nxn, nyn) || 1; nxn /= nl; nyn /= nl;
            if ((mx - bx) * nxn + (my - by) * nyn < 0) { nxn = -nxn; nyn = -nyn; }
            if ((cx - mx) * nxn + (cy - my) * nyn <= 0) continue;
            const sh = 0.68 + 0.38 * Math.max(0, nxn * -0.5 + nyn * -0.7);
            poly([[a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z0 + h], [a[0], a[1], z0 + h]], fog(base, dd, Math.min(1.05, sh)), soft ? 'rgba(0,0,0,.13)' : undefined);
        }
        if (cz > z0 + h) poly(cs.map(p => [p[0], p[1], z0 + h]), fog(rgb(topCol || col), dd, 1.08), soft ? 'rgba(0,0,0,.13)' : undefined);
    }
    function drawBoxes(x: number, y: number, ang: number, list: Box[]) {
        const ca = Math.cos(ang), sa = Math.sin(ang);
        list.forEach(p => box(x + p.dx * ca - p.dy * sa, y + p.dx * sa + p.dy * ca, p.z + zoff, p.l, p.w, p.h, ang, p.col, p.top, false));
    }
    function bill(x: number, y: number, z: number, size: number, emoji: string) {
        const p = view(x, y, z); if (p[2] < 30) return;
        const s = focal * size / p[2]; if (s < 5) return;
        c.font = `${s}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000';
        c.fillText(emoji, W / 2 + focal * p[0] / p[2], y0 - focal * p[1] / p[2]);
    }
    function label(x: number, y: number, z: number, text: string, size: number, color = '#23303d') {
        const p = view(x, y, z); if (p[2] < 60 || p[2] > 2300) return;
        const s = Math.max(10, Math.min(22, focal * size / p[2])); if (s < 11) return;
        c.font = `700 ${s}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        const sx = W / 2 + focal * p[0] / p[2], sy = y0 - focal * p[1] / p[2], tw = c.measureText(text).width + 12;
        c.fillStyle = 'rgba(255,255,255,.88)'; c.beginPath(); c.roundRect(sx - tw / 2, sy - s * 0.8, tw, s * 1.6, s * 0.5); c.fill();
        c.fillStyle = color; c.fillText(text, sx, sy);
    }
    const NPC_DEF: CarDef = { id: 'npc', name: '', emoji: '', price: 0, top: 0, acc: 0, shape: 'normal', blurb: '', minLevel: 1 };
    const NPC_SPORT: CarDef = { ...NPC_DEF, shape: 'tesla' }; const NPC_AUTO: CarDef = { ...NPC_DEF, shape: 'auto' }, NPC_HATCH: CarDef = { ...NPC_DEF, shape: 'hatch' }, NPC_SUV: CarDef = { ...NPC_DEF, shape: 'mpv' };
    const NO_CUSTOM: Custom = { stripe: '', wheels: '#2a2a2a', spoiler: false, glow: '', roof: '' };

    // The round minimap used to be rebuilt from scratch every frame: every road edge near the
    // player, every villa, the route line and the target, sixty times a second. It only changes
    // when the player moves, so keep a world-space copy and redraw that about twelve times a
    // second instead.
    let hudCv: HTMLCanvasElement | null = null, hudG: CanvasRenderingContext2D | null = null;
    let hudCX = 0, hudCY = 0, hudT = 0, hudSig = '';
    function buildHudMap(p: { x: number; y: number }, span: number, r: number, ss: number) {
        if (!hudCv) { hudCv = document.createElement('canvas'); hudG = hudCv.getContext('2d'); }
        const px = Math.max(2, Math.round(r * 2 * ss));
        if (hudCv.width !== px) { hudCv.width = px; hudCv.height = px; }
        const g = hudG; if (!g) return;
        const sc = (px / 2) / span;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px);
        g.fillStyle = 'rgba(214,236,200,.96)'; g.fillRect(0, 0, px, px);
        g.save(); g.translate(px / 2, px / 2); g.scale(sc, sc); g.translate(-p.x, -p.y); g.lineCap = 'round';
        const es = edgesNear(p.x, p.y, span * 1.1);
        for (const k of [0, 1, 2]) { g.strokeStyle = k === 2 ? '#f3b24a' : '#ffffff'; g.lineWidth = k === 2 ? 60 : k === 1 ? 46 : 36; g.beginPath(); for (const e of es) if (ec[e] === k) { g.moveTo(nx[ea[e]], ny[ea[e]]); g.lineTo(nx[eb[e]], ny[eb[e]]); } g.stroke(); }
        if (routePts.length > 3) { g.strokeStyle = '#ff4f7a'; g.lineWidth = 56; g.beginPath(); g.moveTo(p.x, p.y); for (let i = 0; i < routePts.length; i += 2) g.lineTo(routePts[i], routePts[i + 1]); g.stroke(); }
        const homes = opts.getHomes();
        for (const v of VILLAS) { g.fillStyle = homes.includes(v.id) ? '#2ec27e' : '#ffbe0b'; g.beginPath(); g.arc(v.x, v.y, 60, 0, 7); g.fill(); }
        const tg = currentTarget();
        if (tg) { g.fillStyle = '#ff4f7a'; g.strokeStyle = '#fff'; g.lineWidth = 16; g.beginPath(); g.arc(tg.x, tg.y, 70, 0, 7); g.fill(); g.stroke(); }
        g.restore();
        hudCX = p.x; hudCY = p.y;
    }

    function drawHudMap() {
        // The tool buttons live in the top-right corner of the stage, so a map pinned
        // to that corner had its middle, which is the player, painted underneath them.
        // A narrow canvas gets a slightly smaller map tucked left of the buttons and
        // clear of the top banner instead.
        const narrow = W < 520;
        const r = narrow ? 44 : 52, mx = W - r - (narrow ? 70 : 14), my = narrow ? 120 : 112, span = 2000, p = me();
        const ss = Math.min(2, (window.devicePixelRatio || 1) * qual);
        const tg = currentTarget();
        const sig = (tg ? tg.x + ',' + tg.y : '') + '|' + routePts.length + '|' + Math.round(ss * 100) + '|' + opts.getHomes().join(',');
        hudT -= 1;
        if (!hudCv || hudT <= 0 || sig !== hudSig || Math.hypot(p.x - hudCX, p.y - hudCY) > 120) { buildHudMap(p, span, r, ss); hudSig = sig; hudT = 12; }
        c.save(); c.translate(mx, my); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip();
        c.rotate(-camA - Math.PI / 2);
        if (hudCv) { const k = r / span; c.translate(-(p.x - hudCX) * k, -(p.y - hudCY) * k); c.drawImage(hudCv, -r, -r, r * 2, r * 2); }
        c.restore();
        c.save(); c.translate(mx, my); c.fillStyle = '#3a86ff'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -9); c.lineTo(7, 7); c.lineTo(0, 3); c.lineTo(-7, 7); c.closePath(); c.fill(); c.stroke(); c.restore();
        c.strokeStyle = 'rgba(35,48,61,.7)'; c.lineWidth = 3; c.beginPath(); c.arc(mx, my, r, 0, 7); c.stroke();
    }

    // The opening view decides whether the game looks broken: at spawn the camera sat inside a
    // villa, so the first thing a player saw was a wall. Use the existing collision test along
    // the line of sight from the car to the camera and come in closer when something is in the way.
    const sightBlocked = (x0: number, y0: number, x1: number, y1: number) => {
        for (let s = 1; s <= 8; s++) {
            const f = s / 8, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f;
            if (blockedAt(x, y, 26)) return true;
            // Every place of interest is drawn as a 90x90x130 box with a white top; the spawn
            // node is one of them, which is why the game used to open on a blank wall.
            for (const q of POIS) if (Math.abs(x - q.x) < 60 && Math.abs(y - q.y) < 60) return true;
        }
        return false;
    };

    function draw() {
        const cw = canvas.clientWidth, ch = canvas.clientHeight;
        // A phone canvas is small, so allow the real device pixel ratio there: capping it at 1.25
        // made the picture soft on every high-density screen. Big canvases keep the cheaper cap.
        const dpr = Math.min(cw < 520 ? 1.5 : 1.25, window.devicePixelRatio || 1) * qual;
        if (canvas.width !== Math.round(cw * dpr)) { canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); }
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        W = cw; H = ch; focal = Math.min(W, H * 0.82) * 1.05; y0 = H * 0.5;
        const def = opts.getCar(), p = me();
        PITCH = tune.mode === 'top' ? 0.95 : walking ? 0.15 : 0.3; sinP = Math.sin(PITCH); cosP = Math.cos(PITCH);
        fx = Math.cos(camA + (input.look || 0)); fy = Math.sin(camA + (input.look || 0));
        let back = tune.cam * (tune.mode === 'far' ? 1.5 : tune.mode === 'top' ? 0.5 : 1) * (flying ? 330 : walking ? 240 : def.shape === 'bicycle' || def.shape === 'moto' ? 240 : 290 + veh.v * 0.08);
        // Never open on a wall: if something is between the car and the camera, come in closer.
        if (sightBlocked(p.x, p.y, p.x - fx * back, p.y - fy * back)) {
            let b = back;
            while (b > 150 && sightBlocked(p.x, p.y, p.x - fx * b, p.y - fy * b)) b -= 40;
            back = Math.max(150, b);
        }
        cx = p.x - fx * back; cy = p.y - fy * back; cz = walking ? 55 : 190 + alt; if (tune.mode === 'top') cz += 450; else if (tune.mode === 'far') cz += 120;
        const hor = y0 - focal * Math.tan(PITCH);
        const skyKey2 = Math.round(hor) + ':' + Math.round(H);
        if (skyKey !== skyKey2 || !skyGrad) { skyGrad = c.createLinearGradient(0, 0, 0, Math.max(10, hor)); skyGrad.addColorStop(0, '#7cc4f2'); skyGrad.addColorStop(1, 'rgb(196,228,250)'); skyKey = skyKey2; }
        c.fillStyle = skyGrad; c.fillRect(0, 0, W, hor + 1);
        c.fillStyle = fog([150, 215, 130], 2400); c.fillRect(0, hor, W, H - hor);
        c.fillStyle = fog([150, 215, 130], 900); c.fillRect(0, Math.min(H, hor + 12), W, H);
        c.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 4; k++) { const sx = mod(k * 190 - camA * 330, W + 160) - 80, sy = hor * (0.25 + 0.15 * (k % 2)); c.beginPath(); c.ellipse(sx, sy, 50, 14, 0, 0, 7); c.ellipse(sx + 28, sy - 8, 30, 12, 0, 0, 7); c.fill(); }

        const R = 2600 * RS, es = edgesNear(p.x, p.y, R);
        const RC: [number, number, number][] = [[108, 116, 128], [98, 106, 118], [88, 95, 106]];
        const seenNode = new Set<number>();
        for (const e of es) {
            const ax = nx[ea[e]], ay = ny[ea[e]], bx = nx[eb[e]], by = ny[eb[e]], L = elen[e]; if (L < 1) continue;
            const w = WID[ec[e]] / 2, ux = (bx - ax) / L, uy = (by - ay) / L, pxn = -uy * w, pyn = ux * w, pieces = Math.max(1, Math.ceil(L / 350));
            for (let s = 0; s < pieces; s++) {
                const t0 = s / pieces, t1 = (s + 1) / pieces, x0 = ax + (bx - ax) * t0, yy0 = ay + (by - ay) * t0, x1 = ax + (bx - ax) * t1, yy1 = ay + (by - ay) * t1;
                const d = depthOf((x0 + x1) / 2, (yy0 + yy1) / 2); if (d > R + 200 || (d < -L && pieces === 1)) continue;
                poly([[x0 + pxn, yy0 + pyn, 0], [x0 - pxn, yy0 - pyn, 0], [x1 - pxn, yy1 - pyn, 0], [x1 + pxn, yy1 + pyn, 0]], fog(RC[ec[e]], d));
            }
            seenNode.add(ea[e]); seenNode.add(eb[e]);
        }
        seenNode.forEach(n => {
            if (adj[n].length < 2) return; const d = depthOf(nx[n], ny[n]); if (d > 1800 * RS || d < -150) return;
            let w = 0, cl = 0; for (const e of adj[n]) { w = Math.max(w, WID[ec[e]] / 2); cl = Math.max(cl, ec[e]); }
            const pts: number[][] = []; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + 0.39; pts.push([nx[n] + Math.cos(a) * w * 1.03, ny[n] + Math.sin(a) * w * 1.03, 0.1]); }
            poly(pts, fog(RC[cl], d));
        });
        if (routePts.length > 3) {
            let pxp = p.x, pyp = p.y;
            for (let i = 0; i < routePts.length; i += 2) {
                const qx = routePts[i], qy = routePts[i + 1], dd = depthOf(qx, qy), l = Math.hypot(qx - pxp, qy - pyp);
                if (dd < 2400 && dd > -400 && l > 1) { const ox = -(qy - pyp) / l * 9, oy = (qx - pxp) / l * 9; poly([[pxp + ox, pyp + oy, 1.2], [pxp - ox, pyp - oy, 1.2], [qx - ox, qy - oy, 1.2], [qx + ox, qy + oy, 1.2]], 'rgba(255,79,122,.85)'); }
                pxp = qx; pyp = qy;
            }
        }
        type Obj = { d: number; fn: () => void };
        const objs: Obj[] = [];
        const add = (x: number, y: number, fn: () => void) => objs.push({ d: (x - cx) ** 2 + (y - cy) ** 2, fn });
        const ccx = Math.floor(p.x / GRID), ccy = Math.floor(p.y / GRID);
        for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const h of housesIn(ccx + i, ccy + j)) {
            const v = view(h.x, h.y, 0), d = v[2] / cosP; if (d < -80 || d > 1900 || Math.abs(v[0]) > d * 1.3 + 260) continue;
            add(h.x, h.y, () => {
                box(h.x, h.y, 0, h.s, h.s, h.h, h.ang, h.col, '#fffaf0');
                if (h.roof) box(h.x, h.y, h.h, h.s * 0.7, h.s * 0.7, 16, h.ang, '#c0675a', '#d9806f');
                if (h.tree) { const tx = h.x + Math.cos(h.ang + 1.57) * h.s * 0.9, ty = h.y + Math.sin(h.ang + 1.57) * h.s * 0.9; box(tx, ty, 0, 10, 10, 30, 0, '#8a5a3a'); const q = view(tx, ty, 62); if (q[2] > 30) { c.fillStyle = fog([79, 181, 106], q[2] / cosP); c.beginPath(); c.arc(W / 2 + focal * q[0] / q[2], y0 - focal * q[1] / q[2], focal * 30 / q[2], 0, 7); c.fill(); } }
            });
        }
        for (const q of POIS) {
            const d = depthOf(q.x, q.y); if (d > 2000 || d < -100) continue;
            add(q.x, q.y, () => { box(q.x, q.y, 0, 90, 90, 130, 0, KCOL[q.k] || '#ddd', '#ffffff'); bill(q.x, q.y, 175, 70, q.emoji); if (d < 1500) label(q.x, q.y, 235, q.name, 1900); });
        }
        const homes = opts.getHomes();
        for (const v of VILLAS) {
            const d = depthOf(v.x, v.y); if (d > 3200 || d < -100) continue;
            const own = homes.includes(v.id);
            add(v.x, v.y, () => {
                box(v.x, v.y, 0, 150, 120, 80, 0.2, own ? '#7be0a1' : '#f4d9a8', '#fffaf0'); box(v.x, v.y, 80, 110, 90, 40, 0.2, own ? '#4fb87c' : '#d4745f', '#e98d78'); box(v.x + 60, v.y - 8, 0, 14, 14, 140, 0, '#e8e8e8');
                bill(v.x, v.y, 175, 80, v.emoji);
                label(v.x, v.y, 220, own ? `${v.name} (yours)` : `${v.name} 💰${v.price}`, 2300, own ? '#14683d' : '#23303d');
            });
        }
        for (const s of starsL) { const d = depthOf(s.x, s.y); if (d > 1800 || d < 0) continue; add(s.x, s.y, () => bill(s.x, s.y, 36 + Math.sin(t * 4 + s.x) * 5, 56, '⭐')); }
        const tg = currentTarget();
        if (tg && !chaseMode) {
            add(tg.x, tg.y, () => {
                const pulse = 1 + Math.sin(t * 5) * 0.08, pts: number[][] = [];
                for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; pts.push([tg.x + Math.cos(a) * 80 * pulse, tg.y + Math.sin(a) * 80 * pulse, 1]); }
                poly(pts, 'rgba(76,201,240,.4)');
                poly([[tg.x - 6, tg.y - 6, 0], [tg.x + 6, tg.y + 6, 0], [tg.x + 6, tg.y + 6, 320], [tg.x - 6, tg.y - 6, 320]], 'rgba(76,201,240,.4)');
                bill(tg.x, tg.y, 180 + Math.sin(t * 4) * 8, 120, (job?.legs[leg]?.emoji) || '📍');
                if (job?.legs[leg]) label(tg.x, tg.y, 290, job.legs[leg].label, 2600, '#0b6c8c'); else if (dest) label(tg.x, tg.y, 290, dest.label, 2600, '#0b6c8c');
            });
        }
        for (const q of peds) { if (Math.hypot(q.x - p.x, q.y - p.y) > 1500 * RS) continue; add(q.x, q.y, () => drawBoxes(q.x, q.y, q.a, personBoxes({ ...q.look, build: q.look.build * 0.62 }, q.phase, false, 0, 0, 1))); }
        for (const n of npcs) {
            if (Math.hypot(n.x - p.x, n.y - p.y) > 2000) continue;
            add(n.x, n.y, () => { drawBoxes(n.x, n.y, n.a, vehicleBoxes(n.sneaky ? NPC_SPORT : n.len > 100 ? NPC_SUV : n.len > 96 ? NPC_SPORT : n.len < 88 ? NPC_HATCH : n.len < 92 ? NPC_AUTO : NPC_DEF, n.color, NO_CUSTOM, opts.getLook(), n.v < 5, t)); if (n.sneaky) bill(n.x, n.y, 95, 44, '🍰'); });
        }
        const look = opts.getLook(), custom = opts.getCustom();
        const wob = bump > 0 ? Math.sin(t * 60) * 0.05 : 0, vcolor = def.shape === 'police' ? '#22262e' : opts.getColor();
        add(pet.x, pet.y, () => bill(pet.x, pet.y, 30, 34, '🐶'));
        add(AIR.x, AIR.y, () => { const hw = 70, hl = 700; poly([[AIR.x - hl, AIR.y - hw, 0.3], [AIR.x + hl, AIR.y - hw, 0.3], [AIR.x + hl, AIR.y + hw, 0.3], [AIR.x - hl, AIR.y + hw, 0.3]], '#3b3f47'); for (let k = -6; k <= 6; k++) poly([[AIR.x + k * 100 - 25, AIR.y - 5, 0.5], [AIR.x + k * 100 + 25, AIR.y - 5, 0.5], [AIR.x + k * 100 + 25, AIR.y + 5, 0.5], [AIR.x + k * 100 - 25, AIR.y + 5, 0.5]], '#ffffff'); });
        for (const rp of ramps) add(rp.x, rp.y, () => drawBoxes(rp.x, rp.y, rp.a, [{ dx: 0, dy: 0, l: 150, w: 90, z: 0, h: 10, col: '#ff9f1c', top: '#ffd23f' }, { dx: 20, dy: 0, l: 90, w: 90, z: 10, h: 10, col: '#ff9f1c', top: '#ffd23f' }] as any));
        add(veh.x, veh.y, () => {
            if (custom.glow && def.shape !== 'bicycle') { const pts: number[][] = [], ca = Math.cos(veh.a), sa = Math.sin(veh.a); for (let k = 0; k < 18; k++) { const a = k / 18 * 6.283, lx = Math.cos(a) * 88, ly = Math.sin(a) * 44; pts.push([veh.x + lx * ca - ly * sa, veh.y + lx * sa + ly * ca, 0.8]); } poly(pts, custom.glow); }
            zoff = flying ? alt : zv; drawBoxes(veh.x, veh.y, veh.a + wob, flying ? planeBoxes(vcolor) : vehicleBoxes(def, vcolor, custom, look, input.brake && !walking, t)); zoff = 0;
        });
        if (walking) add(walker.x, walker.y, () => drawBoxes(walker.x, walker.y, walker.a, personBoxes({ ...look, build: look.build * 0.62 }, walker.phase, false, 0, 0, walker.v ? 1 : 0)));
        objs.sort((a, b) => b.d - a.d); objs.forEach(o => o.fn());
        for (const q of parts) { const v = view(q.x, q.y, q.z); if (v[2] < 30) continue; c.globalAlpha = Math.min(1, q.l); c.fillStyle = q.c; const s = focal * 9 / v[2]; c.fillRect(W / 2 + focal * v[0] / v[2], y0 - focal * v[1] / v[2], s, s); } c.globalAlpha = 1;
        for (const p of conf) { c.fillStyle = p.c; c.fillRect(p.x * W, p.y * H, 8, 5); }
        if (tune.haze > 0.02) { const gr = c.createLinearGradient(0, H * 0.3, 0, H); gr.addColorStop(0, `rgba(176,156,128,${(tune.haze * 0.7).toFixed(2)})`); gr.addColorStop(1, `rgba(176,156,128,${(tune.haze * 0.25).toFixed(2)})`); c.fillStyle = gr; c.fillRect(0, 0, W, H); }
        if (tune.wind > 6) { c.save(); c.strokeStyle = 'rgba(210,190,150,.6)'; c.lineWidth = 2; c.beginPath(); const nw = qual < 0.8 ? 14 : 30; for (let i = 0; i < nw; i++) { const x = ((i * 131.7 + t * 120 * tune.wind) % (W + 60)) - 30, y = (i * 67.3 + Math.sin(t * 2 + i) * 20) % H; c.moveTo(x, y); c.lineTo(x + 18, y + 2); } c.stroke(); c.restore(); }
        if (tune.night || tune.wx !== 'sun') {
            c.save();
            if (tune.night) { c.fillStyle = 'rgba(8,14,45,.55)'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; for (const st of STARS) { c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + st[2] * 9); c.fillRect(st[0] * W, st[1] * H * 0.9 + 4, 2, 2); } c.globalAlpha = 1;
                if (!walking) { const gr = c.createRadialGradient(W / 2, H * 0.72, 10, W / 2, H * 0.62, H * 0.45); gr.addColorStop(0, 'rgba(255,240,170,.38)'); gr.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H); } }
            if (tune.wx === 'fog') { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(225,228,232,.88)'); gr.addColorStop(0.5, 'rgba(225,228,232,.72)'); gr.addColorStop(1, 'rgba(225,228,232,.3)'); c.fillStyle = gr; c.fillRect(0, 0, W, H); }
            if (tune.wx === 'rain') { c.fillStyle = 'rgba(70,90,110,.18)'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(210,230,255,.65)'; c.lineWidth = 1.5; c.beginPath(); const n = qual < 0.8 ? 40 : 80; for (let i = 0; i < n; i++) { const x = ((i * 97.3 + t * 40) % W), y = ((i * 53.7 + t * 700) % H); c.moveTo(x, y); c.lineTo(x - 4, y + 16); } c.stroke();
                if (!walking) { const sw = Math.sin(t * 3) * 0.9; c.strokeStyle = 'rgba(20,20,20,.6)'; c.lineWidth = 4; c.beginPath(); c.moveTo(W / 2, H - 6); c.lineTo(W / 2 + Math.sin(sw) * 110, H - 6 - Math.cos(sw) * 110); c.stroke(); } }
            c.restore();
        }
        if (honkT > 0) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 26px system-ui, sans-serif'; c.fillStyle = '#fff'; c.strokeStyle = '#d9486a'; c.lineWidth = 5; const txt = def.shape === 'police' && !walking ? 'WEE-OOO WEE-OOO!' : walking ? 'HELLO!' : ['BEEP BEEP!', 'MOO!', 'QUACK!', 'BOING!', 'MEOW!'][(honkI + 4) % 5]; c.globalAlpha = Math.min(1, honkT * 2); c.strokeText(txt, W / 2, H * 0.34); c.fillText(txt, W / 2, H * 0.34); c.globalAlpha = 1; }

        const W0 = W, H0 = H, hs = H < 450 ? 0.72 : 1; if (hs < 1) { c.save(); c.scale(hs, hs); W = W0 / hs; H = H0 / hs; }
        // The map goes down before the arrow, the distance and the turn pill: on a phone
        // those sit over its edge, and a number a driver is reading must not be painted
        // over by a map.
        drawHudMap();
        const tgt = currentTarget();
        if (tgt) {
            const aim = wayNext && Math.hypot(tgt.x - p.x, tgt.y - p.y) > 300 ? wayNext : tgt;
            let rel = Math.atan2(aim.y - p.y, aim.x - p.x) - camA; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
            c.save(); c.translate(W / 2, 118); c.rotate(rel + Math.PI / 2); c.fillStyle = '#ff6b8b'; c.strokeStyle = '#fff'; c.lineWidth = 4;
            c.beginPath(); c.moveTo(0, -26); c.lineTo(20, 16); c.lineTo(0, 7); c.lineTo(-20, 16); c.closePath(); c.stroke(); c.fill(); c.restore();
            c.fillStyle = '#23303d'; c.font = '700 14px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            const dm = Math.round(Math.hypot(tgt.x - p.x, tgt.y - p.y) / 6); c.fillText(dm >= 1000 ? (dm / 1000).toFixed(1) + ' km' : dm + ' m', W / 2, 152);
            const nt = nextTurn(p.x, p.y); if (nt) { const m2 = Math.round(nt.dist / 6 / 10) * 10; c.fillStyle = 'rgba(35,48,61,.88)'; c.beginPath(); c.roundRect(W / 2 - 80, 164, 160, 30, 15); c.fill(); c.fillStyle = '#fff'; c.font = '700 15px system-ui, sans-serif'; c.fillText((nt.dir > 0 ? '↱ Turn right in ' : '↰ Turn left in ') + (m2 < 20 ? 'now' : m2 + ' m'), W / 2, 180); } else if (routePts.length > 3) { c.fillStyle = 'rgba(35,48,61,.88)'; c.beginPath(); c.roundRect(W / 2 - 60, 164, 120, 30, 15); c.fill(); c.fillStyle = '#fff'; c.font = '700 15px system-ui, sans-serif'; c.fillText('⬆ Go straight', W / 2, 180); }
        }
        const [lv, xpIn, xpNeed] = opts.getXp();
        c.fillStyle = 'rgba(255,255,255,.93)'; c.beginPath(); c.roundRect(10, 10, W - 20, 62, 16); c.fill();
        c.fillStyle = '#23303d'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.font = '700 17px system-ui, sans-serif';
        const jobTxt = job ? (chaseMode ? '🚓 Catch the cheeky cake car!' : `${job.emoji} ${job.legs[leg]?.emoji || ''} ${job.legs[leg]?.label || job.title}`) : dest ? `📍 ${dest.label}` : '📱 Open the phone for jobs';
        c.save(); c.beginPath(); c.rect(18, 12, W - 40, 28); c.clip(); c.fillText(jobTxt, 20, 27); c.restore();
        c.font = '700 15px system-ui, sans-serif'; c.fillStyle = '#6a5200'; c.fillText('💰 ' + opts.getMoney(), 20, 56);
        c.fillStyle = '#23303d'; c.fillText('Lv ' + lv, 112, 56);
        c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.roundRect(148, 50, 76, 10, 5); c.fill(); c.fillStyle = '#7b5cff'; c.beginPath(); c.roundRect(148, 50, Math.max(8, 76 * Math.min(1, xpIn / xpNeed)), 10, 5); c.fill();
        c.fillStyle = '#23303d'; c.textAlign = 'left'; c.fillText(walking ? '🚶' : Math.round(Math.abs(veh.v) / 4) + ' km/h', 236, 56);
        if (!walking) { const R = 40, cx0 = 52, cy0 = 152, kmh = Math.abs(veh.v) / 4, fr = Math.min(1, kmh / 180), a0 = Math.PI * 0.8, a1 = Math.PI * 2.2, ang = a0 + (a1 - a0) * fr;
            c.save(); c.fillStyle = 'rgba(20,30,45,.82)'; c.beginPath(); c.arc(cx0, cy0, R, 0, 6.283); c.fill();
            c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.arc(cx0, cy0, R - 6, a0, a1); c.stroke();
            c.strokeStyle = fr > 0.75 ? '#ff5d73' : '#38d6a7'; c.beginPath(); c.arc(cx0, cy0, R - 6, a0, ang); c.stroke();
            if (fr > 0.9) { c.shadowColor = '#ff5d73'; c.shadowBlur = 14; c.strokeStyle = '#ff9f1c'; c.beginPath(); c.arc(cx0, cy0, R + 1, 0, 6.283); c.stroke(); c.shadowBlur = 0; }
            c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx0, cy0); c.lineTo(cx0 + Math.cos(ang) * (R - 10), cy0 + Math.sin(ang) * (R - 10)); c.stroke();
            c.fillStyle = '#fff'; c.beginPath(); c.arc(cx0, cy0, 4, 0, 6.283); c.fill();
            c.font = '800 15px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(String(Math.round(kmh)), cx0, cy0 + 22); c.font = '600 9px system-ui, sans-serif'; c.fillText('km/h', cx0, cy0 + 32); if (flying) { c.font = '700 11px system-ui, sans-serif'; c.fillText('ALT ' + Math.round(alt / 6) + ' m', cx0, cy0 + 54); } c.restore(); }
        if (chaseMode && chaseT > 0) { const need = def.shape === 'police' ? 0.8 : 1.5; c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(W / 2 - 80, 168, 160, 10); c.fillStyle = '#ff6b8b'; c.fillRect(W / 2 - 80, 168, 160 * Math.min(1, chaseT / need), 10); }
        if (grass && !walking) { c.font = '600 13px system-ui'; c.fillStyle = '#4a6b2f'; c.textAlign = 'left'; c.fillText('🌱 Bumpy grass, back on the road!', 20, 88); }
        if (msgT > 0) { c.globalAlpha = Math.min(1, msgT); c.font = '700 22px system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.strokeStyle = '#23303d'; c.lineWidth = 5; c.strokeText(msg, W / 2, H * 0.45); c.fillText(msg, W / 2, H * 0.45); c.globalAlpha = 1; }
        if (bannerT > 0) { c.globalAlpha = Math.min(1, bannerT); c.font = '800 34px system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffd23f'; c.strokeStyle = '#5b3a00'; c.lineWidth = 7; c.strokeText(banner, W / 2, H * 0.3); c.fillText(banner, W / 2, H * 0.3); c.globalAlpha = 1; }
        if (hs < 1) { c.restore(); W = W0; H = H0; }
    }

    function loop(now: number) {
        if (!running) return;
        const raw = now - last, dt = Math.min(0.05, raw / 1000); last = now;
        if (!paused && tune.q === 'auto') {
            // Quality has to be able to come back up: it used to drop and stay dropped for the rest
            // of the session, so one bad patch left the game permanently soft.
            if (raw > 36) { slowN++; fastN = 0; } else { slowN = Math.max(0, slowN - 0.5); if (raw < 20) fastN++; }
            if (slowN > 45 && qual > 0.65) { qual = qual > 0.85 ? 0.8 : 0.65; RS = qual > 0.7 ? 0.82 : 0.65; slowN = 0; }
            else if (fastN > 240 && qual < 1) { qual = Math.min(1, Math.round((qual + 0.2) * 100) / 100); RS = qual > 0.9 ? 1 : 0.82; fastN = 0; }
        }
        if (!paused) update(dt);
        draw(); raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return {
        stop() { running = false; cancelAnimationFrame(raf); window.removeEventListener('pointerdown', unlock); window.removeEventListener('keydown', unlock); window.removeEventListener('click', tapSound); clearInterval(musicTimer); try { eng?.o.stop(); } catch { /* ignore */ } },
        honk() { honkT = 1; const sh = opts.getCar().shape; if (sh === 'police' && !walking) { beep(700, 0.25, 'sawtooth', 0.08); setTimeout(() => beep(520, 0.25, 'sawtooth', 0.08), 260); } else if (sh === 'bicycle' || walking) { beep(1500, 0.12, 'sine', 0.1); setTimeout(() => beep(1500, 0.12, 'sine', 0.1), 160); } else { const hf = [[330, 262], [160, 130], [900, 700], [200, 520], [620, 420]][honkI % 5]; honkI++; beep(hf[0], 0.25, 'square', 0.1); setTimeout(() => beep(hf[1], 0.3, 'square', 0.1), 120); } },
        setPaused(pz: boolean) { paused = pz; },
        genJobs, accept, cancelJob,
        dbg() { const np = routePts.length / 2; const pts: number[][] = []; for (let k = autoIdx; k < Math.min(np, autoIdx + 5); k++) pts.push([Math.round(routePts[k * 2]), Math.round(routePts[k * 2 + 1])]); return { x: Math.round(veh.x), y: Math.round(veh.y), a: +veh.a.toFixed(2), v: Math.round(veh.v), idx: autoIdx, np, pts, front: blockedAt(veh.x + Math.cos(veh.a) * 70, veh.y + Math.sin(veh.a) * 70, 34), here: blockedAt(veh.x, veh.y, 30), npcNear: npcs.filter((o: any) => Math.hypot(o.x - veh.x, o.y - veh.y) < 90).length }; },
        soundTest,
        autoInfo() { return { on: auto, why: autoWhy }; },
        snapshot() { const p = me(), tg = currentTarget(); return { dest, x: p.x, y: p.y, a: p.a, walking, parked: walking ? { x: veh.x, y: veh.y } : null, target: tg ? { x: tg.x, y: tg.y } : null, route: routePts, job, leg, chase: chaseMode }; },
        toggleFoot() {
            if (!walking) { walking = true; walker.x = veh.x - Math.sin(veh.a) * 190 + Math.cos(veh.a) * 170; walker.y = veh.y + Math.cos(veh.a) * 190 + Math.sin(veh.a) * 170; walker.a = veh.a; veh.v = 0; say('Out of the car! Walk to the shops'); return 'walk'; }
            if (Math.hypot(walker.x - veh.x, walker.y - veh.y) < 420) { walking = false; say('Back in!'); return 'drive'; }
            say('Walk back to your vehicle first'); return 'walk';
        },
        swapVehicle() { if (walking) { veh.x = walker.x - Math.sin(walker.a) * 80; veh.y = walker.y + Math.cos(walker.a) * 80; veh.a = walker.a; veh.v = 0; say('Vehicle parked beside you'); } else { veh.v = 0; say('New ride!'); } },
        teleport(x: number, y: number) { const n = nearestNode(x, y); veh.x = nx[n]; veh.y = ny[n]; walker.x = nx[n] + 60; walker.y = ny[n]; veh.v = 0; walking = false; camA = veh.a; },
        fanfare(tx: string) { banner = tx; bannerT = 3; confetti(me().x, me().y); chime([523, 659, 784, 1047]); },
        walking() { return walking; },
        flying() { return flying; },
        auto() { return auto; },
        setAuto(on: boolean) { if (!on) { auto = false; return 'off'; } if (walking || flying) return 'no'; if (!(wayNext || dest || (job && job.legs[leg]))) { const p0 = me(); const c = POIS.filter(q => { const d = Math.hypot(q.x - p0.x, q.y - p0.y); return d > 600; }).sort((a, b) => Math.hypot(a.x - p0.x, a.y - p0.y) - Math.hypot(b.x - p0.x, b.y - p0.y)).slice(0, 6); const pk = c[Math.floor(Math.random() * c.length)]; if (!pk) return 'nodest'; dest = { x: pk.x, y: pk.y, label: pk.name }; startRoute(); routeT = 2; say('Auto-drive to ' + pk.name); } if (!routePts.length) startRoute(); auto = true; autoUT = 0; stuckT = 0; revT = 0; autoStucks = 0; autoWhy = 'driving'; say('Auto-drive on. Touch the controls to take over'); return 'on'; },
        toggleFly() { if (flying) { if (alt > 5) { say('Land first: hold STOP to go down'); return 'air'; } flying = false; veh.v = 0; say('Parked the plane'); return 'ground'; } if (walking) { say('Get in the car first'); return 'no'; } if (Math.hypot(veh.x - AIR.x, veh.y - AIR.y) > 4200) { dest = { x: AIR.x, y: AIR.y, label: 'Flying Club' }; startRoute(); auto = true; wantFly = true; say('Auto-driving to the airfield, then plane time!'); return 'drive'; } startPlane(); return 'plane'; },
        tourFlight() { if (walking) { say('Get in the car first'); return 'no'; } wantTour = true; if (!flying) { const r = this.toggleFly(); if (r === 'drive') return r; } if (flying && !tour) tour = POIS.slice().sort(() => Math.random() - 0.5).slice(0, 5).map(q => ({ x: q.x, y: q.y })); return 'tour'; },
        takeNearbyCar() { const p = me(); let b: Npc | null = null, bd = 450; for (const n of npcs) { const d = Math.hypot(n.x - p.x, n.y - p.y); if (!n.sneaky && d < bd) { bd = d; b = n; } } if (!b) return null; const col = b.color; npcs.splice(npcs.indexOf(b), 1); npcs.push(spawnNpc()); veh.x = b.x; veh.y = b.y; veh.a = b.a; veh.v = 0; walking = false; camA = veh.a; say('Your new ride!'); return col; },
        setTuning(t: Partial<Tuning>) { if (t.sound != null) soundOn = t.sound; if (t.steer != null) tune.steer = t.steer; if (t.cam != null) tune.cam = t.cam; if (t.weather != null) tune.wx = t.weather; if (t.music != null) tune.music = t.music; if (t.haze != null) tune.haze = t.haze; if (t.wind != null) tune.wind = t.wind; if (t.mode != null) tune.mode = t.mode; if (t.night != null) tune.night = t.night; if (t.quality != null) { tune.q = t.quality; if (t.quality === 'low') { qual = 0.62; RS = 0.65; } else if (t.quality === 'high') { qual = 1; RS = 1; } } },
        setDest(x: number, y: number, label: string) { dest = { x, y, label }; startRoute(); routeT = 2; },
        clearDest() { dest = null; if (!job) { routePts = []; wayNext = null; } },
        quality() { return qual; },
        // Computed from the canvas as it is laid out now, not from the last frame:
        // a test asks where the map belongs, and the answer must not depend on
        // whether a redraw happened since the stage was sized.
        hudMap() {
            const w = canvas.clientWidth || W, narrow = w < 520, r = narrow ? 44 : 52;
            return { x: w - r - (narrow ? 70 : 14), y: narrow ? 120 : 112, r };
        },
    };
}

// static map for the phone: north up, centred on (cxw,cyw), scale in pixels per game unit
export function drawStaticMap(canvas: HTMLCanvasElement, cxw: number, cyw: number, scale: number, me: { x: number; y: number; a: number }, target: { x: number; y: number } | null, routePts: number[], homes: string[], parked: { x: number; y: number } | null) {
    const c = canvas.getContext('2d')!, dpr = Math.min(2, window.devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight;
    if (canvas.width !== Math.round(W * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#d6ecc8'; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, H / 2); c.scale(scale, scale); c.translate(-cxw, -cyw); c.lineCap = 'round';
    const rad = Math.hypot(W, H) / 2 / scale, es = edgesNear(cxw, cyw, rad), px = 1 / scale;
    for (const cl of [0, 1, 2]) { c.strokeStyle = cl === 2 ? '#f3b24a' : '#ffffff'; c.lineWidth = (cl === 2 ? 3.2 : cl === 1 ? 2.4 : 1.6) * px; c.beginPath(); for (const e of es) if (ec[e] === cl) { c.moveTo(nx[ea[e]], ny[ea[e]]); c.lineTo(nx[eb[e]], ny[eb[e]]); } c.stroke(); }
    if (routePts.length > 3) { c.strokeStyle = '#ff4f7a'; c.lineWidth = 4 * px; c.beginPath(); c.moveTo(me.x, me.y); for (let i = 0; i < routePts.length; i += 2) c.lineTo(routePts[i], routePts[i + 1]); c.stroke(); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const q of POIS) if (Math.abs(q.x - cxw) < rad && Math.abs(q.y - cyw) < rad) { c.fillStyle = KCOL[q.k]; c.beginPath(); c.arc(q.x, q.y, 5 * px, 0, 7); c.fill(); if (scale > 0.02) { c.fillStyle = '#23303d'; c.font = `600 ${11 * px}px system-ui`; c.fillText(q.name.slice(0, 18), q.x, q.y - 12 * px); } }
    c.font = `${20 * px}px system-ui`; c.fillStyle = '#000';
    for (const v of VILLAS) c.fillText(homes.includes(v.id) ? '🏠' : v.emoji, v.x, v.y);
    if (parked) { c.font = `${18 * px}px system-ui`; c.fillText('🅿️', parked.x, parked.y); }
    if (target) { c.fillStyle = '#ff4f7a'; c.strokeStyle = '#fff'; c.lineWidth = 3 * px; c.beginPath(); c.arc(target.x, target.y, 9 * px, 0, 7); c.fill(); c.stroke(); }
    c.translate(me.x, me.y); c.rotate(me.a + Math.PI / 2); c.fillStyle = '#3a86ff'; c.strokeStyle = '#fff'; c.lineWidth = 2.5 * px; c.beginPath(); c.moveTo(0, -13 * px); c.lineTo(9 * px, 10 * px); c.lineTo(0, 5 * px); c.lineTo(-9 * px, 10 * px); c.closePath(); c.fill(); c.stroke();
    c.restore();
}
