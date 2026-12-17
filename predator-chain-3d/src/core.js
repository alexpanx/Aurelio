// ===================== DATOS, MAPA Y UTILIDADES =====================
import * as THREE from 'three';

const $ = id => document.getElementById(id),
    W = 2600,
    H = 2100,
    TAU = Math.PI * 2,
    clamp = (n, a, b) => Math.max(a, Math.min(b, n)),
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    rnd = (a, b) => a + Math.random() * (b - a),
    pick = a => a[Math.floor(Math.random() * a.length)],
    angDiff = (a, b) => Math.abs(((b - a + Math.PI * 3) % TAU) - Math.PI),
    colors = ['#77e09e', '#ff796c', '#76b9ff'],
    teamNames = ['VERDE · TÚ', 'CORAL', 'AZUL'];
const WIN_KILLS = 10,
    MAX_LOSSES = 8,
    BUDGET = 11;

// Generador aleatorio con semilla (el mapa es siempre el mismo)
function seeded(s) {
    return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

// ---------- Habilidades (2 por animal) ----------
// kind: super = superataque, tactic = ventaja táctica, shield = escudo, escape = escape
// shape: dash (línea), cone (cono frontal), circle (área alrededor), self (sobre uno mismo)
const KINDS = {
    super: { n: 'Superataque', icon: '💥' },
    tactic: { n: 'Ventaja táctica', icon: '🎯' },
    shield: { n: 'Escudo', icon: '🛡️' },
    escape: { n: 'Escape', icon: '💨' }
};
const SK = {
    leap: { n: 'Salto de caza', kind: 'super', cd: 8, shape: 'dash', range: 95, d: 'Salta sobre la presa: 44 de daño.' },
    roar: { n: 'Rugido', kind: 'tactic', cd: 15, shape: 'circle', range: 110, d: 'Ralentiza e interrumpe a los rivales cercanos y te da Ferocidad.' },
    charge: { n: 'Embestida', kind: 'super', cd: 12, shape: 'dash', range: 95, d: 'Carga y arrolla en área: 50 de daño y ralentiza.' },
    trumpet: { n: 'Barrito', kind: 'shield', cd: 16, shape: 'circle', range: 125, d: 'Escudo para ti y tus aliados cercanos; aturde un poco a los rivales.' },
    maul: { n: 'Mordida feroz', kind: 'super', cd: 8, shape: 'dash', range: 80, d: 'Embestida con mordisco: 52 de daño.' },
    surge: { n: 'Impulso', kind: 'escape', cd: 11, shape: 'dash', range: 125, d: 'Acelerón largo y velocidad extra.' },
    dive: { n: 'Picado', kind: 'super', cd: 9, shape: 'dash', range: 105, d: 'Cae en picado: 44 de daño y ralentiza.' },
    hawkeye: { n: 'Visión rapaz', kind: 'tactic', cd: 15, shape: 'self', range: 0, d: 'Revela a los rivales ocultos y ganas velocidad.' },
    venom: { n: 'Mordida venenosa', kind: 'super', cd: 8, shape: 'dash', range: 58, d: '23 de daño y veneno durante 5 s.' },
    stalk: { n: 'Acecho', kind: 'escape', cd: 14, shape: 'self', range: 0, d: 'Te vuelves invisible 8 s y te mueves más rápido.' },
    deathroll: { n: 'Mordida giratoria', kind: 'super', cd: 12, shape: 'dash', range: 75, d: '52 de daño y aturde.' },
    submerge: { n: 'Inmersión', kind: 'shield', cd: 10, shape: 'self', range: 0, d: 'Escudo y sigilo; en el agua además te curas.' },
    precise: { n: 'Ataque preciso', kind: 'super', cd: 7, shape: 'cone', range: 68, d: '27 de daño (43 contra venenosos).' },
    dodge: { n: 'Esquiva rápida', kind: 'escape', cd: 6, shape: 'dash', range: 88, d: 'Salto lateral con escudo breve.' },
    ram: { n: 'Arremetida', kind: 'super', cd: 9, shape: 'dash', range: 70, d: 'Carga en área: 40 de daño y ralentiza.' },
    herd: { n: 'Protección', kind: 'shield', cd: 15, shape: 'circle', range: 125, d: 'Escudo para ti y tus aliados cercanos.' },
    fang: { n: 'Dentellada', kind: 'super', cd: 7, shape: 'dash', range: 68, d: '38 de daño y ralentiza.' },
    howl: { n: 'Aullido de manada', kind: 'tactic', cd: 15, shape: 'circle', range: 150, d: 'Tú y tus aliados cercanos ganáis Ferocidad; revela rivales.' },
    smash: { n: 'Zarpazo demoledor', kind: 'super', cd: 10, shape: 'cone', range: 82, d: 'Golpea a todos en un cono: 46 de daño y aturde.' },
    thickhide: { n: 'Piel gruesa', kind: 'shield', cd: 16, shape: 'self', range: 0, d: 'Escudo 5 s y curación del 12 %.' },
    chomp: { n: 'Mordida colosal', kind: 'super', cd: 11, shape: 'cone', range: 78, d: '50 de daño en cono y ralentiza.' },
    wake: { n: 'Carga acuática', kind: 'escape', cd: 12, shape: 'dash', range: 115, d: 'Embiste para escapar con escudo breve.' },
    echo: { n: 'Ecolocalización', kind: 'tactic', cd: 13, shape: 'circle', range: 260, d: 'Revela a todos los rivales cercanos, incluso en cuevas.' },
    flutter: { n: 'Vuelo errático', kind: 'escape', cd: 8, shape: 'dash', range: 100, d: 'Esquiva aérea con escudo y sigilo breves.' }
};

// ---------- Animales ----------
// cat: H herbívoro grande, P superdepredador, V venenoso, A aéreo, M semiacuático, W acuático, E especialista
const A = {
    lion: { n: 'León', icon: '🦁', role: 'Luchador terrestre', hp: 180, dmg: 27, speed: 91, cost: 3, r: 20, hab: 'land', cat: 'P', atk: 'swipe', food: ['antelope', 'deer', 'rabbit', 'buffalo', 'boar'], skills: ['leap', 'roar'] },
    elephant: { n: 'Elefante', icon: '🐘', role: 'Tanque', hp: 320, dmg: 32, speed: 65, cost: 4, r: 31, hab: 'land', cat: 'H', herb: true, atk: 'stomp', food: ['plant', 'water'], skills: ['charge', 'trumpet'] },
    shark: { n: 'Tiburón', icon: '🦈', role: 'Depredador acuático', hp: 195, dmg: 30, speed: 115, cost: 3, r: 24, hab: 'water', cat: 'W', atk: 'bite', food: ['fish', 'school'], skills: ['maul', 'surge'] },
    eagle: { n: 'Águila', icon: '🦅', role: 'Cazador aéreo', hp: 105, dmg: 20, speed: 132, cost: 2, r: 18, hab: 'air', cat: 'A', atk: 'talon', food: ['rabbit', 'rodent', 'bird', 'snake'], skills: ['dive', 'hawkeye'] },
    cobra: { n: 'Cobra', icon: '🐍', role: 'Asesino venenoso', hp: 85, dmg: 15, speed: 79, cost: 2, r: 14, hab: 'land', cat: 'V', atk: 'strike', food: ['rodent', 'lizard'], skills: ['venom', 'stalk'] },
    croc: { n: 'Caimán', icon: '🐊', role: 'Emboscador semiacuático', hp: 210, dmg: 30, speed: 88, cost: 3, r: 24, hab: 'amph', cat: 'M', atk: 'bite', food: ['fish', 'antelope', 'rabbit', 'deer', 'buffalo', 'boar'], skills: ['deathroll', 'submerge'] },
    mongoose: { n: 'Mangosta', icon: '🦦', role: 'Especialista antiveneno', hp: 80, dmg: 16, speed: 112, cost: 1, r: 12, hab: 'land', cat: 'E', atk: 'bite', food: ['rodent', 'lizard', 'insect', 'snake'], skills: ['precise', 'dodge'] },
    buffalo: { n: 'Búfalo', icon: '🐃', role: 'Defensor colectivo', hp: 220, dmg: 26, speed: 82, cost: 2, r: 25, hab: 'land', cat: 'H', herb: true, atk: 'headbutt', food: ['plant', 'water'], skills: ['ram', 'herd'] },
    wolf: { n: 'Lobo', icon: '🐺', role: 'Cazador de manada', hp: 140, dmg: 22, speed: 110, cost: 2, r: 18, hab: 'land', cat: 'P', atk: 'bite', food: ['deer', 'rabbit', 'rodent', 'antelope', 'boar'], skills: ['fang', 'howl'] },
    bear: { n: 'Oso', icon: '🐻', role: 'Coloso omnívoro', hp: 280, dmg: 30, speed: 74, cost: 4, r: 28, hab: 'land', cat: 'P', atk: 'swipe', food: ['fish', 'school', 'plant', 'rodent', 'deer', 'insect', 'boar'], skills: ['smash', 'thickhide'] },
    hippo: { n: 'Hipopótamo', icon: '🦛', role: 'Muro semiacuático', hp: 300, dmg: 30, speed: 64, cost: 3, r: 29, hab: 'amph', cat: 'M', herb: true, atk: 'bite', food: ['plant', 'water'], skills: ['chomp', 'wake'] },
    bat: { n: 'Murciélago', icon: '🦇', role: 'Explorador nocturno', hp: 65, dmg: 12, speed: 126, cost: 1, r: 12, hab: 'air', cat: 'A', atk: 'bite', food: ['insect', 'lizard'], skills: ['echo', 'flutter'] }
};

// ---------- Presas neutrales ----------
const P = {
    antelope: { n: 'Antílope', hp: 74, speed: 67, hab: 'land', r: 15, boost: 'damage' },
    deer: { n: 'Ciervo', hp: 85, speed: 60, hab: 'land', r: 16, boost: 'guard' },
    boar: { n: 'Jabalí', hp: 95, speed: 55, hab: 'land', r: 16, boost: 'guard', bites: true },
    rabbit: { n: 'Conejo', hp: 30, speed: 69, hab: 'land', r: 10, boost: 'speed' },
    rodent: { n: 'Roedor', hp: 25, speed: 53, hab: 'land', r: 9, boost: 'stealth' },
    fish: { n: 'Pez grande', hp: 65, speed: 62, hab: 'water', r: 12, boost: 'damage' },
    school: { n: 'Banco de peces', hp: 35, speed: 48, hab: 'water', r: 11, boost: 'speed' },
    buffalo: { n: 'Gran ungulado', hp: 235, speed: 42, hab: 'land', r: 27, boost: 'damage' },
    plant: { n: 'Vegetación', hp: 1, speed: 0, hab: 'land', r: 12, boost: 'heal' },
    water: { n: 'Abrevadero', hp: 1, speed: 0, hab: 'land', r: 12, boost: 'guard' },
    insect: { n: 'Insectos', hp: 15, speed: 32, hab: 'land', r: 8, boost: 'cool' },
    lizard: { n: 'Lagartija', hp: 28, speed: 47, hab: 'land', r: 9, boost: 'stealth' },
    bird: { n: 'Ave pequeña', hp: 25, speed: 70, hab: 'air', r: 9, boost: 'speed' },
    snake: { n: 'Serpiente', hp: 32, speed: 40, hab: 'land', r: 10, boost: 'damage' }
};
const boostNames = { damage: 'Ferocidad', guard: 'Aguante', speed: 'Agilidad', stealth: 'Sigilo', cool: 'Recuperación', heal: 'Curación', frenzy: 'Frenesí' };

// ---------- Mapa: Delta de los Colosos (ampliado) ----------
const bases = [{ x: 1300, y: 190 }, { x: 300, y: 1880 }, { x: 2300, y: 1880 }];
const lakes = [
    { x: 1300, y: 1040, rx: 330, ry: 250, core: .78, n: 'Lago profundo' },
    { x: 520, y: 470, rx: 210, ry: 150, core: .6, n: 'Laguna de los juncos' },
    { x: 1930, y: 1450, rx: 230, ry: 150, core: .45, n: 'Pantano' },
    { x: 2120, y: 470, rx: 125, ry: 90, core: 0, n: 'Charca' }
];
const rivers = [
    { w: 39, pts: [{ x: 1300, y: 1040 }, { x: 850, y: 920 }, { x: 450, y: 760 }, { x: 40, y: 640 }] },
    { w: 39, pts: [{ x: 1300, y: 1040 }, { x: 1750, y: 960 }, { x: 2150, y: 880 }, { x: 2560, y: 760 }] },
    { w: 39, pts: [{ x: 1300, y: 1040 }, { x: 1240, y: 1450 }, { x: 1330, y: 1750 }, { x: 1280, y: 2070 }] },
    { w: 26, shallow: true, pts: [{ x: 520, y: 470 }, { x: 470, y: 760 }] },
    { w: 26, shallow: true, pts: [{ x: 1880, y: 1320 }, { x: 1800, y: 980 }] }
];
const fords = [{ x: 980, y: 955 }, { x: 298, y: 716 }, { x: 1620, y: 983 }, { x: 2351, y: 821 }, { x: 1254, y: 1352 }, { x: 1305, y: 1910 }];
const segs = [];
for (let r of rivers)
    for (let i = 0; i < r.pts.length - 1; i++) {
        let a = r.pts[i], b = r.pts[i + 1];
        segs.push({ a, b, w: r.w, shallow: !!r.shallow, minx: Math.min(a.x, b.x) - r.w, maxx: Math.max(a.x, b.x) + r.w, miny: Math.min(a.y, b.y) - r.w, maxy: Math.max(a.y, b.y) + r.w });
    }
const plateauE = { x: 2230, y: 1170, rx: 280, ry: 210 };
const caves = [
    { x: 250, y: 1060, r: 92, wall: 34, door: 0, gap: .5, n: 'Cueva del oso' },
    { x: 2265, y: 1185, r: 92, wall: 34, door: Math.PI, gap: .5, n: 'Gruta de la meseta' },
    { x: 1900, y: 250, r: 92, wall: 34, door: Math.PI / 2, gap: .5, n: 'Caverna norte' }
];
const zones = [
    { x: 1000, y: 330, n: 'Pradera norte', kind: 'land', types: ['rabbit', 'rodent', 'plant', 'antelope'] },
    { x: 520, y: 470, n: 'Laguna de los juncos', kind: 'mixed', types: ['fish', 'school', 'water', 'bird'] },
    { x: 430, y: 1290, n: 'Bosque oeste', kind: 'land', types: ['deer', 'boar', 'insect', 'plant'] },
    { x: 250, y: 1060, n: 'Cueva del oso', kind: 'cave', types: ['rodent', 'insect', 'lizard'] },
    { x: 560, y: 1690, n: 'Matorral', kind: 'land', types: ['rodent', 'snake', 'plant', 'rabbit'] },
    { x: 930, y: 1760, n: 'Desfiladero', kind: 'land', types: ['antelope', 'rabbit', 'boar', 'plant'] },
    { x: 1800, y: 1800, n: 'Sabana sureste', kind: 'land', types: ['antelope', 'lizard', 'rabbit', 'plant'] },
    { x: 2060, y: 1060, n: 'Acantilado', kind: 'land', types: ['bird', 'rabbit', 'lizard', 'plant'] },
    { x: 2265, y: 1185, n: 'Gruta de la meseta', kind: 'cave', types: ['rodent', 'insect', 'snake'] },
    { x: 1300, y: 1040, n: 'Lago profundo', kind: 'water', types: ['fish', 'school', 'fish', 'school'] },
    { x: 850, y: 920, n: 'Manglar', kind: 'mixed', types: ['fish', 'school', 'water', 'rodent'] },
    { x: 1750, y: 960, n: 'Estuario', kind: 'mixed', types: ['fish', 'school', 'water', 'lizard'] },
    { x: 1930, y: 1450, n: 'Pantano', kind: 'mixed', types: ['fish', 'water', 'insect', 'school'] },
    { x: 2120, y: 470, n: 'Charca del noreste', kind: 'mixed', types: ['water', 'plant', 'deer', 'school'] },
    { x: 1900, y: 250, n: 'Caverna norte', kind: 'cave', types: ['rodent', 'lizard', 'insect'] },
    { x: 1460, y: 1810, n: 'Ribera sur', kind: 'land', types: ['deer', 'water', 'plant', 'antelope'] },
    { x: 1300, y: 600, n: 'Gran cacería norte', kind: 'land', types: ['plant', 'water', 'antelope', 'deer'], central: true },
    { x: 980, y: 1330, n: 'Gran cacería oeste', kind: 'land', types: ['plant', 'water', 'boar', 'deer'], central: true },
    { x: 1640, y: 1260, n: 'Gran cacería este', kind: 'land', types: ['plant', 'water', 'antelope', 'boar'], central: true }
];
const centralZones = zones.filter(z => z.central);
for (let z of zones) {
    z.cave = caves.find(c => Math.hypot(c.x - z.x, c.y - z.y) < 5) || null;
    z.lim = z.cave ? 70 : 165;
}

// ---------- Obstáculos: rocas, crestas y desfiladero ----------
const solids = [];

function ridge(pts, r, step = 1.05) {
    for (let i = 0; i < pts.length - 1; i++) {
        let [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / (r * step)));
        for (let k = 0; k <= n; k++) solids.push({ x: ax + (bx - ax) * k / n, y: ay + (by - ay) * k / n, r: r * (.85 + .3 * Math.abs(Math.sin(k * 1.7 + i))), ridge: true });
    }
}

function offsetLine(pts, off) {
    return pts.map((p, i) => {
        let a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
        return [p[0] - dy / L * off, p[1] + dx / L * off];
    });
}
const canyon = [[740, 1530], [930, 1760], [1040, 1990]];
ridge(offsetLine(canyon, -82), 30);
ridge(offsetLine(canyon, 82), 30);
ridge([[860, 230], [950, 410]], 26);
ridge([[1650, 330], [1590, 520]], 26);
ridge([[1560, 1560], [1680, 1620]], 24);
ridge([[650, 1050], [700, 1170]], 24);
ridge([[2440, 1450], [2520, 1600]], 26);
ridge([[160, 300], [260, 230]], 24);

// ---------- Agua ----------
function seg(x, y, a, b) {
    let dx = b.x - a.x,
        dy = b.y - a.y,
        t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy), 0, 1);
    return { d: Math.hypot(x - a.x - t * dx, y - a.y - t * dy), t };
}

// 0 = tierra, 1 = agua poco profunda (vadeable), 2 = agua profunda
function depth(x, y) {
    let d = 0;
    for (let l of lakes) {
        let v = Math.hypot((x - l.x) / l.rx, (y - l.y) / l.ry);
        if (v < 1) d = Math.max(d, v < l.core ? 2 : 1);
    }
    if (d === 2) return 2;
    for (let s of segs) {
        if (x < s.minx || x > s.maxx || y < s.miny || y > s.maxy) continue;
        let q = seg(x, y, s.a, s.b);
        if (q.d < s.w) {
            let deep = !s.shallow && q.d < s.w - 14 && !fords.some(f => Math.abs(f.x - x) < 36 && Math.abs(f.y - y) < 36 && Math.hypot(f.x - x, f.y - y) < 36);
            d = Math.max(d, deep ? 2 : 1);
            if (d === 2) return 2;
        }
    }
    return d;
}

// Distancia aproximada a la orilla (negativa dentro del agua)
function shoreDist(x, y) {
    let d = 1e9;
    for (let l of lakes) d = Math.min(d, (Math.hypot((x - l.x) / l.rx, (y - l.y) / l.ry) - 1) * Math.min(l.rx, l.ry));
    for (let s of segs) d = Math.min(d, seg(x, y, s.a, s.b).d - s.w);
    return d;
}

function caveAt(x, y) {
    for (let c of caves)
        if (Math.abs(x - c.x) < c.r && Math.hypot(x - c.x, y - c.y) < c.r) return c;
    return null;
}

function solidAt(x, y) {
    for (let s of solids) {
        let dx = x - s.x;
        if (dx > s.r || dx < -s.r) continue;
        let dy = y - s.y;
        if (dy > s.r || dy < -s.r) continue;
        if (dx * dx + dy * dy < s.r * s.r) return true;
    }
    for (let c of caves) {
        let d = Math.hypot(x - c.x, y - c.y);
        if (d > c.r && d < c.r + c.wall && angDiff(Math.atan2(y - c.y, x - c.x), c.door) > c.gap) return true;
    }
    return false;
}

function valid(h, x, y) {
    if (x < 34 || x > W - 34 || y < 34 || y > H - 34) return false;
    if (h !== 'air' && solidAt(x, y)) return false;
    let d = depth(x, y);
    return h === 'air' || h === 'amph' || (h === 'water' ? d > 0 : d < 2);
}

function nearestValid(h, x, y, max = 160) {
    if (valid(h, x, y)) return { x, y };
    for (let r = 12; r <= max; r += 12)
        for (let k = 0; k < 20; k++) {
            let a = k * TAU / 20,
                xx = x + Math.cos(a) * r,
                yy = y + Math.sin(a) * r;
            if (valid(h, xx, yy)) return { x: xx, y: yy };
        }
    return null;
}

function placeNear(h, z, r = 90) {
    for (let i = 0; i < 80; i++) {
        let a = rnd(0, TAU),
            d = rnd(8, r),
            x = z.x + Math.cos(a) * d,
            y = z.y + Math.sin(a) * d;
        if (valid(h, x, y) && (!z.cave || caveAt(x, y) === z.cave)) return { x, y };
    }
    return nearestValid(h, z.x, z.y, 250) || { x: bases[0].x, y: bases[0].y + 120 };
}

// Rocas sueltas generadas con semilla, fuera del agua, bases, zonas y cuevas
{
    let r = seeded(4242), placed = 0;
    for (let i = 0; i < 400 && placed < 34; i++) {
        let x = 90 + r() * (W - 180), y = 90 + r() * (H - 180), rr = 16 + r() * 16;
        if (shoreDist(x, y) < rr + 25 || bases.some(b => Math.hypot(b.x - x, b.y - y) < 150) || zones.some(z => Math.hypot(z.x - x, z.y - y) < (z.central ? 130 : 95)) || caves.some(c => Math.hypot(c.x - x, c.y - y) < c.r + c.wall + 60) || solids.some(s => Math.hypot(s.x - x, s.y - y) < s.r + rr + 40)) continue;
        solids.push({ x, y, r: rr });
        placed++;
    }
}

// Ruta para rodear las cuevas: entrar y salir por la boca
function steer(p, gx, gy) {
    let cp = caveAt(p.x, p.y), cg = caveAt(gx, gy);
    if (cp === cg) return { x: gx, y: gy };
    let c = cp || cg,
        din = { x: c.x + Math.cos(c.door) * (c.r - 30), y: c.y + Math.sin(c.door) * (c.r - 30) },
        dout = { x: c.x + Math.cos(c.door) * (c.r + c.wall + 40), y: c.y + Math.sin(c.door) * (c.r + c.wall + 40) };
    if (cp) return dist(p, din) > 24 && angDiff(Math.atan2(p.y - c.y, p.x - c.x), c.door) > .35 ? din : dout;
    return dist(p, dout) > 30 && dist(p, c) > c.r + 8 ? dout : din;
}
