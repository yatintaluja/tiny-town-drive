import React, { useEffect, useRef, useState } from 'react';
import { Closing, FileCard, Group, Header, NumberedList, useLocalState } from './host';
import { ThemePick } from './host/theme';
import { STREETS } from './streets';
import { startGame, drawStaticMap, POIS, VILLAS, type CarDef, type Custom, type GameEvent, type GameHandle, type Input, type Job, type Look } from './game';

const VEHICLES: CarDef[] = [
    { id: 'bicycle', name: 'Bicycle', emoji: '🚲', price: 0, top: 200, acc: 220, shape: 'bicycle', blurb: 'Pedal power. Good for letters and short trips.', minLevel: 1 },
    { id: 'hatch', name: 'Classic Hatch', emoji: '🚗', price: 0, top: 300, acc: 300, shape: 'hatch', blurb: 'Small boxy hatchback.', minLevel: 1 },
    { id: 'classic', name: 'Old Town Sedan', emoji: '🚕', price: 0, top: 320, acc: 280, shape: 'classic', blurb: 'Round old-style sedan.', minLevel: 1 },
    { id: 'swift', name: 'Zippy Hatch', emoji: '🚙', price: 120, top: 400, acc: 360, shape: 'swift', blurb: 'Sporty little hatchback.', minLevel: 2 },
    { id: 'mpv', name: 'Family Van', emoji: '🚐', price: 200, top: 380, acc: 330, shape: 'mpv', blurb: 'Roomy van for the whole family.', minLevel: 2 },
    { id: 'suv', name: 'Rugged Jeep', emoji: '🚙', price: 350, top: 420, acc: 380, shape: 'suv', blurb: 'Boxy off-road jeep.', minLevel: 4 },
    { id: 'auto', name: 'Auto Rickshaw', emoji: '🛺', price: 60, top: 260, acc: 260, shape: 'auto', blurb: 'Three wheels. Tuk tuk!', minLevel: 1 },
    { id: 'buddy', name: 'Buddy Car', emoji: '🚗', price: 0, top: 330, acc: 300, shape: 'normal', blurb: 'Your first car.', minLevel: 1 },
    { id: 'moto', name: 'Mini Bike', emoji: '🏍️', price: 80, top: 400, acc: 380, shape: 'moto', blurb: 'Small, zippy and fun.', minLevel: 2 },
    { id: 'tesla', name: 'Tesla-style Sedan', emoji: '🚘', price: 250, top: 450, acc: 380, shape: 'tesla', blurb: 'Quiet electric car with a glass roof.', minLevel: 3 },
    { id: 'police', name: 'Police Car', emoji: '🚓', price: 300, top: 470, acc: 400, shape: 'police', blurb: 'Flashing lights. Catches the cheeky car fast.', minLevel: 3 },
    { id: 'cyber', name: 'Cybertruck-style Truck', emoji: '🛻', price: 600, top: 500, acc: 420, shape: 'cyber', blurb: 'Angular steel truck.', minLevel: 5 },
    { id: 'super', name: 'Super Car', emoji: '🏎️', price: 900, top: 580, acc: 470, shape: 'super', blurb: 'Low, wide and very fast.', minLevel: 6 },
    { id: 'f1', name: 'F1 Racer', emoji: '🏁', price: 1500, top: 700, acc: 580, shape: 'f1', blurb: 'The fastest. Your driver wears your shirt colour.', minLevel: 8 },
];
type Item = { id: string; name: string; emoji: string; price: number; kind: 'shirt' | 'hat' | 'acc' | 'gift'; minLevel: number };
const ITEMS: Item[] = [
    { id: 'kurta', name: 'Kurta', emoji: '👘', price: 20, kind: 'shirt', minLevel: 1 }, { id: 'salwar', name: 'Salwar suit', emoji: '👗', price: 40, kind: 'shirt', minLevel: 1 }, { id: 'sherwani', name: 'Sherwani', emoji: '🤵', price: 60, kind: 'shirt', minLevel: 2 },
    { id: 'lehenga', name: 'Lehenga', emoji: '💃', price: 70, kind: 'shirt', minLevel: 2 }, { id: 'sari', name: 'Sari', emoji: '🥻', price: 70, kind: 'shirt', minLevel: 2 },
    { id: 'pagdi', name: 'Pagdi turban', emoji: '👳', price: 35, kind: 'hat', minLevel: 1 }, { id: 'topi', name: 'White topi', emoji: '🎩', price: 15, kind: 'hat', minLevel: 1 },
    { id: 'dupatta', name: 'Dupatta scarf', emoji: '🧣', price: 25, kind: 'acc', minLevel: 1 }, { id: 'jootis', name: 'Jootis shoes', emoji: '👞', price: 25, kind: 'acc', minLevel: 1 },
    { id: 'tee', name: 'T-shirt', emoji: '👕', price: 0, kind: 'shirt', minLevel: 1 }, { id: 'hoodie', name: 'Hoodie', emoji: '🧥', price: 25, kind: 'shirt', minLevel: 1 },
    { id: 'cape', name: 'Hero cape', emoji: '🦸', price: 50, kind: 'shirt', minLevel: 2 }, { id: 'astro', name: 'Space suit', emoji: '🧑‍🚀', price: 70, kind: 'shirt', minLevel: 3 },
    { id: 'cap', name: 'Cap', emoji: '🧢', price: 15, kind: 'hat', minLevel: 1 }, { id: 'party', name: 'Party hat', emoji: '🥳', price: 20, kind: 'hat', minLevel: 1 },
    { id: 'cowboy', name: 'Cowboy hat', emoji: '🤠', price: 35, kind: 'hat', minLevel: 2 }, { id: 'crown', name: 'Crown', emoji: '👑', price: 60, kind: 'hat', minLevel: 4 },
    { id: 'shades', name: 'Sunglasses', emoji: '🕶️', price: 20, kind: 'acc', minLevel: 1 }, { id: 'bow', name: 'Bow tie', emoji: '🎀', price: 15, kind: 'acc', minLevel: 1 },
    { id: 'chain', name: 'Gold chain', emoji: '📿', price: 40, kind: 'acc', minLevel: 2 }, { id: 'badge', name: 'Star badge', emoji: '⭐', price: 25, kind: 'acc', minLevel: 1 },
    { id: 'giftbox', name: 'Surprise box', emoji: '🎁', price: 10, kind: 'gift', minLevel: 1 }, { id: 'balloon', name: 'Balloon', emoji: '🎈', price: 15, kind: 'gift', minLevel: 1 },
    { id: 'teddy', name: 'Teddy bear', emoji: '🧸', price: 20, kind: 'gift', minLevel: 1 }, { id: 'cake', name: 'Birthday cake', emoji: '🎂', price: 30, kind: 'gift', minLevel: 2 },
    { id: 'robot', name: 'Toy robot', emoji: '🤖', price: 45, kind: 'gift', minLevel: 3 }, { id: 'rocket', name: 'Toy rocket', emoji: '🚀', price: 55, kind: 'gift', minLevel: 4 },
];
const SKINS = ['#ffe0c2', '#f1c27d', '#d29a66', '#a96b3e', '#6b4226'];
const HAIRC = ['#2b1d12', '#6b3f1d', '#e0b04a', '#d9482b', '#3a86ff', '#b388ff'];
const SHIRTC = ['#ff5d73', '#3a86ff', '#ffbe0b', '#2ec27e', '#9b5de5', '#ff8a3d'];
const PANTSC = ['#2b4a8a', '#23303d', '#6b4a2b', '#2ec27e', '#ff5d73', '#cfd6df'];
const SHOEC = ['#ffffff', '#23303d', '#ff5d73', '#3a86ff', '#ffbe0b', '#6b4226'];
const CARC = ['#ff5d73', '#3a86ff', '#ffbe0b', '#2ec27e', '#9b5de5', '#ffffff', '#b8bec7', '#23303d'];
const HAIRS = ['Short', 'Curly', 'Long', 'Bald'], PANTS = ['Jeans', 'Shorts', 'Joggers'], BUILDS = ['Small', 'Middle', 'Tall'];
const STRIPES: [string, string][] = [['', 'None'], ['#ffffff', 'White'], ['#23303d', 'Black'], ['#ffd23f', 'Gold'], ['#ff5d73', 'Red']];
const WHEELS: [string, string][] = [['#2a2a2a', 'Dark'], ['#ffd23f', 'Gold'], ['#ff5d73', 'Red'], ['#3a86ff', 'Blue'], ['#f4f4f4', 'White']];
const GLOWS: [string, string][] = [['', 'Off'], ['rgba(255,80,160,.55)', 'Pink'], ['rgba(70,170,255,.55)', 'Blue'], ['rgba(80,230,140,.55)', 'Green'], ['rgba(255,210,60,.55)', 'Gold']];
const ROOFS: [string, string][] = [['', 'Same'], ['#23303d', 'Black'], ['#ffffff', 'White'], ['#ffd23f', 'Gold']];
const LV_XP = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200, 4000, 5000, 6200, 7600, 9200];
const levelOf = (xp: number): [number, number, number] => { let l = 1; while (l < LV_XP.length && xp >= LV_XP[l]) l++; const lo = LV_XP[l - 1], hi = LV_XP[l] ?? lo + 2000; return [l, xp - lo, hi - lo]; };

type Save = {
    money: number; xp: number; vehicles: string[]; car: string; color: string; custom: Custom; owned: string[]; homes: string[];
    name: string; skin: number; hairStyle: number; hairColor: number; shirtColor: number; pantsColor: number; pantsStyle: number; shoeColor: number; build: number;
    chapter: number; base: Record<string, number>; set: { sound: boolean; steer: number; look: number; quality: string; cam: number; music: boolean; mode: string; ctl: string; btn: number };
    shirt: string; hat: string; acc: string; gift: string; stats: Record<string, number>; tried: string[]; visits: string[]; claimed: string[];
};
const DEFAULT: Save = {
    money: 50, xp: 0, vehicles: ['bicycle', 'buddy'], car: 'buddy', color: CARC[0], custom: { stripe: '', wheels: '#2a2a2a', spoiler: false, glow: '', roof: '' }, owned: ['tee'], homes: [],
    chapter: 0, base: {}, set: { sound: true, steer: 1, look: 1, quality: 'auto', cam: 1, music: true, mode: 'chase', ctl: 'joy', btn: 1 }, name: 'Driver', skin: 1, hairStyle: 0, hairColor: 0, shirtColor: 1, pantsColor: 0, pantsStyle: 0, shoeColor: 0, build: 1, shirt: 'tee', hat: '', acc: '', gift: '', stats: {}, tried: [], visits: [], claimed: [],
};

type Goal = { id: string; text: string; target: number; reward: number; val: (s: Save) => number };
const GOALS: Goal[] = [
    { id: 'g1', text: 'Deliver 5 pizzas', target: 5, reward: 100, val: s => s.stats.pizza || 0 },
    { id: 'g2', text: 'Complete 10 jobs', target: 10, reward: 150, val: s => s.stats.jobs || 0 },
    { id: 'g3', text: 'Take 3 taxi rides', target: 3, reward: 100, val: s => s.stats.taxi || 0 },
    { id: 'g4', text: 'Collect 30 stars', target: 30, reward: 60, val: s => s.stats.stars || 0 },
    { id: 'g5', text: 'Buy your first house', target: 1, reward: 200, val: s => s.homes.length },
    { id: 'g6', text: 'Try every vehicle', target: VEHICLES.length, reward: 300, val: s => s.tried.length },
    { id: 'g7', text: 'Catch the cheeky car 3 times', target: 3, reward: 150, val: s => s.stats.caught || 0 },
    { id: 'g8', text: 'Reach level 5', target: 5, reward: 250, val: s => levelOf(s.xp)[0] },
    { id: 'g9', text: 'Walk 1 km on foot', target: 1000, reward: 80, val: s => Math.floor(s.stats.walked || 0) },
    { id: 'g10', text: 'Ride a bicycle for 2 km', target: 2000, reward: 100, val: s => Math.floor(s.stats.biked || 0) },
    { id: 'g11', text: 'Drive 20 km', target: 20000, reward: 150, val: s => Math.floor(s.stats.driven || 0) },
    { id: 'g12', text: 'Buy 3 clothes or accessories', target: 3, reward: 60, val: s => s.owned.filter(i => i !== 'tee').length },
    { id: 'g13', text: 'Make a pretend phone call', target: 1, reward: 20, val: s => s.stats.calls || 0 },
    { id: 'g14', text: 'Win a mini-game', target: 1, reward: 30, val: s => s.stats.mg || 0 },
    { id: 'g15', text: 'Visit 5 places in town', target: 5, reward: 100, val: s => s.visits.length },
    { id: 'g16', text: 'Own 3 houses', target: 3, reward: 500, val: s => s.homes.length },
];

function Avatar({ s, size = 120 }: { s: Save; size?: number }) {
    const skin = SKINS[s.skin], hair = HAIRC[s.hairColor], sc = SHIRTC[s.shirtColor], pc = PANTSC[s.pantsColor], shc = SHOEC[s.shoeColor];
    const k = [0.88, 1, 1.12][s.build];
    const short = s.pantsStyle === 1;
    return <svg width={size * 0.56} height={size} viewBox="0 0 100 180" role="img" aria-label={`Avatar of ${s.name}`}>
        <g transform={`translate(50 178) scale(${k}) translate(-50 -178)`}>
            {s.shirt === 'cape' && <path d="M26 66 L10 140 L90 140 L74 66Z" fill="#e63946" />}
            <rect x="32" y="108" width="15" height={short ? 22 : 50} rx="5" fill={pc} /><rect x="53" y="108" width="15" height={short ? 22 : 50} rx="5" fill={pc} />
            {short && <><rect x="33" y="128" width="13" height="36" fill={skin} /><rect x="54" y="128" width="13" height="36" fill={skin} /></>}
            {s.pantsStyle === 2 && <><rect x="32" y="150" width="15" height="8" fill="rgba(0,0,0,.18)" /><rect x="53" y="150" width="15" height="8" fill="rgba(0,0,0,.18)" /></>}
            <rect x="28" y="168" width="22" height="10" rx="5" fill={shc} /><rect x="50" y="168" width="22" height="10" rx="5" fill={shc} />
            <rect x="28" y="64" width="44" height="52" rx="14" fill={s.shirt === 'astro' ? '#f4f4f4' : sc} />
            <rect x="17" y="68" width="12" height="42" rx="6" fill={s.shirt === 'astro' ? '#f4f4f4' : sc} /><rect x="71" y="68" width="12" height="42" rx="6" fill={s.shirt === 'astro' ? '#f4f4f4' : sc} />
            <circle cx="23" cy="114" r="6" fill={skin} /><circle cx="77" cy="114" r="6" fill={skin} />
            {s.shirt === 'hoodie' && <path d="M36 66 Q50 82 64 66" fill="none" stroke="rgba(0,0,0,.28)" strokeWidth="5" />}
            {s.shirt === 'astro' && <><circle cx="50" cy="90" r="8" fill="#3a86ff" /><rect x="28" y="104" width="44" height="5" fill="#e63946" /></>}
            {s.shirt === 'cape' && <path d="M50 76 l5 10 h-10z" fill="#ffd23f" />}
            <rect x="43" y="54" width="14" height="14" rx="5" fill={skin} />
            {s.hairStyle === 2 && <rect x="24" y="14" width="52" height="56" rx="22" fill={hair} />}
            {s.hairStyle === 1 && [30, 42, 54, 66, 72].map((x, i) => <circle key={x} cx={x} cy={i % 2 ? 16 : 20} r="12" fill={hair} />)}
            <circle cx="50" cy="38" r="25" fill={skin} />
            {s.hairStyle === 0 && <path d="M25 36 Q27 11 50 12 Q73 11 75 36 Q62 22 25 36Z" fill={hair} />}
            {s.hairStyle === 2 && <path d="M25 38 Q27 11 50 12 Q73 11 75 38 Q60 22 25 38Z" fill={hair} />}
            {s.acc !== 'shades' ? <><circle cx="41" cy="40" r="3.2" fill="#23303d" /><circle cx="59" cy="40" r="3.2" fill="#23303d" /></> : <><rect x="31" y="35" width="17" height="10" rx="4" fill="#111" /><rect x="52" y="35" width="17" height="10" rx="4" fill="#111" /><rect x="47" y="38" width="6" height="3" fill="#111" /></>}
            <path d="M41 49 Q50 57 59 49" fill="none" stroke="#23303d" strokeWidth="3" strokeLinecap="round" />
            {s.acc === 'bow' && <path d="M50 68 l-11 -6 v12z M50 68 l11 -6 v12z" fill="#e63946" />}
            {s.acc === 'chain' && <path d="M38 68 Q50 86 62 68" fill="none" stroke="#ffd23f" strokeWidth="4" />}
            {s.acc === 'badge' && <text x="34" y="92" fontSize="15">⭐</text>}
            {s.hat === 'cap' && <><path d="M25 26 Q50 -2 75 26Z" fill="#3a86ff" /><rect x="58" y="22" width="26" height="6" rx="3" fill="#2a6ad6" /></>}
            {s.hat === 'crown' && <path d="M28 18 L32 -2 L42 10 L50 -4 L58 10 L68 -2 L72 18Z" fill="#ffd23f" stroke="#e0a800" strokeWidth="2" />}
            {s.hat === 'party' && <path d="M50 -12 L68 18 L32 18Z" fill="#b388ff" stroke="#fff" strokeWidth="2" strokeDasharray="4 4" />}
            {s.hat === 'cowboy' && <><ellipse cx="50" cy="18" rx="36" ry="7" fill="#a56a3a" /><path d="M32 18 Q34 0 50 2 Q66 0 68 18Z" fill="#b97b46" /></>}
            {s.gift && <text x="72" y="130" fontSize="28">{ITEMS.find(i => i.id === s.gift)?.emoji}</text>}
        </g>
    </svg>;
}

function Pad({ label, aria, input, k, cls }: { label: string; aria: string; input: React.MutableRefObject<Input>; k: 'left' | 'right' | 'gas' | 'brake'; cls: string }) {
    const [on, setOn] = useState(false);
    const set = (v: boolean) => { input.current[k] = v; setOn(v); };
    return <button type="button" aria-label={aria} className={`td-pad ${cls}${on ? ' is-on' : ''}`}
        onPointerDown={e => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ } set(true); }}
        onPointerUp={() => set(false)} onPointerCancel={() => set(false)} onLostPointerCapture={() => set(false)}
        onContextMenu={e => e.preventDefault()}>{label}</button>;
}
const Swatches = ({ label, list, value, onPick }: { label: string; list: string[]; value: number; onPick: (i: number) => void }) =>
    <div className="td-colors" role="group" aria-label={label}><span>{label}</span>{list.map((c, i) => <button key={c} type="button" aria-label={`${label} ${i + 1}`} aria-pressed={i === value} className={`td-swatch${i === value ? ' is-on' : ''}`} style={{ background: c }} onClick={() => onPick(i)} />)}</div>;
const Chips = ({ label, opts, value, onPick }: { label: string; opts: string[]; value: number; onPick: (i: number) => void }) =>
    <div className="td-colors" role="group" aria-label={label}><span>{label}</span>{opts.map((o, i) => <button key={o} type="button" aria-pressed={i === value} className={`td-tab${i === value ? ' is-on' : ''}`} onClick={() => onPick(i)}>{o}</button>)}</div>;
const ChipsV = ({ label, opts, value, onPick }: { label: string; opts: [string, string][]; value: string | boolean; onPick: (v: string) => void }) =>
    <div className="td-colors" role="group" aria-label={label}><span>{label}</span>{opts.map(([v, n]) => <button key={n} type="button" aria-pressed={v === value} className={`td-tab${v === value ? ' is-on' : ''}`} onClick={() => onPick(v)}>{n}</button>)}</div>;

const PLAY = typeof location !== 'undefined' && location.href.includes('play=1');
type Mission = { text: string; key: string; target: number; abs?: boolean };
type Chapter = { title: string; emoji: string; story: string; missions: Mission[]; reward: number };
const CHAPTERS: Chapter[] = [
    { title: 'Hello, town!', emoji: '🤖', story: 'Zippy the robot is new in town. Help Zippy learn the roads by driving around and collecting shiny stars.', missions: [{ text: 'Collect 5 stars', key: 'stars', target: 5 }, { text: 'Drive 800 m', key: 'driven', target: 800 }], reward: 60 },
    { title: 'Pizza party', emoji: '🍕', story: 'Everyone in town is hungry! Open the phone, take a pizza job and bring the pizza while it is warm.', missions: [{ text: 'Deliver 2 pizzas', key: 'pizza', target: 2 }, { text: 'Finish 3 jobs', key: 'jobs', target: 3 }], reward: 100 },
    { title: 'Parcel day', emoji: '📦', story: 'Captain Whiskers the cat has parcels and groceries for the neighbours. Can you help?', missions: [{ text: 'Deliver 2 parcels', key: 'parcel', target: 2 }, { text: 'Deliver 1 grocery bag', key: 'grocery', target: 1 }], reward: 150 },
    { title: 'A home of your own', emoji: '🏠', story: 'You have earned coins! Save up and buy Sunny Cottage from the Homes app.', missions: [{ text: 'Own a house', key: 'homes', target: 1, abs: true }], reward: 200 },
    { title: 'The cheeky cake car', emoji: '🍰', story: 'A silly cake car is zooming around town. Take the police car for a fun chase. Nobody gets hurt, just catch it for a high five.', missions: [{ text: 'Catch the cake car once', key: 'caught', target: 1 }], reward: 200 },
    { title: 'Town explorer', emoji: '🗺️', story: 'Last chapter! Visit new places around town and grow to level 3. Then you are a real town explorer.', missions: [{ text: 'Visit 5 places', key: 'visits', target: 5, abs: true }, { text: 'Reach level 3', key: 'level', target: 3, abs: true }], reward: 300 },
];
type App = 'home' | 'story' | 'jobs' | 'map' | 'shop' | 'paint' | 'style' | 'goals' | 'calls' | 'games' | 'homes';
const APPS: [App, string, string][] = [['jobs', '💼', 'Jobs'], ['map', '🗺️', 'Map'], ['shop', '🛍️', 'Shop'], ['paint', '🎨', 'Paint'], ['style', '🧑‍🎤', 'Style'], ['goals', '✅', 'Goals'], ['calls', '📞', 'Calls'], ['games', '🎮', 'Games'], ['homes', '🏠', 'Homes'], ['story', '📖', 'Story']];
type ShopTab = 'veh' | Item['kind'];

type Hit = { label: string; x: number; y: number };
function MapApp({ handle, homes, onGo }: { handle: React.MutableRefObject<GameHandle | null>; homes: string[]; onGo: () => void }) {
    const cv = useRef<HTMLCanvasElement>(null);
    const st = useRef<{ scale: number; cx: number; cy: number; follow: boolean; pin: Hit | null }>({ scale: 0.012, cx: 0, cy: 0, follow: true, pin: null });
    const ptr = useRef(new Map<number, { x: number; y: number }>());
    const mv = useRef({ moved: 0, d0: 0, s0: 0 });
    const [pin, setPin] = useState<Hit | null>(null);
    const [q, setQ] = useState(''), [res, setRes] = useState<Hit[]>([]), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
    const draw = () => {
        const sn = handle.current?.snapshot(), c = cv.current; if (!sn || !c) return;
        const s = st.current; if (s.follow) { s.cx = sn.x; s.cy = sn.y; }
        drawStaticMap(c, s.cx, s.cy, s.scale, sn, sn.target, sn.route, homes, sn.parked);
        if (s.pin) { const g = c.getContext('2d')!, W = c.clientWidth, H = c.clientHeight; g.font = '28px system-ui'; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText('📍', W / 2 + (s.pin.x - s.cx) * s.scale, H / 2 + (s.pin.y - s.cy) * s.scale + 4); }
    };
    useEffect(() => { draw(); const id = setInterval(draw, 600); return () => clearInterval(id); }, [homes.length]);
    const zoom = (f: number) => { st.current.scale = Math.max(0.003, Math.min(0.07, st.current.scale * f)); draw(); };
    const place = (h: Hit) => { st.current.pin = h; st.current.follow = false; st.current.cx = h.x; st.current.cy = h.y; setPin(h); draw(); };
    const world = (e: React.PointerEvent) => { const r = cv.current!.getBoundingClientRect(), s = st.current; return { x: s.cx + (e.clientX - r.left - r.width / 2) / s.scale, y: s.cy + (e.clientY - r.top - r.height / 2) / s.scale }; };
    const dist = () => { const p = [...ptr.current.values()]; return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); };
    const onDown = (e: React.PointerEvent) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ } ptr.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); mv.current.moved = 0; if (ptr.current.size === 2) { mv.current.d0 = dist(); mv.current.s0 = st.current.scale; } };
    const onMove = (e: React.PointerEvent) => {
        const p = ptr.current.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; mv.current.moved += Math.abs(dx) + Math.abs(dy);
        const s = st.current;
        if (ptr.current.size === 2) { s.scale = Math.max(0.003, Math.min(0.07, mv.current.s0 * dist() / Math.max(10, mv.current.d0))); }
        else if (mv.current.moved > 8) { s.follow = false; s.cx -= dx / s.scale; s.cy -= dy / s.scale; }
        draw();
    };
    const onUp = (e: React.PointerEvent) => {
        const had = ptr.current.size === 1 && mv.current.moved < 8; ptr.current.delete(e.pointerId);
        if (had) { const w = world(e), near = POIS.filter(p => Math.hypot(p.x - w.x, p.y - w.y) < 28 / st.current.scale).sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y))[0]; place(near ? { label: near.name, x: near.x, y: near.y } : { label: 'Chosen spot', x: w.x, y: w.y }); }
    };
    const search = async () => {
        const t = q.trim(); if (!t) return; setBusy(true); setMsg(''); setRes([]);
        const low = t.toLowerCase();
        const words = low.split(/[\s,]+/).filter(w => w.length > 1), match = (n: string) => { const l = n.toLowerCase(); return words.length > 0 && words.every(w => l.includes(w)); };
        const local: Hit[] = [...POIS.filter(p => match(p.name)).slice(0, 6).map(p => ({ label: `${p.emoji} ${p.name}`, x: p.x, y: p.y })), ...STREETS.filter(([n]) => match(n)).slice(0, 6).map(([n, x, y]) => ({ label: `🛣️ ${n}`, x, y })), ...VILLAS.filter(v => match(v.name)).map(v => ({ label: `${v.emoji} ${v.name} (house)`, x: v.x, y: v.y }))];
        const all = local; setRes(all); if (!all.length) setMsg('Nothing found. Try a shop, area or street name.'); else if (all.length) place(all[0]); setBusy(false);
    };
    const go = (h: Hit) => { handle.current?.setDest(h.x, h.y, h.label.replace(/^[^\w]+/, '').slice(0, 30)); onGo(); };
    return <div>
        <div className="td-search"><input className="td-input" placeholder="Search a place or address" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') search(); }} aria-label="Search place or address" /><button type="button" className="td-btn td-buy" style={{ width: 84 }} onClick={search}>{busy ? '...' : 'Search'}</button></div>
        {msg && <p className="td-small">{msg}</p>}
        {res.length > 0 && <div className="td-list" style={{ marginBottom: 8 }}>{res.map((h, i) => <div key={i} className="td-row" style={{ minHeight: 44 }}><button type="button" className="td-link" onClick={() => place(h)}>{h.label}</button><button type="button" className="td-btn td-buy" style={{ width: 64, minHeight: 36 }} onClick={() => go(h)}>Go</button></div>)}</div>}
        <div className="td-mapwrap"><canvas ref={cv} className="td-mapcv" aria-label="Map of the town" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={e => ptr.current.delete(e.pointerId)} />
            <div className="td-zoom"><button type="button" aria-label="Zoom in" onClick={() => zoom(1.6)}>+</button><button type="button" aria-label="Zoom out" onClick={() => zoom(1 / 1.6)}>−</button><button type="button" aria-label="Centre on me" onClick={() => { st.current.follow = true; draw(); }}>◎</button></div></div>
        {pin && <div className="td-note">📍 {pin.label.replace(/^[^\w]+/, "")}<button type="button" className="td-btn td-buy" onClick={() => go(pin)}>Navigate here</button></div>}
        {handle.current?.snapshot().dest && <button type="button" className="td-btn td-red" onClick={() => { handle.current?.clearDest(); draw(); }}>Stop navigation</button>}
        <p className="td-small">Pinch or use + and − to zoom, drag to move, tap to drop a pin. Blue arrow is you, pink line is the route. Roads and search: © OpenStreetMap contributors.</p></div>;
}

// Houses are drawn here in the game's flat style. Nothing photographic: no real building,
// no real address, and no network request for pictures.
const encSave = (o: any) => { try { return 'TT2-' + btoa(unescape(encodeURIComponent(JSON.stringify(o)))); } catch { return ''; } };
const decSave = (t: string): any => { const c = t.replace(/\s+/g, '').replace(/^TT2-/, ''); const o = JSON.parse(decodeURIComponent(escape(atob(c)))); return o && typeof o.money === 'number' ? o : null; };
const HOUSE_WALLS = ['#f2c46b', '#8fc7e8', '#b8d99a', '#e8a2a2', '#c9b8e8'];
function HouseArt({ seed }: { seed: number }) {
    const wall = HOUSE_WALLS[seed % HOUSE_WALLS.length];
    const roof = seed % 3 === 0 ? '#c96f4a' : seed % 3 === 1 ? '#8a6a4f' : '#5f7f9a';
    const two = seed % 2 === 0;
    const top = two ? 30 : 38, peak = two ? 12 : 22;
    return (
        <svg viewBox="0 0 120 80" role="img" aria-label="Illustrated house" className="td-house">
            <rect x="0" y="0" width="120" height="80" fill="#dff0f7" />
            <circle cx="100" cy="15" r="9" fill="#ffe9a8" />
            <rect x="0" y="62" width="120" height="18" fill="#9fd98a" />
            <rect x="18" y={top} width="84" height={62 - top} fill={wall} />
            <polygon points={`12,${top} 60,${peak} 108,${top}`} fill={roof} />
            <rect x="52" y={top + 16} width="16" height={46 - top} fill="#7a5a44" />
            <rect x="28" y={top + 6} width="14" height="10" fill="#ffffff" opacity="0.85" />
            <rect x="78" y={top + 6} width="14" height="10" fill="#ffffff" opacity="0.85" />
            {seed % 4 === 0 ? <g><rect x="10" y="46" width="4" height="18" fill="#7a5a44" /><circle cx="12" cy="42" r="9" fill="#4f9b5a" /></g> : null}
        </svg>
    );
}
function MemoryGame({ onWin }: { onWin: () => void }) {
    const [cards, setCards] = useState<{ e: string; open: boolean; done: boolean }[]>([]);
    const [pickd, setPickd] = useState<number[]>([]);
    const [won, setWon] = useState(false);
    const reset = () => { const e = ['🍕', '🚗', '🎈', '🧸', '⭐', '🍦']; setCards([...e, ...e].sort(() => Math.random() - 0.5).map(x => ({ e: x, open: false, done: false }))); setPickd([]); setWon(false); };
    useEffect(reset, []);
    const tap = (i: number) => {
        if (cards[i].open || cards[i].done || pickd.length === 2) return;
        const cs = cards.map((c, j) => (j === i ? { ...c, open: true } : c)), p = [...pickd, i]; setCards(cs); setPickd(p);
        if (p.length === 2) setTimeout(() => {
            const [a, b] = p, m = cs[a].e === cs[b].e, n = cs.map((c, j) => (j === a || j === b ? { ...c, open: m, done: m } : c));
            setCards(n); setPickd([]); if (n.every(c => c.done)) { setWon(true); onWin(); }
        }, 700);
    };
    return <div><div className="td-memgrid">{cards.map((c, i) => <button key={i} type="button" className="td-mem" onClick={() => tap(i)}>{c.open || c.done ? c.e : '❓'}</button>)}</div>
        {won && <p className="td-note">You matched them all! +20 coins</p>}<button type="button" className="td-btn" onClick={reset}>New game</button></div>;
}
function StarTap({ onWin }: { onWin: (n: number) => void }) {
    const [cell, setCell] = useState(4), [score, setScore] = useState(0), [left, setLeft] = useState(0), [run, setRun] = useState(false);
    useEffect(() => { if (!run) return; const id = setInterval(() => setLeft(l => l - 1), 1000); return () => clearInterval(id); }, [run]);
    useEffect(() => { if (run && left <= 0) { setRun(false); onWin(score); } }, [left, run]);
    const tap = (i: number) => { if (!run || i !== cell) return; setScore(s => s + 1); let n = cell; while (n === cell) n = Math.floor(Math.random() * 9); setCell(n); };
    return <div><p className="td-small">Tap the star as fast as you can for 15 seconds.</p><div className="td-memgrid td-3">{Array.from({ length: 9 }, (_, i) => <button key={i} type="button" className="td-mem" onClick={() => tap(i)}>{run && i === cell ? '⭐' : ''}</button>)}</div>
        <p className="td-note">{run ? `Time ${left}s   Stars ${score}` : left <= 0 && score > 0 ? `You got ${score} stars! +${Math.min(30, score * 2)} coins` : 'Ready?'}</p>
        <button type="button" className="td-btn" onClick={() => { setScore(0); setLeft(15); setRun(true); }}>{run ? 'Go go go!' : 'Start'}</button></div>;
}

const CALL_REPLIES: Record<string, string[]> = {
    F: ['Hello! We just made fresh pizza. Come get it and I will tell you the secret recipe: more cheese.', 'Yum line! Today we have 7 flavours and 0 broccoli.'],
    K: ['Welcome to the shop! Everything today costs a smile.', 'We have shiny things and soft things. Drop by!'],
    M: ['Fresh mangoes today! Mind the bananas, they slip.'],
    H: ['Health tip: drink water, wave to friends, sleep well. Bye bye!'],
    G: ['Tank full of pretend petrol, ready when you are!'],
};
function CallsApp({ onCall }: { onCall: () => void }) {
    const contacts = useRef([{ name: 'Zippy the Robot', emoji: '🤖', k: 'Z' }, { name: 'Captain Whiskers', emoji: '🐱', k: 'Z' }, ...['F', 'K', 'M', 'H', 'G'].flatMap(k => POIS.filter(p => p.k === k).slice(0, 2).map(p => ({ name: p.name, emoji: p.emoji, k: p.k })))]);
    const [on, setOn] = useState<{ name: string; emoji: string; text: string; ring: boolean } | null>(null);
    const call = (c: { name: string; emoji: string; k: string }) => {
        const pool = c.k === 'Z' ? [c.name.startsWith('Zippy') ? 'Beep boop! Tip: stars give coins, jobs give more coins. Drive safe, little legend.' : 'Meow! Tip: the police car catches the cheeky cake car faster. Purr.'] : CALL_REPLIES[c.k] || ['Hello!'];
        setOn({ name: c.name, emoji: c.emoji, text: pool[Math.floor(Math.random() * pool.length)], ring: true });
        setTimeout(() => { setOn(o => (o ? { ...o, ring: false } : o)); onCall(); }, 1800);
    };
    if (on) return <div className="td-call"><div className="td-emoji" style={{ fontSize: 64 }}>{on.emoji}</div><strong>{on.name}</strong><p>{on.ring ? 'Ringing...' : on.text}</p><button type="button" className="td-btn td-red" onClick={() => setOn(null)}>Hang up</button><p className="td-small">A pretend call. Nothing is really dialled or sent.</p></div>;
    return <div className="td-list">{contacts.current.map((c, i) => <button key={i} type="button" className="td-row" onClick={() => call(c)}><span className="td-emoji" style={{ fontSize: 26 }}>{c.emoji}</span><span>{c.name}</span><span>📞</span></button>)}<p className="td-small">Pretend calls only. Made-up shop names, made-up answers.</p></div>;
}

function Game() {
    const stage = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null);
    const input = useRef<Input>({ left: false, right: false, gas: false, brake: false, tilt: null });
    const handle = useRef<GameHandle | null>(null);
    const lsSave = useLocalState<Save>('tinytown.save.v2', DEFAULT);
    const mem = useState<Save>(() => { try { if (PLAY && window.name.startsWith('tt:')) return JSON.parse(window.name.slice(3)); } catch { /* ignore */ } return DEFAULT; });
    const save = PLAY ? mem[0] : lsSave[0];
    const setSave: (v: Save) => void = PLAY ? (v: Save) => { try { window.name = 'tt:' + JSON.stringify(v); } catch { /* ignore */ } mem[1](v); } : (lsSave[1] as any);
    const saved = PLAY ? { ready: true } : lsSave[2];
    const s: Save = { ...DEFAULT, ...save, set: { ...DEFAULT.set, ...(save?.set || {}) }, base: { ...(save?.base || {}) }, custom: { ...DEFAULT.custom, ...(save?.custom || {}) }, stats: { ...(save?.stats || {}) } };
    const sRef = useRef(s); sRef.current = s;
    const pend = useRef({ coins: 0, xp: 0, stats: {} as Record<string, number>, tried: [] as string[], visits: [] as string[] });
    const [app, setApp] = useState<App | null>(null);
    const [tab, setTab] = useState<ShopTab>('veh');
    const [note, setNote] = useState('');
    const [jobs, setJobs] = useState<Job[]>([]);
    const [barOpen, setBarOpen] = useState(false), [sndMsg, setSndMsg] = useState(''), [autoB, setAutoB] = useState(''), [netMsg, setNetMsg] = useState(''), [big, setBig] = useState(false), [tall] = useState(false), [tilt, setTilt] = useState(false), [walk, setWalk] = useState(false), [toast, setToast] = useState('');
    const [, bump] = useState(0);
        const [menu, setMenu] = useState<null | 'main' | 'settings' | 'story' | 'cars' | 'save'>('main');
    const [wx, setWx] = useState({ weather: 'sun', night: false });
    const [live, setLive] = useState<{ aqi: number | null; rain: boolean; fog: boolean; wind: number; ok: boolean }>({ aqi: null, rain: false, fog: false, wind: 0, ok: false });
    // The air in the game is a made-up number, not a reading from anywhere.
    const GAME_AQI = 140;
    const [aqiMan, setAqiMan] = useState(GAME_AQI);
    const effAqi = aqiMan, effWx = wx.weather;
    const aqiBand = (v: number | null) => (v == null ? '' : v <= 50 ? 'Good' : v <= 100 ? 'Moderate' : v <= 150 ? 'Unhealthy for some' : v <= 200 ? 'Unhealthy' : v <= 300 ? 'Very unhealthy' : 'Hazardous');
    useEffect(() => { handle.current?.setTuning({ weather: effWx, night: wx.night, haze: effAqi == null ? 0 : Math.max(0, Math.min(1, (effAqi - 80) / 260)), wind: 0 }); }, [wx, effWx, effAqi]);
    const [confirmReset, setConfirmReset] = useState(false), [codeIn, setCodeIn] = useState('');
    const [land, setLand] = useState(false), [landOk, setLandOk] = useState(false);
    useEffect(() => { const m = window.matchMedia('(orientation: landscape) and (max-height: 520px)'); const f = () => setLand(m.matches); f(); m.addEventListener?.('change', f); return () => m.removeEventListener?.('change', f); }, []);

    const pendXp = () => sRef.current.xp + pend.current.xp;
    const look = (): Look => { const x = sRef.current; return { skin: SKINS[x.skin], hair: HAIRC[x.hairColor], hairStyle: x.hairStyle, shirt: SHIRTC[x.shirtColor], pants: PANTSC[x.pantsColor], shoes: SHOEC[x.shoeColor], hat: x.hat, acc: x.acc, gift: x.gift, outfit: x.shirt, build: [0.9, 1, 1.12][x.build] }; };
    const car = () => VEHICLES.find(v => v.id === sRef.current.car) || VEHICLES[1];
    useEffect(() => {
        const h = startGame(cv.current!, input.current, {
            getCar: car, getColor: () => sRef.current.color, getCustom: () => sRef.current.custom, getLook: look,
            getMoney: () => sRef.current.money + pend.current.coins, getXp: () => levelOf(pendXp()), getHomes: () => sRef.current.homes,
            onEvent: (e: GameEvent) => {
                const p = pend.current;
                if (e.type === 'earn') { p.coins += e.coins; p.xp += e.xp; }
                else if (e.type === 'stat') p.stats[e.key] = (p.stats[e.key] || 0) + e.v;
                else if (e.type === 'try') p.tried.push(e.id);
                else if (e.type === 'visit') p.visits.push(e.name);
            },
        });
        handle.current = h; (window as any).__g = h;
        const map: Record<string, keyof Input> = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'gas', w: 'gas', ArrowDown: 'brake', s: 'brake' };
        const typing = () => ['INPUT', 'TEXTAREA'].includes((document.activeElement as HTMLElement | null)?.tagName || '');
        const down = (e: KeyboardEvent) => { if (typing()) return; if (e.key === 'f' || e.key === 'F') { fullRef.current(); return; } if (e.key === 'm' || e.key === 'M') { setApp(x => (x === 'map' ? null : 'map')); return; } if (e.key === 'h' || e.key === 'H') { h.honk(); return; } if (e.key === 'Shift') { (input.current as any).boost = true; return; } if (e.key === ' ') { input.current.brake = true; e.preventDefault(); return; } if (e.key === 'e' || e.key === 'Enter') { toggleFoot(); return; } if (e.key === 'p' || e.key === 'Tab') { e.preventDefault(); setApp(a => (a ? null : 'home')); return; } const k = map[e.key]; if (k) { (input.current as any)[k] = true; e.preventDefault(); } };
        const up = (e: KeyboardEvent) => { if (e.key === 'Shift') (input.current as any).boost = false; if (e.key === ' ') input.current.brake = false; const k = map[e.key]; if (k) (input.current as any)[k] = false; };
        window.addEventListener('keydown', down); window.addEventListener('keyup', up);
        return () => { h.stop(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
    }, []);
    // bank pending earnings and rent into the save
    useEffect(() => {
        const id = setInterval(() => {
            const p = pend.current, cur = sRef.current;
            if (!saved.ready) return;
            const rent = cur.homes.reduce((m, id2) => m + (VILLAS.find(v => v.id === id2)?.price || 0) / 400, 0);
            if (!(p.coins || p.xp || rent || Object.keys(p.stats).length || p.tried.length || p.visits.length)) return;
            const stats = { ...cur.stats }; for (const k in p.stats) stats[k] = (stats[k] || 0) + p.stats[k];
            const before = levelOf(cur.xp)[0];
            const next = { ...cur, money: cur.money + p.coins + Math.round(rent * 2), xp: cur.xp + p.xp, stats, tried: [...new Set([...cur.tried, ...p.tried])], visits: [...new Set([...cur.visits, ...p.visits])] };
            pend.current = { coins: 0, xp: 0, stats: {}, tried: [], visits: [] };
            setSave(next); sRef.current = next;
            const after = levelOf(next.xp)[0]; if (after > before) handle.current?.fanfare(`Level ${after}!`);
        }, 2000);
        return () => clearInterval(id);
    });
    useEffect(() => { handle.current?.setPaused(app !== null || menu !== null); }, [app, menu]);
    useEffect(() => { handle.current?.setTuning({ sound: s.set.sound, steer: s.set.steer, quality: s.set.quality, cam: s.set.cam, music: s.set.music, mode: s.set.mode }); if (stage.current) stage.current.style.setProperty('--tdz', String(s.set.btn)); }, [s.set.sound, s.set.steer, s.set.quality, s.set.cam, s.set.music, s.set.mode, s.set.btn]);
    useEffect(() => {
        if (!PLAY) return;
        const ds = document.documentElement.style, bs = document.body.style;
        ds.overflow = bs.overflow = 'hidden'; bs.position = 'fixed'; bs.inset = '0'; bs.width = '100%'; ds.overscrollBehavior = bs.overscrollBehavior = 'none';
        const tm = (e: TouchEvent) => { if (!(e.target as HTMLElement | null)?.closest?.('.td-phonebody, .td-bar2')) e.preventDefault(); };
        document.addEventListener('touchmove', tm, { passive: false });
        return () => document.removeEventListener('touchmove', tm);
    }, []);
    const exitPlay = () => {
        // A tab the full-page button opened can be closed. A tab that navigated here in place
        // cannot, and history.back() would land on whatever page came before this one, so go
        // to the card view of this same page instead.
        if (window.opener && !window.opener.closed) { try { window.close(); } catch { /* ignore */ } }
        setTimeout(() => {
            try {
                if (window.closed) return;
                const u = new URL(location.href); u.search = ''; u.hash = '';
                location.href = u.toString();
            } catch { /* ignore */ }
        }, 150);
    };
    useEffect(() => { const f = () => setBig(!!document.fullscreenElement || false); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
    // The stage has to fit what is left of the screen after everything above it. Measure its own
    // top instead of guessing a fixed allowance: the intro block changes height with the screen,
    // and the page around the game adds its own header. Re-run whenever the layout can have moved.
    useEffect(() => {
        const el = stage.current; if (!el) return;
        const set = () => {
            const top = el.getBoundingClientRect().top + window.scrollY;
            const viewH = window.innerHeight || (window.screen && window.screen.height) || 900;
            const budget = Math.max(320, Math.min(viewH - 150, 900));
            el.style.setProperty('--tall', budget + 'px');
        };
        set();
        window.addEventListener('resize', set);
        const t1 = setTimeout(set, 400), t2 = setTimeout(set, 1200), t3 = setTimeout(set, 2500);
        return () => { window.removeEventListener('resize', set); clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    }, []);
    useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(''), 3500); return () => clearTimeout(id); }, [toast]);

    const money = s.money + pend.current.coins, [lv] = levelOf(pendXp());
    const upd = (p: Partial<Save>) => { if (saved.ready) { const n = { ...sRef.current, ...p }; sRef.current = n; setSave(n); bump(x => x + 1); } };
    const buy = (price: number, minLevel: number, then: Partial<Save>, what: string) => {
        if (!saved.ready) return;
        if (lv < minLevel) { setNote(`The ${what} unlocks at level ${minLevel}.`); return; }
        const cur = sRef.current, m = cur.money + pend.current.coins;
        if (m < price) { setNote(`You need ${price - m} more coins for the ${what}. Do some jobs!`); return; }
        const n = pend.current.coins; pend.current.coins = 0;
        upd({ money: cur.money + n - price, ...then }); setNote(`Yours! You got the ${what}.`); handle.current?.fanfare('New!');
    };

    const aud = useRef<HTMLAudioElement | null>(null);
    const [stations, setStations] = useState<{ name: string; url: string; lang: string }[]>([]);
    const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
    const netErr = useRef(''), audLast = useRef(''), wd = useRef<any>(null), got = useRef(false);
    const [radio, setRadio] = useState({ on: false, idx: 0, vol: 0.6 }), [radioMsg, setRadioMsg] = useState('');
    useEffect(() => {
        let dead = false;
        (async () => {
            const out: { name: string; url: string; lang: string }[] = [];
            for (const lang of ['punjabi', 'hindi']) {
                try {
                    const r = await fetch(`https://de1.api.radio-browser.info/json/stations/search?countrycode=IN&language=${lang}&hidebroken=true&hls=false&order=votes&reverse=true&limit=60`);
                    const j = await r.json();
                    for (const x of j) { const u: string = x.url_resolved || ''; if (u.startsWith('https://') && (IOS ? /^mp3$/i : /^(mp3|aac|aac\+)$/i).test(String(x.codec || '')) && !/m3u8|ogg|opus|\.pls|\.m3u$/i.test(u) && !/vancouver|canada|usa|uk\b/i.test(String(x.name)) && !out.some(o => o.url === u) && out.filter(o => o.lang === lang).length < 5) out.push({ name: String(x.name || '').trim().slice(0, 26), url: u, lang }); }
                } catch (e: any) { netErr.current = 'Station list call failed: ' + String(e && e.message || e); }
            }
            if (!out.length && !IOS) out.push({ name: 'Radio Maharani (built-in fallback)', url: 'https://streamasiacdn.atc-labs.com/radiomaharani.aac', lang: 'hindi' });
            try { if (document.createElement('audio').canPlayType('application/vnd.apple.mpegurl')) out.push({ name: 'AIR Punjabi (iPhone only)', url: 'https://air.pc.cdn.bitgravity.com/air/live/pbaudio138/chunklist.m3u8', lang: 'punjabi' }); } catch { /* no */ }
            if (!dead) setStations(out);
        })();
        return () => { dead = true; };
    }, []);
    useEffect(() => { const id = setInterval(() => { const i = handle.current?.autoInfo?.(); setAutoB(i ? (i.on ? '🤖 Auto: ' + i.why + '. Tap here to stop' : (i.why && /^(stopped|finished)/.test(i.why) ? '🤖 ' + i.why : '')) : ''); }, 400); return () => clearInterval(id); }, []);
    const tries = useRef(0);
    const radioGo = (on: boolean, idx: number, vol = radio.vol) => {
        const st = stations[idx]; if (!st) { setRadioMsg('No radio stations loaded. ' + (netErr.current || 'unknown error')); return; }
        if (!aud.current) aud.current = new Audio();
        const a = aud.current; (window as any).__aud = a; a.volume = vol; a.preload = 'none';
        a.onerror = () => { const er = a.error; audLast.current = 'code ' + (er ? er.code : '?') + ' ' + (er && er.message ? er.message : '') + ' | ' + st.name + ' | ' + a.src.slice(0, 70); setRadioMsg('Audio error ' + audLast.current);  if (tries.current < stations.length - 1) { tries.current++; setRadioMsg('Failed (' + audLast.current.slice(0, 40) + '), trying next...'); radioGo(true, (idx + 1) % stations.length); } else setRadioMsg('No station would play. Last error: ' + audLast.current); };
        a.onplaying = () => { got.current = true; tries.current = 0; setRadioMsg('Now playing: ' + st.name); };
        if (wd.current) clearTimeout(wd.current); if (on) { got.current = false; wd.current = setTimeout(() => { if (got.current) return; audLast.current = 'timeout 8s, no audio data (readyState ' + a.readyState + ', networkState ' + a.networkState + ') | ' + st.name; if (tries.current < stations.length - 1) { tries.current++; setRadioMsg('No sound from ' + st.name + ' after 8 s, trying next...'); radioGo(true, (idx + 1) % stations.length); } else setRadioMsg('No station gave sound. Last: ' + audLast.current); }, 8000); } if (on) { if (a.dataset.u !== st.url) { a.src = st.url; a.dataset.u = st.url; try { a.load(); } catch { /* ignore */ } } setRadioMsg('Starting ' + st.name + '...'); const pr = a.play(); if (pr) pr.catch((e: any) => { audLast.current = 'play() ' + String(e && e.name) + ' ' + String(e && e.message); if (e && e.name === 'NotSupportedError' && tries.current < stations.length - 1) { tries.current++; setRadioMsg('Format not supported here, trying next station...'); radioGo(true, (idx + 1) % stations.length); return; } setRadioMsg('Could not start: ' + audLast.current + '. Tap radio again. Check volume and the silent switch.'); }); } else { a.pause(); setRadioMsg(''); }
        setRadio({ on, idx, vol });
    };
    useEffect(() => { const a = aud.current; if (!a || !radio.on) return; if (walk || menu) a.pause(); else a.play().catch(() => {}); }, [walk, menu]);
    const nextStation = (d: number) => { if (stations.length) radioGo(true, (radio.idx + d + stations.length) % stations.length); else radioGo(true, 0); };
    const takeCar = () => { const col = handle.current?.takeNearbyCar(); if (col) { upd({ color: col }); setWalk(false); setToast('Hopped into a town car! 🚕'); setTimeout(() => setToast(''), 1800); } else { setToast('No car close by. Drive up to one.'); setTimeout(() => setToast(''), 1800); } };
    const toggleFoot = () => { const r = handle.current?.toggleFoot(); setWalk(r === 'walk'); };
    const fullRef = useRef<() => void>(() => {});
    const doFull = () => {
        const el = stage.current as any;
        if (document.fullscreenElement) { document.exitFullscreen?.(); return; }
        const toFullPage = () => {
            if (PLAY) { setToast('This already fills the screen. On iPhone, tap Share then Add to Home Screen to hide the Safari bars.'); return; }
            openFull();
        };
        if (document.fullscreenEnabled && el?.requestFullscreen) { try { el.requestFullscreen().then(() => setBig(true)).catch(toFullPage); } catch { toFullPage(); } } else toFullPage();
    };
    fullRef.current = doFull;
    const openFull = () => {
        const base = location.href.split('#')[0], u = base + (base.includes('?') ? '&' : '?') + 'play=1';
        const w = window.open(u, '_blank');
        // Pop-up blockers are common on phones and inside in-app browsers. The button says
        // full page, so give the user the full page: take over this tab rather than sending
        // them to a browser setting they may not be able to find.
        if (!w) location.href = u;
    };
    const gotOri = useRef(false);
    const oriBase = useRef<{ b: number; g: number; n: number; sb: number; sg: number } | null>(null);
    const tiltFail = () => { input.current.tilt = null; setTilt(false); window.removeEventListener('deviceorientation', onOri); setToast(PLAY ? 'This phone sent no tilt data. Swipe left or right on the screen to steer, or use the arrows.' : 'Your browser blocks tilt inside this embedded page. Tap Full page to use tilt there. You can also swipe left or right on the screen to steer.'); };
    const doTilt = async () => {
        if (tilt) { input.current.tilt = null; oriBase.current = null; setTilt(false); window.removeEventListener('deviceorientation', onOri); return; }
        try {
            const D = (window as any).DeviceOrientationEvent;
            if (!D) throw new Error('none');
            if (typeof D.requestPermission === 'function') { const r = await D.requestPermission(); if (r !== 'granted') throw new Error('denied'); }
            gotOri.current = false; oriBase.current = null; window.addEventListener('deviceorientation', onOri); setTilt(true);
            setTimeout(() => { if (!gotOri.current) tiltFail(); else setToast('Tilt on. Hold the phone however you like, then tip it left or right to steer. Hold GO to drive.'); }, 1500);
        } catch { tiltFail(); }
    };
    const onOri = (e: DeviceOrientationEvent) => {
        if (e.gamma == null && e.beta == null) return; gotOri.current = true;
        const b = e.beta ?? 0, g = e.gamma ?? 0;
        const base = oriBase.current;
        if (!base) { oriBase.current = { b, g, n: 1, sb: b, sg: g }; return; }
        if (base.n < 8) { base.n++; base.sb += b; base.sg += g; base.b = base.sb / base.n; base.g = base.sg / base.n; }
        const so = (typeof screen !== 'undefined' ? (screen as any).orientation : null);
        const ang = so && typeof so.angle === 'number' ? so.angle : ((window as any).orientation || 0);
        const rad = ang * Math.PI / 180;
        const db = b - base.b, dg = g - base.g;
        const roll = dg * Math.cos(rad) + db * Math.sin(rad);
        const a = Math.abs(roll), dead = 3;
        input.current.tilt = a <= dead ? 0 : Math.sign(roll) * Math.min(1, (a - dead) / 27);
    };
    const jsR = useRef<{ id: number; ox: number; oy: number; gas: boolean; brake: boolean } | null>(null);
    const lkR = useRef<{ id: number; x: number } | null>(null);
    const [joy, setJoy] = useState<{ x: number; y: number } | null>(null);
    const knob = useRef<HTMLElement | null>(null);
    const swDown = (e: React.PointerEvent) => {
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* ignore */ }
        if (e.clientX - r.left < r.width / 2) { if (!jsR.current) { jsR.current = { id: e.pointerId, ox: e.clientX, oy: e.clientY, gas: false, brake: false }; setJoy({ x: e.clientX - r.left, y: e.clientY - r.top }); } }
        else if (!lkR.current) lkR.current = { id: e.pointerId, x: e.clientX };
    };
    const swMove = (e: React.PointerEvent) => {
        const j = jsR.current;
        if (j && j.id === e.pointerId) {
            let dx = e.clientX - j.ox, dy = e.clientY - j.oy; const m = Math.hypot(dx, dy), R = 46; if (m > R) { dx = dx / m * R; dy = dy / m * R; }
            const nx2 = dx / R, ny2 = dy / R, ax = Math.abs(nx2);
            if (!tilt) input.current.tilt = ax < 0.12 ? 0 : Math.sign(nx2) * Math.min(1, Math.pow((ax - 0.12) / 0.88, 1.3) * 1.1);
            j.gas = ny2 < -0.22; j.brake = ny2 > 0.3; input.current.jgas = j.gas; input.current.jbrake = j.brake; input.current.throttle = j.gas ? Math.min(1, (-ny2 - 0.1) / 0.8) : undefined;
            if (knob.current) knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
        }
        const l = lkR.current;
        if (l && l.id === e.pointerId) { input.current.look = Math.max(-1.7, Math.min(1.7, (input.current.look || 0) + (e.clientX - l.x) * 0.012 * sRef.current.set.look)); l.x = e.clientX; }
    };
    const swUp = (e: React.PointerEvent) => {
        const j = jsR.current;
        if (j && j.id === e.pointerId) { input.current.jgas = false; input.current.jbrake = false; input.current.throttle = undefined; if (!tilt) input.current.tilt = null; jsR.current = null; setJoy(null); }
        if (lkR.current && lkR.current.id === e.pointerId) lkR.current = null;
    };
    useEffect(() => { const id = setInterval(() => { if (!lkR.current && input.current.look) { const v = (input.current.look || 0) * 0.86; input.current.look = Math.abs(v) < 0.02 ? 0 : v; } }, 30); return () => clearInterval(id); }, []);
    useEffect(() => () => window.removeEventListener('deviceorientation', onOri), []);

    const curVal = (m: Mission) => { const x = sRef.current; const v = m.key === 'homes' ? x.homes.length : m.key === 'visits' ? x.visits.length : m.key === 'level' ? levelOf(x.xp + pend.current.xp)[0] : (x.stats[m.key] || 0) + (pend.current.stats[m.key] || 0); return m.abs ? v : v - (x.base[m.key] || 0); };
    const storyPanel = () => {
        const ch = CHAPTERS[s.chapter];
        if (!ch) return <div className="td-note">🎉 You finished the whole story, {s.name}! You are a town hero. Keep playing in free roam.</div>;
        const done = ch.missions.every(m => curVal(m) >= m.target);
        return <div className="td-list"><div className="td-small">Chapter {s.chapter + 1} of {CHAPTERS.length}</div><h3 style={{ margin: 0 }}>{ch.emoji} {ch.title}</h3><p style={{ margin: 0 }}>{ch.story}</p>
            {ch.missions.map(m => { const v = Math.max(0, Math.min(m.target, Math.floor(curVal(m)))); return <div key={m.text} className="td-goal"><span className="td-tick">{v >= m.target ? '✅' : '⬜'}</span><div style={{ flex: 1 }}><strong>{m.text}</strong><div className="td-bar"><i style={{ width: `${(v / m.target) * 100}%` }} /></div><div className="td-small">{v} / {m.target}</div></div></div>; })}
            {done ? <button type="button" className="td-btn td-buy" onClick={() => { const x = sRef.current, base: Record<string, number> = { ...x.base }; for (const k of ['stars', 'driven', 'pizza', 'jobs', 'parcel', 'grocery', 'caught']) base[k] = x.stats[k] || 0; upd({ money: x.money + ch.reward, chapter: x.chapter + 1, base }); handle.current?.fanfare('Chapter done!'); }}>🎁 Chapter done! Claim 💰 {ch.reward}</button> : <p className="td-small">Reward: 💰 {ch.reward}. Do the missions by driving, using the phone Jobs app and shopping.</p>}</div>;
    };
    const shopItems = (kind: Item['kind']) => ITEMS.filter(i => i.kind === kind).map(i => {
        const own = s.owned.includes(i.id), cur = (s as any)[kind] as string, on = cur === i.id, locked = lv < i.minLevel;
        return <div key={i.id} className="td-item"><div className="td-emoji" aria-hidden>{i.emoji}</div><div className="td-iname">{i.name}</div>
            {own ? <button type="button" className="td-btn" data-on={on} onClick={() => upd({ [kind]: on && kind !== 'shirt' ? '' : i.id } as Partial<Save>)}>{on ? (kind === 'shirt' ? 'Wearing' : 'Take off') : kind === 'gift' ? 'Hold' : 'Wear'}</button>
                : <button type="button" className="td-btn td-buy" onClick={() => buy(i.price, i.minLevel, { owned: [...s.owned, i.id], [kind]: i.id } as Partial<Save>, i.name)}>{locked ? `🔒 Lv ${i.minLevel}` : `💰 ${i.price}`}</button>}</div>;
    });
    const setCar = (id: string) => { upd({ car: id }); setTimeout(() => handle.current?.swapVehicle(), 0); };
    const openApp = (a: App) => { setApp(a); setNote(''); if (a === 'jobs') setJobs(handle.current?.genJobs(lv) || []); };
    const sn = handle.current?.snapshot();

    const body = () => {
        switch (app) {
            case 'jobs': return <div className="td-list">
                {sn?.job && <div className="td-note">Active: {sn.job.emoji} {sn.job.title}<button type="button" className="td-btn td-red" onClick={() => { handle.current?.cancelJob(); bump(x => x + 1); }}>Cancel job</button></div>}
                {jobs.map(j => { const lock = lv < j.minLevel; return <div key={j.id} className="td-job"><div className="td-emoji" style={{ fontSize: 30 }}>{j.emoji}</div><div style={{ flex: 1 }}><strong>{j.title}</strong><div className="td-small">{j.blurb}</div><div className="td-small">💰 {j.reward}   ⭐ {j.xp} XP   Fast bonus x1.5</div></div>
                    <button type="button" className="td-btn td-buy" style={{ width: 84 }} disabled={lock} onClick={() => { handle.current?.accept(j); setApp(null); }}>{lock ? `Lv ${j.minLevel}` : 'Start'}</button></div>; })}
                <button type="button" className="td-btn" onClick={() => setJobs(handle.current?.genJobs(lv) || [])}>🔄 New jobs</button></div>;
            case 'map': return <MapApp handle={handle} homes={s.homes} onGo={() => setApp(null)} />;
            case 'shop': return <div>
                <div className="td-tabs">{([['veh', '🚗 Vehicles'], ['shirt', '👕 Clothes'], ['hat', '🎩 Hats'], ['acc', '🕶️ Extras'], ['gift', '🎁 Gifts']] as [ShopTab, string][]).map(([k, l]) => <button key={k} type="button" className={`td-tab${tab === k ? ' is-on' : ''}`} onClick={() => { setTab(k); setNote(''); }}>{l}</button>)}</div>
                {note && <p className="td-note" role="status">{note}</p>}
                {tab === 'veh' ? <div className="td-grid">{VEHICLES.map(v => { const own = s.vehicles.includes(v.id), on = s.car === v.id; return <div key={v.id} className="td-item"><div className="td-emoji" aria-hidden>{v.emoji}</div><div className="td-iname">{v.name}</div><div className="td-small">{v.blurb}</div><div className="td-small">Top {Math.round(v.top / 4)} km/h</div>
                    {own ? <button type="button" className="td-btn" data-on={on} onClick={() => setCar(v.id)}>{on ? 'Using' : 'Use this'}</button> : <button type="button" className="td-btn td-buy" onClick={() => buy(v.price, v.minLevel, { vehicles: [...s.vehicles, v.id], car: v.id }, v.name)}>{lv < v.minLevel ? `🔒 Lv ${v.minLevel}` : `💰 ${v.price}`}</button>}</div>; })}</div> : <div className="td-grid">{shopItems(tab)}</div>}</div>;
            case 'paint': return <div><p className="td-small">Customise the car you are using: {car().name}</p>
                <Swatches label="Body colour" list={CARC} value={Math.max(0, CARC.indexOf(s.color))} onPick={i => upd({ color: CARC[i] })} />
                <ChipsV label="Racing stripe" opts={STRIPES} value={s.custom.stripe} onPick={v => upd({ custom: { ...s.custom, stripe: v } })} />
                <ChipsV label="Wheels" opts={WHEELS} value={s.custom.wheels} onPick={v => upd({ custom: { ...s.custom, wheels: v } })} />
                <ChipsV label="Roof" opts={ROOFS} value={s.custom.roof} onPick={v => upd({ custom: { ...s.custom, roof: v } })} />
                <ChipsV label="Neon glow" opts={GLOWS} value={s.custom.glow} onPick={v => upd({ custom: { ...s.custom, glow: v } })} />
                <div className="td-colors"><span>Spoiler</span><button type="button" aria-pressed={s.custom.spoiler} className={`td-tab${s.custom.spoiler ? ' is-on' : ''}`} onClick={() => upd({ custom: { ...s.custom, spoiler: !s.custom.spoiler } })}>{s.custom.spoiler ? 'On' : 'Off'}</button></div>
                <p className="td-small">Police cars keep their police paint. Everything else changes live in the game.</p></div>;
            case 'style': return <div className="td-me"><Avatar s={s} size={210} />
                <label className="td-label">Name<input className="td-input" value={s.name} maxLength={14} onChange={e => upd({ name: e.target.value })} /></label>
                <Swatches label="Skin" list={SKINS} value={s.skin} onPick={i => upd({ skin: i })} />
                <Chips label="Hair" opts={HAIRS} value={s.hairStyle} onPick={i => upd({ hairStyle: i })} /><Swatches label="Hair colour" list={HAIRC} value={s.hairColor} onPick={i => upd({ hairColor: i })} />
                <Swatches label="Shirt colour" list={SHIRTC} value={s.shirtColor} onPick={i => upd({ shirtColor: i })} />
                <Chips label="Trousers" opts={PANTS} value={s.pantsStyle} onPick={i => upd({ pantsStyle: i })} /><Swatches label="Trousers colour" list={PANTSC} value={s.pantsColor} onPick={i => upd({ pantsColor: i })} />
                <Swatches label="Shoes" list={SHOEC} value={s.shoeColor} onPick={i => upd({ shoeColor: i })} /><Chips label="Build" opts={BUILDS} value={s.build} onPick={i => upd({ build: i })} />
                <p className="td-small">Clothes, hats and gifts you own are in Shop. Your look shows up when you walk, ride a bike or drive an F1.</p></div>;
            case 'goals': return <div className="td-list">{GOALS.map(g => { const v = Math.min(g.target, g.val(s)), done = v >= g.target, claimed = s.claimed.includes(g.id); return <div key={g.id} className="td-goal"><span className="td-tick" aria-hidden>{claimed ? '✅' : done ? '🎉' : '⬜'}</span><div style={{ flex: 1 }}><strong>{g.text}</strong><div className="td-bar"><i style={{ width: `${(v / g.target) * 100}%` }} /></div><div className="td-small">{g.target >= 1000 ? `${(v / 1000).toFixed(1)} / ${g.target / 1000} km` : `${v} / ${g.target}`}  Reward 💰 {g.reward}</div></div>
                {done && !claimed ? <button type="button" className="td-btn td-buy" style={{ width: 80 }} onClick={() => { upd({ money: sRef.current.money + g.reward, claimed: [...s.claimed, g.id] }); handle.current?.fanfare('+' + g.reward); }}>Claim</button> : null}</div>; })}</div>;
            case 'calls': return <CallsApp onCall={() => { pend.current.stats.calls = (pend.current.stats.calls || 0) + 1; }} />;
            case 'games': return <div><h4>Memory match</h4><MemoryGame onWin={() => { pend.current.coins += 20; pend.current.stats.mg = (pend.current.stats.mg || 0) + 1; }} /><h4>Star tap</h4><StarTap onWin={n => { if (n > 0) { pend.current.coins += Math.min(30, n * 2); if (n >= 10) pend.current.stats.mg = (pend.current.stats.mg || 0) + 1; } }} /></div>;
            case 'story': return storyPanel();
            case 'homes': return <div><h4 style={{ margin: '4px 0' }}>Houses you can own</h4><div className="td-housegrid">{VILLAS.map((v, i) => { const own = s.homes.includes(v.id); return <div key={v.id} className="td-housecard">
                <div className="td-housethumb"><HouseArt seed={i + v.id.length} /></div>
                <div className="td-houseinfo"><div className="td-iname">{v.name}</div><div className="td-small">Pretend rent: {Math.max(1, Math.round(v.price / 200))} coins a minute</div></div>
                {own ? <button type="button" className="td-btn" data-on onClick={() => { handle.current?.teleport(v.x, v.y); setApp(null); }}>Go home</button> : <button type="button" className="td-btn td-buy" onClick={() => buy(v.price, v.minLevel, { homes: [...s.homes, v.id] }, v.name)}>{lv < v.minLevel ? `🔒 Lv ${v.minLevel}` : `💰 ${v.price}`}</button>}</div>; })}
                {note && <p className="td-note" role="status">{note}</p>}</div>
                <p className="td-small">These houses are made up and drawn here. No photographs and no real addresses.</p></div>;
            default: return <div className="td-apps">{APPS.map(([k, e, n]) => <button key={k} type="button" className="td-app" onClick={() => openApp(k)}><span>{e}</span>{n}</button>)}</div>;
        }
    };

    return <div ref={stage} className={`td-stage${big ? ' is-big' : ''}${tall ? ' is-tall' : ''}`} style={{ ['--tall' as any]: '520px' } as React.CSSProperties}>
        <canvas ref={cv} className="td-canvas" aria-label="Driving game view" onPointerDown={swDown} onPointerMove={swMove} onPointerUp={swUp} onPointerCancel={swUp} />
        {land && !PLAY && !landOk && !app && <div className="td-toast td-land" role="status"><div>Landscape is best in the Full page view, which fills the whole screen.</div><div style={{ display: 'flex', gap: 8, marginTop: 8 }}><button type="button" className="td-btn td-buy" onClick={openFull}>↗ Full page</button><button type="button" className="td-btn" onClick={() => setLandOk(true)}>Not now</button></div></div>}
        {joy && <div className="td-joy" style={{ left: joy.x - 46, top: joy.y - 46 }}><i ref={knob as any} /></div>}
        {toast && <div className="td-toast" role="status">{toast}</div>}
        {autoB && <button type="button" className="td-autob" onClick={() => { handle.current?.setAuto(false); }}>{autoB}</button>}
        {effAqi != null && <div className="td-aqi" role="status">Air {effAqi} · {aqiBand(effAqi)} · made up for the game</div>}
        {radio.on && <div className="td-now" role="status">📻 {radioMsg || (stations[radio.idx]?.name)} <button type="button" aria-label="Volume down" onClick={() => { const v = Math.max(0, +(radio.vol - 0.2).toFixed(1)); if (aud.current) aud.current.volume = v; setRadio(r => ({ ...r, vol: v })); }}>🔉</button><button type="button" aria-label="Volume up" onClick={() => { const v = Math.min(1, +(radio.vol + 0.2).toFixed(1)); if (aud.current) aud.current.volume = v; setRadio(r => ({ ...r, vol: v })); }}>🔊</button></div>}
        {!menu && !app && <div className={`td-bar2${barOpen ? '' : ' is-collapsed'}`}>
            <button type="button" className="td-tab td-hamb" aria-label="Toolbar" aria-expanded={barOpen} onClick={() => setBarOpen(o => !o)}>{barOpen ? '✕' : '⋯'}</button>
            {PLAY && <button type="button" className="td-tab" aria-label="Exit full page" onClick={exitPlay}>↩<span className="lbl"> Exit</span></button>}
            <button type="button" className="td-tab" aria-label="Menu" onClick={() => setMenu('main')}>☰<span className="lbl"> Menu</span></button>
            <button type="button" className={`td-tab${radio.on ? ' is-on' : ''}`} aria-label="Car radio" onClick={() => radioGo(!radio.on, radio.idx)}>📻<span className="lbl"> {radio.on ? (stations[radio.idx]?.name || 'Radio').slice(0, 10) : 'Radio'}</span></button>
            {radio.on && <button type="button" className="td-tab" aria-label="Next station" onClick={() => nextStation(1)}>⏭</button>}
            <button type="button" className="td-tab" aria-label="Take a nearby car" onClick={takeCar}>🚕<span className="lbl"> Take car</span></button>
            <button type="button" className="td-tab" aria-label="Change weather" onClick={() => setWx(w => ({ ...w, weather: w.weather === 'sun' ? 'rain' : w.weather === 'rain' ? 'fog' : 'sun' }))}>{effWx === 'rain' ? '🌧️' : effWx === 'fog' ? '🌫️' : '☀️'}<span className="lbl"> Weather</span></button>
            <button type="button" className="td-tab" aria-label="Day or night" onClick={() => setWx(w => ({ ...w, night: !w.night }))}>{wx.night ? '🌙' : '🌞'}</button>
            <button type="button" className="td-tab" aria-label="Plane" onClick={() => { const r = handle.current?.toggleFly(); if (r === 'plane') setToast('Plane ready! Hold GO to take off'); }}>✈️<span className="lbl"> Fly</span></button>
            <button type="button" className="td-tab" aria-label="Sightseeing flight" onClick={() => { const r = handle.current?.tourFlight(); if (r === 'tour') setWalk(false); }}>🛩️<span className="lbl"> Tour</span></button>
            <button type="button" className="td-tab" aria-label="Auto drive" onClick={() => { const r = handle.current?.setAuto(!handle.current?.auto()); setToast(r === 'on' ? 'Auto-drive on. Touch the controls to take over.' : r === 'nodest' ? 'Pick a destination on the phone map first.' : r === 'off' ? 'Auto-drive off' : 'Get in the car first'); setTimeout(() => setToast(''), 2200); }}>🤖<span className="lbl"> Auto</span></button>
            <button type="button" className="td-tab" aria-label="Save game" onClick={() => setMenu('save')}>💾<span className="lbl"> Save</span></button>
            <button type="button" className="td-tab" aria-label="Phone" onClick={() => setApp(a => (a ? null : 'home'))}>📱<span className="lbl"> Phone</span></button>
            <button type="button" className="td-tab" aria-label={walk ? 'Get in the car' : 'Get out and walk'} onClick={toggleFoot}>{walk ? '🚗' : '🚶'}<span className="lbl">{walk ? ' Get in' : ' Get out'}</span></button>
            <button type="button" className={`td-tab${tilt ? ' is-on' : ''}`} aria-label="Tilt steering" onClick={doTilt}>📐<span className="lbl"> Tilt</span></button>
            {!PLAY && <button type="button" className="td-tab td-keep" aria-label="Open the full page, full screen version" onClick={doFull}>↗<span className="lbl"> Full page</span></button>}
        </div>}
        <div className="td-controls">
            {s.set.ctl === 'btn' ? <div className="td-side"><Pad label="◀" aria="Steer left" input={input} k="left" cls="td-steer" /><Pad label="▶" aria="Steer right" input={input} k="right" cls="td-steer" /></div> : <div className="td-ring" aria-hidden><i /><span>🕹️ Drag here</span></div>}
            <button type="button" className="td-pad td-honk" aria-label="Honk the horn" onClick={() => handle.current?.honk()}>📣</button>
            <div className="td-side"><Pad label="STOP" aria="Brake" input={input} k="brake" cls="td-brake" /><Pad label="GO" aria="Drive" input={input} k="gas" cls="td-go" /></div>
        </div>
        {menu && <div className="td-menu" role="dialog" aria-label="Menu">
            <div className="td-menucard">
                {menu === 'main' && <><h2>🚗 Tiny Town Drive</h2><p className="td-small">Hi {s.name}! Pretend coins only. No ads, no chat, nothing to buy.</p>
                    <button type="button" className="td-btn td-buy" onClick={() => setMenu(null)}>▶ Play</button>
                    <button type="button" className="td-btn" onClick={() => setMenu('story')}>📖 Story mode</button>
                    <button type="button" className="td-btn" onClick={() => setMenu(null)}>🚗 Free roam</button>
                    <button type="button" className="td-btn" onClick={() => setMenu('cars')}>🚘 Car picker</button>
                    <button type="button" className="td-btn" onClick={() => setMenu('save')}>💾 Save game</button>
                    <button type="button" className="td-btn" onClick={() => setMenu('settings')}>⚙️ Settings</button><ThemePick storageKey="tiny-town-theme" lightThemeColor="#f6f1e7" /></>}
                {menu === 'save' && <div className="td-phonebody" style={{ maxHeight: '75vh' }}><h3 style={{ margin: '0 0 6px' }}>💾 Save game</h3>
                    <div className="td-small">Your phone does not let this page keep a save. So: tap Copy, then paste the code into Notes or a message to yourself. To continue later, paste it below and tap Load.</div>
                    <div className="td-small"><b>Saves:</b> {s.name}, {s.money} coins, {s.xp} XP, cars, homes and clothes.</div>
                    <textarea id="td-savebox" className="td-input" readOnly rows={4} value={encSave(s)} onFocus={e => e.currentTarget.select()} />
                    <button type="button" className="td-btn td-buy" onClick={async () => { const t = encSave(s); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch { try { const e = document.getElementById('td-savebox') as HTMLTextAreaElement; e.focus(); e.select(); ok = document.execCommand('copy'); } catch { /* ignore */ } } setNote(ok ? 'Copied! Now paste it somewhere safe.' : 'Could not copy by itself. Press and hold the code, tap Select All, then Copy.'); }}>📋 Copy save code</button>
                    <h3 style={{ margin: '10px 0 4px' }}>Load a saved game</h3>
                    <textarea className="td-input" rows={3} placeholder="Paste your save code here" value={codeIn} onChange={e => setCodeIn(e.target.value)} />
                    <button type="button" className="td-btn" onClick={() => { try { const o = decSave(codeIn); if (o) { upd(o); setNote('Loaded! Welcome back ' + (o.name || '') + '.'); setCodeIn(''); } else setNote('That code is not a Tiny Town save.'); } catch { setNote('That code did not work. Paste the whole code.'); } }}>📥 Load code</button>
                    {note && <div className="td-small" role="status" style={{ fontWeight: 700 }}>{note}</div>}
                    <button type="button" className="td-btn" onClick={() => setMenu('main')}>◀ Back</button></div>}
                {menu === 'cars' && <div className="td-phonebody" style={{ maxHeight: '70vh' }}><h3 style={{ margin: '0 0 8px' }}>🚘 Pick any car</h3><p className="td-small">All cars are free to try. Pretend coins only.</p><div className="td-grid">{VEHICLES.map(v => <div key={v.id} className="td-item"><div className="td-emoji" aria-hidden>{v.emoji}</div><div className="td-iname">{v.name}</div><button type="button" className="td-btn" data-on={s.car === v.id} onClick={() => setCar(v.id)}>{s.car === v.id ? 'Using' : 'Drive it'}</button></div>)}</div><button type="button" className="td-btn td-buy" onClick={() => setMenu(null)}>▶ Play</button><button type="button" className="td-btn" onClick={() => setMenu('main')}>◀ Back</button></div>}
                {menu === 'story' && <><div className="td-phonebody" style={{ maxHeight: '60vh' }}>{storyPanel()}</div><button type="button" className="td-btn td-buy" onClick={() => setMenu(null)}>▶ Play the story</button><button type="button" className="td-btn" onClick={() => setMenu('main')}>◀ Back</button></>}
                {menu === 'settings' && <div className="td-phonebody" style={{ maxHeight: '70vh' }}><h3 style={{ margin: '0 0 8px' }}>⚙️ Settings</h3>
                    <label className="td-label">Name<input className="td-input" value={s.name} maxLength={14} onChange={e => upd({ name: e.target.value })} /></label>
                    <div className="td-colors"><span>Sound</span><button type="button" aria-pressed={s.set.sound} className={`td-tab${s.set.sound ? ' is-on' : ''}`} onClick={() => upd({ set: { ...s.set, sound: !s.set.sound } })}>{s.set.sound ? 'On' : 'Off'}</button></div>
                    <label className="td-label">Steering sensitivity<input type="range" min="0.6" max="1.6" step="0.1" value={s.set.steer} onChange={e => upd({ set: { ...s.set, steer: +e.target.value } })} /></label>
                    <label className="td-label">Look-around speed<input type="range" min="0.5" max="2" step="0.1" value={s.set.look} onChange={e => upd({ set: { ...s.set, look: +e.target.value } })} /></label>

                    <Chips label="Controls" opts={['🕹️ Joystick', '◀ ▶ Buttons']} value={s.set.ctl === 'btn' ? 1 : 0} onPick={i => upd({ set: { ...s.set, ctl: i === 1 ? 'btn' : 'joy' } })} />
                    <Chips label="Button size" opts={['Normal', 'Big', 'Huge']} value={s.set.btn >= 1.45 ? 2 : s.set.btn >= 1.2 ? 1 : 0} onPick={i => upd({ set: { ...s.set, btn: [1, 1.25, 1.5][i] } })} />
                    <Chips label="Camera view" opts={['Chase', 'Far', 'Top-down']} value={['chase', 'far', 'top'].indexOf(s.set.mode)} onPick={i => upd({ set: { ...s.set, mode: ['chase', 'far', 'top'][i] } })} />
                    <div className="td-colors"><span>Music</span><button type="button" aria-pressed={s.set.music} className={`td-tab${s.set.music ? ' is-on' : ''}`} onClick={() => upd({ set: { ...s.set, music: !s.set.music } })}>{s.set.music ? 'On' : 'Off'}</button></div>
                    <Chips label="Camera" opts={['Close', 'Normal', 'Far']} value={s.set.cam < 0.95 ? 0 : s.set.cam > 1.05 ? 2 : 1} onPick={i => upd({ set: { ...s.set, cam: [0.75, 1, 1.3][i] } })} />


                    <h3 style={{ margin: '10px 0 4px' }}>⌨️ Laptop controls</h3><div style={{ fontSize: 13, lineHeight: 1.5 }}>W / ↑ go · S / ↓ brake · A D / ← → steer · Space brake · Shift boost · H horn · E get in or out · M map · P phone · F full screen · drag with the mouse or trackpad on the right half to look around. Touch buttons are hidden on laptops.</div><h3 style={{ margin: '10px 0 4px' }}>🌐 Network test</h3><button type="button" className="td-tab" onClick={async () => { setNetMsg('Testing...'); const T: [string, string][] = [['Radio directory', 'https://de1.api.radio-browser.info/json/stations/search?limit=1']]; const out: string[] = []; for (const [n, u] of T) { try { const c = new AbortController(); const t = setTimeout(() => c.abort(), 8000); const r = await fetch(u, { signal: c.signal }); clearTimeout(t); out.push(n + ': HTTP ' + r.status); } catch (e: any) { out.push(n + ': FAILED ' + (e && e.name) + ' ' + (e && e.message)); } } out.push('onLine flag: ' + navigator.onLine + ' | origin: ' + location.origin.slice(0, 40)); setNetMsg(out.join('\n')); }}>🌐 Run network test</button><div role="status" style={{ fontSize: 13, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{netMsg || 'Tap to see which online services your phone can reach.'}</div><h3 style={{ margin: '10px 0 4px' }}>🔊 Sound test</h3><button type="button" className="td-tab" onClick={() => setSndMsg((handle.current?.soundTest() || 'game not ready') + ' | last radio error: ' + (audLast.current || 'none'))}>🔊 Play beep</button><button type="button" className="td-tab" onClick={() => { const x = new Audio(); x.setAttribute('playsinline', ''); x.src = stations[radio.idx]?.url || ''; x.volume = 1; x.play().then(() => setSndMsg('Radio element started: ' + (stations[radio.idx]?.name || '') + ' (vol 1, muted ' + x.muted + ')')).catch(e => setSndMsg('Radio play error: ' + String(e))); setTimeout(() => x.pause(), 6000); }}>📻 Test radio 6s</button><div role="status" style={{ fontSize: 13, wordBreak: 'break-word' }}>{sndMsg || 'Tap Play beep. If you see running but hear nothing, turn off the silent switch and raise the volume.'}</div><h3 style={{ margin: '10px 0 4px' }}>💾 Save code</h3>
                    <div className="td-small">This page cannot use browser storage. Copy this code to keep your game, and paste it back later.</div>
                    <textarea className="td-input" readOnly rows={3} value={(() => { try { return btoa(unescape(encodeURIComponent(JSON.stringify(s)))); } catch { return ''; } })()} onFocus={e => e.currentTarget.select()} />
                    <input className="td-input" placeholder="Paste a save code, then tap Load" onChange={e => setCodeIn(e.target.value)} />
                    <button type="button" className="td-btn" onClick={() => { try { const o = decSave(codeIn); if (o && typeof o.money === 'number') { upd(o); setNote('Loaded!'); } else setNote('That code is not valid'); } catch { setNote('That code is not valid'); } }}>Load code</button>
                    <div className="td-small">The air number is made up for the game, not a reading from any real place.</div>
                    <Chips label="Weather" opts={['☀️ Sunny', '🌧️ Rain', '🌫️ Winter fog']} value={['sun', 'rain', 'fog'].indexOf(effWx)} onPick={i => setWx(w => ({ ...w, weather: ['sun', 'rain', 'fog'][i] }))} />
                    <label className="td-label">Haze (AQI) {effAqi ?? ''}<input type="range" min="0" max="400" step="10" value={effAqi ?? 0} onChange={e => setAqiMan(+e.target.value)} /></label>
                    <Chips label="Time of day" opts={['🌞 Day', '🌙 Night']} value={wx.night ? 1 : 0} onPick={i => setWx(w => ({ ...w, night: i === 1 }))} />
                    <h3 style={{ margin: '10px 0 4px' }}>📻 Car radio</h3>
                    {stations.length ? <Chips label="Station" opts={stations.map(x => (x.lang === 'punjabi' ? 'ਪੰ ' : 'हि ') + x.name)} value={radio.idx} onPick={i => radioGo(true, i)} /> : <p className="td-small">Loading stations (needs internet)...</p>}
                    <label className="td-label">Radio volume<input type="range" min="0" max="1" step="0.1" value={radio.vol} onChange={e => { const v = +e.target.value; if (aud.current) aud.current.volume = v; setRadio(r => ({ ...r, vol: v })); }} /></label>
                    <div className="td-small">{radioMsg || 'Public internet radio. Plays while you drive. We cannot check what every station plays.'}</div>
                    <Chips label="Graphics" opts={['Auto', 'Smooth', 'Pretty']} value={['auto', 'low', 'high'].indexOf(s.set.quality)} onPick={i => upd({ set: { ...s.set, quality: ['auto', 'low', 'high'][i] } })} />
                    <button type="button" className="td-btn td-red" onClick={() => { if (!confirmReset) { setConfirmReset(true); return; } setConfirmReset(false); upd({ ...DEFAULT }); setNote(''); }}>{confirmReset ? 'Tap again to erase all progress' : 'Reset progress'}</button>
                    <button type="button" className="td-btn" onClick={() => { setConfirmReset(false); setMenu('main'); }}>◀ Back</button></div>}
            </div></div>}
        {app && <div className="td-phone" role="dialog" aria-label="Phone">
            <div className="td-phonehead">{app !== 'home' ? <button type="button" className="td-tab" onClick={() => setApp('home')}>◀ Home</button> : <strong>📱 {s.name}'s phone</strong>}<span className="td-money">💰 {money}  Lv {lv}</span><button type="button" className="td-tab" onClick={() => setApp(null)}>✕</button></div>
            <div className="td-phonebody">{body()}</div></div>}
    </div>;
}


// Animated town strip: the system at the top, not decoration. Houses, road and
// a car that actually travels it, so a child reads "drive here" before any words.
function TownHero() {
    return <div className="td-hero" aria-hidden="true">
        <svg viewBox="0 0 1200 132" preserveAspectRatio="xMidYMid slice" role="presentation">
            <circle className="td-hero-sun" cx="1108" cy="30" r="17" />
            <g className="td-hero-cloud td-hero-cloud-a"><ellipse cx="180" cy="26" rx="38" ry="11" /><ellipse cx="210" cy="20" rx="26" ry="10" /></g>
            <g className="td-hero-cloud td-hero-cloud-b"><ellipse cx="700" cy="18" rx="32" ry="9" /><ellipse cx="726" cy="13" rx="21" ry="8" /></g>
            <g className="td-hero-houses">
                <g><rect x="40" y="58" width="56" height="42" rx="3" fill="#f2c46b" /><polygon points="34,60 68,38 102,60" fill="#c96f4a" /><rect x="61" y="76" width="14" height="24" fill="#7a5a44" /><rect x="47" y="66" width="10" height="9" fill="#fff8ea" /><rect x="79" y="66" width="10" height="9" fill="#fff8ea" /></g>
                <g><rect x="150" y="44" width="48" height="56" rx="3" fill="#8fc7e8" /><polygon points="144,46 174,28 204,46" fill="#5f7f9a" /><rect x="167" y="78" width="14" height="22" fill="#486581" /><rect x="158" y="54" width="9" height="9" fill="#fff8ea" /><rect x="181" y="54" width="9" height="9" fill="#fff8ea" /></g>
                <g><rect x="252" y="62" width="62" height="38" rx="3" fill="#b8d99a" /><polygon points="246,64 283,44 320,64" fill="#8a6a4f" /><rect x="275" y="78" width="15" height="22" fill="#7a5a44" /><rect x="260" y="70" width="11" height="9" fill="#fff8ea" /><rect x="295" y="70" width="11" height="9" fill="#fff8ea" /></g>
                <g><rect x="470" y="52" width="54" height="48" rx="3" fill="#f2c46b" /><polygon points="464,54 497,34 530,54" fill="#c96f4a" /><rect x="489" y="78" width="15" height="22" fill="#7a5a44" /><rect x="478" y="62" width="10" height="9" fill="#fff8ea" /><rect x="506" y="62" width="10" height="9" fill="#fff8ea" /></g>
                <g><rect x="800" y="52" width="54" height="48" rx="3" fill="#e8a2a2" /><polygon points="794,54 827,34 860,54" fill="#a44a2a" /><rect x="819" y="78" width="15" height="22" fill="#7a5a44" /><rect x="808" y="62" width="10" height="9" fill="#fff8ea" /><rect x="836" y="62" width="10" height="9" fill="#fff8ea" /></g>
                <g><rect x="910" y="64" width="60" height="36" rx="3" fill="#c9b8e8" /><polygon points="904,66 940,47 976,66" fill="#5f7f9a" /><rect x="932" y="80" width="15" height="20" fill="#5b4a7a" /><rect x="918" y="72" width="10" height="8" fill="#fff8ea" /><rect x="952" y="72" width="10" height="8" fill="#fff8ea" /></g>
                <g><rect x="1024" y="58" width="52" height="42" rx="3" fill="#b8d99a" /><polygon points="1018,60 1050,40 1082,60" fill="#8a6a4f" /><rect x="1042" y="78" width="14" height="22" fill="#7a5a44" /><rect x="1031" y="67" width="10" height="9" fill="#fff8ea" /><rect x="1059" y="67" width="10" height="9" fill="#fff8ea" /></g>
            </g>
            <g className="td-hero-trees" fill="#4f9b5a">
                <g><rect x="368" y="78" width="5" height="22" fill="#7a5a44" /><circle cx="370" cy="68" r="17" /></g>
                <g><rect x="620" y="82" width="5" height="18" fill="#7a5a44" /><circle cx="622" cy="74" r="14" /></g>
                <g><rect x="738" y="80" width="5" height="20" fill="#7a5a44" /><circle cx="740" cy="70" r="15" /></g>
            </g>
            <rect x="0" y="100" width="1200" height="32" fill="#3d4a42" />
            <line className="td-hero-dashes" x1="0" y1="116" x2="1200" y2="116" />
            <g className="td-hero-car">
                <rect x="0" y="92" width="58" height="17" rx="7" fill="#b7791f" />
                <path d="M11 93 L20 79 H40 L49 93 Z" fill="#0f5e57" />
                <rect x="23" y="82" width="14" height="9" rx="2" fill="#dff0f7" />
                <circle className="td-hero-wheel" cx="14" cy="110" r="7" /><circle className="td-hero-wheel" cx="45" cy="110" r="7" />
                <circle cx="14" cy="110" r="2.6" fill="#f6f1e7" /><circle cx="45" cy="110" r="2.6" fill="#f6f1e7" />
            </g>
        </svg>
        <div className="td-hero-chips"><span>No ads</span><span>No chat</span><span>Play money only</span><span>Nothing to buy</span></div>
    </div>;
}

export function App() {
    if (PLAY) return <div className="td-play"><Game /></div>;
    return <FileCard>
        <ThemePick storageKey="tiny-town-theme" lightThemeColor="#f6f1e7" />
        <Header title="Tiny Town Drive" fact="Enter the town. Play first." intro="Drive, walk or cycle on streets built from a real city's OpenStreetMap roads. Take jobs, chase the cheeky cake car, and earn pretend coins. Tap Play in the town below." />
        <TownHero />
        <Game />
        <Group label="How to play" heading>
            <NumberedList items={[
                'Hold GO to drive and STOP to slow down. Steer with the arrows, or tap Tilt and tip your phone. Keyboard: arrow keys or WASD, space to brake, shift boost, H horn, E to get in or out, M map, P phone, F full screen.',
                'Two thumbs: drag on the left half like a joystick (up to go, down to stop, sideways to steer) and drag on the right half to look around. The buttons work too.',
                'Tap ↗ Full page for the biggest view, and the only place tilt can work on iPhone. Swipe left or right on the screen to steer.',
                'Open the 📱 phone: Jobs, Map, Shop, Paint, Style, Goals, pretend Calls, Games and Homes.',
                'Take a job, then follow the pink line and arrow. Fast deliveries pay 1.5 times. Level up to unlock cars and houses.',
                'Tap Get out to walk, or pick the Bicycle in the Shop to ride one. Walk back to your vehicle and tap Get in.',
            ]} />
        </Group>
        <Closing>Roads and place names: © OpenStreetMap contributors (ODbL), simplified and squeezed to a smaller city. Houses in the 3D world and in the phone Homes app are made up and drawn for this game. Coins are pretend and nothing here costs real money. Built by <a href="https://yatintaluja.com/">Yatin Taluja</a>.</Closing>
    </FileCard>;
}
