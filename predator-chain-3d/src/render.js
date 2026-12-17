// ===================== RENDER 3D =====================
const canvas = $('world'),
    mini = $('mini'),
    mc = mini.getContext('2d'),
    labelsLayer = $('labels');
const WATER = -1.2;
const cam = { yaw: Math.PI, pitch: .86, dist: 460, tx: 1300, ty: 300, h: 0, ready: false };
let renderer = null, scene, cam3, sun, hemi, waterMesh, markerTarget, markerLock, aimG, rangeRing, skyMesh;
const views = new Map();
const tmpV = new THREE.Vector3();
const view = { w: 1, h: 1 };

function resetCamera() {
    cam.yaw = Math.PI;
    cam.pitch = .86;
    cam.dist = 460;
    cam.ready = false;
}

// ---------- Relieve ----------
const EXT = 420, G = 10,
    GX0 = -EXT, GY0 = -EXT,
    GNX = Math.round((W + EXT * 2) / G) + 1,
    GNY = Math.round((H + EXT * 2) / G) + 1;
const heights = new Float32Array(GNX * GNY);
const vcolors = new Float32Array(GNX * GNY * 3);

function smooth(a, b, v) {
    let t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
}

function plateau(x, y) {
    return 1 - smooth(.86, 1, Math.hypot((x - plateauE.x) / plateauE.rx, (y - plateauE.y) / plateauE.ry));
}

function caveMound(x, y) {
    let m = 0;
    for (let c of caves) {
        let d = Math.hypot(x - c.x, y - c.y);
        if (d < c.r + c.wall + 90) m = Math.max(m, d < c.r - 6 ? -1 : smooth(c.r + c.wall + 90, c.r + c.wall, d));
    }
    return m;
}

function noise2(x, y) {
    return Math.sin(x * .013 + 1.3) * .5 + Math.cos(y * .017) * .4 + Math.sin((x + y) * .021) * .3 + Math.sin(x * .07) * Math.cos(y * .06) * .2 + Math.sin(x * .0041 - y * .0033) * .8;
}

function rawHeight(x, y) {
    let ox = Math.max(0, 18 - x, x - (W - 18)),
        oy = Math.max(0, 18 - y, y - (H - 18)),
        out = Math.hypot(ox, oy);
    let ridgeN = 6 * Math.sin(x * .031 + y * .017) + 5 * Math.cos(y * .027 - x * .011) + 3 * Math.sin((x - y) * .05);
    let mount = out > 0 ? Math.pow(out, 1.18) * .62 + ridgeN * smooth(0, 60, out) + 10 * smooth(0, 25, out) : 0;
    let d = depth(x, y);
    if (d > 0) {
        let w = -shoreDist(x, y);
        return (d === 1 ? WATER - Math.min(3, .6 + w * .15) : WATER - 3.4 - Math.min(12, Math.max(0, w - 10) * .22)) + mount;
    }
    let s = shoreDist(x, y),
        n = 5 + 3 * noise2(x, y);
    n += 12 * Math.exp(-(((x - 420) / 230) ** 2 + ((y - 1250) / 260) ** 2));
    n += 8 * Math.exp(-(((x - 900) / 160) ** 2 + ((y - 1800) / 200) ** 2));
    n += 7 * Math.exp(-(((x - 1700) / 200) ** 2 + ((y - 400) / 150) ** 2));
    n += 32 * plateau(x, y);
    let cm = caveMound(x, y);
    if (cm > 0) n += 26 * cm;
    let base = .3 + smooth(0, 75, s) * n + mount;
    if (cm < 0) {
        let c = caveAt(x, y) || caves.find(c => Math.hypot(x - c.x, y - c.y) < c.r);
        base = c ? caveFloor(c) : base;
    }
    return base;
}

function caveFloor(c) {
    return c.floor ?? (c.floor = .3 + (5 + 3 * noise2(c.x, c.y)) + 32 * plateau(c.x, c.y) + 2);
}

function heightAt(x, y) {
    let fx = clamp((x - GX0) / G, 0, GNX - 1.001),
        fy = clamp((y - GY0) / G, 0, GNY - 1.001),
        i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j,
        a = heights[j * GNX + i], b = heights[j * GNX + i + 1], c = heights[(j + 1) * GNX + i], e = heights[(j + 1) * GNX + i + 1];
    return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + e * u * v;
}

function surfaceAt(x, y) {
    return Math.max(heightAt(x, y), WATER);
}

// ---------- Geometrías y materiales ----------
const GEO = {
    sph: new THREE.IcosahedronGeometry(1, 3),
    sphL: new THREE.IcosahedronGeometry(1, 1),
    sph0: new THREE.IcosahedronGeometry(1, 0),
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 10),
    cylT: new THREE.CylinderGeometry(.6, 1, 1, 10),
    cone: new THREE.ConeGeometry(1, 1, 10),
    cone4: new THREE.ConeGeometry(1, 1, 4),
    dode: new THREE.DodecahedronGeometry(1, 1),
    rock: new THREE.DodecahedronGeometry(1, 0),
    tetra: new THREE.TetrahedronGeometry(1),
    octa: new THREE.OctahedronGeometry(1)
};

function mat(col, opts = {}) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: .82, metalness: 0 }, opts));
}

function part(parent, geo, col, pos, scale, rot, opts) {
    let m = new THREE.Mesh(GEO[geo], mat(col, opts));
    m.position.set(pos[0], pos[1], pos[2]);
    if (typeof scale === 'number') m.scale.setScalar(scale);
    else m.scale.set(scale[0], scale[1], scale[2]);
    if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
    m.castShadow = true;
    parent.add(m);
    return m;
}

function pivot(parent, pos) {
    let g = new THREE.Group();
    g.position.set(pos[0], pos[1], pos[2]);
    parent.add(g);
    return g;
}

function eyes(g, x, y, z, s = 1.4) {
    for (let k of [-1, 1]) {
        part(g, 'sphL', '#1a1410', [x, y, z * k], s, null, { roughness: .2 });
        part(g, 'sph0', '#ffffff', [x + s * .45, y + s * .4, z * k + s * .2 * k], s * .28, null, { emissive: '#ffffff', emissiveIntensity: .6 });
    }
}

// Cuadrúpedo: mira hacia +X. Patas con pivote en la cadera, cabeza con mandíbula articulada
function quad(g, o) {
    let L = o.len, BH = o.bh, BW = o.bw, LL = o.leg, by = LL + BH * .42;
    let rig = { kind: 'quad', legs: [], head: null, tail: null, jaw: null };
    rig.body = part(g, 'sph', o.col, [0, by, 0], [L / 2, BH / 2, BW / 2]);
    part(g, 'sph', o.col, [L * .26, by + BH * .08, 0], [L * .3, BH * .52, BW * .5]);
    if (o.belly) part(g, 'sph', o.belly, [0, by - BH * .2, 0], [L * .4, BH * .3, BW * .38]);
    for (let [lx, lz] of [[L * .3, BW * .3], [L * .3, -BW * .3], [-L * .3, BW * .3], [-L * .3, -BW * .3]]) {
        let hip = pivot(g, [lx, LL + 1, lz]);
        part(hip, 'sph', o.legCol || o.col, [0, -1, 0], [o.legW * 1.5, o.legW * 2, o.legW * 1.4]);
        part(hip, 'cylT', o.legCol || o.col, [0, -LL / 2, 0], [o.legW, LL + 2, o.legW]);
        part(hip, 'sph', o.hoof || o.paw || o.legCol || o.col, [o.legW * .3, -LL + .3, 0], [o.legW * 1.2, o.legW * .6, o.legW * 1.1]);
        rig.legs.push(hip);
    }
    let head = pivot(g, [L / 2 + o.head * .2, by + (o.neck || 0), 0]);
    if (o.neck > 4) part(g, 'cylT', o.col, [L / 2 - 2, by + o.neck / 2, 0], [o.head * .55, o.neck + 4, o.head * .5], [0, 0, -.5]);
    part(head, 'sph', o.headCol || o.col, [o.head * .3, 0, 0], [o.head * 1.05, o.head * .85, o.head * .85]);
    if (o.snout) part(head, 'sph', o.snout, [o.head * 1.05, -o.head * .15, 0], [o.head * .55, o.head * .38, o.head * .5]);
    part(head, 'sph0', '#1b1512', [o.head * 1.55, o.head * .02, 0], o.head * .14);
    let jaw = pivot(head, [o.head * .55, -o.head * .38, 0]);
    part(jaw, 'sph', o.jawCol || o.snout || o.col, [o.head * .4, -o.head * .05, 0], [o.head * .6, o.head * .18, o.head * .42]);
    eyes(head, o.head * .85, o.head * .32, o.head * .45, Math.max(.8, o.head * .13));
    rig.head = head;
    rig.jaw = jaw;
    if (o.tail) {
        let t = pivot(g, [-L / 2 + 1, by + BH * .15, 0]);
        part(t, 'cylT', o.tailCol || o.col, [-o.tail / 2, -o.tail * .2, 0], [1.2, o.tail, 1.2], [0, 0, 1.15]);
        rig.tail = t;
    }
    return rig;
}

function earPair(head, col, x, y, z, s, inner) {
    for (let k of [-1, 1]) {
        part(head, 'sph', col, [x, y, z * k], [s * .45, s, s * .7]);
        if (inner) part(head, 'sph', inner, [x + s * .2, y - s * .1, z * k], [s * .2, s * .7, s * .45]);
    }
}

function buildModel(id) {
    let g = new THREE.Group(), rig = { kind: 'quad', legs: [] };
    let inner = new THREE.Group();
    g.add(inner);
    let q;
    switch (id) {
        case 'lion':
            q = quad(inner, { len: 34, bh: 15, bw: 14, leg: 11, legW: 2.6, col: '#c99446', belly: '#e6c48c', head: 7.2, snout: '#ecd3a2', tail: 17, neck: 5, paw: '#b8843c' });
            part(q.head, 'sph', '#7d4a1f', [-.5, 1.4, 0], [8.5, 11, 11]);
            part(q.head, 'sph', '#965a26', [-2.8, 3.4, 0], [8, 9, 10]);
            part(q.head, 'sph', '#d9a95c', [3, 0, 0], [6.6, 5.8, 5.9]);
            earPair(q.head, '#a46d31', .5, 7.2, 4.2, 2.6);
            part(q.tail, 'sph', '#6b3f1b', [-16, -4, 0], 2.4);
            Object.assign(rig, q);
            break;
        case 'elephant':
            q = quad(inner, { len: 46, bh: 26, bw: 25, leg: 16, legW: 5.2, col: '#8f9aa0', head: 11, tail: 10, neck: 6, legCol: '#86929a', paw: '#c9c3b5' });
            for (let k of [-1, 1]) part(q.head, 'sph', '#86919a', [-1, 2, 11 * k], [3, 11, 9]);
            let trunk = pivot(q.head, [11, -2, 0]);
            for (let i = 0; i < 6; i++) part(trunk, 'cyl', '#939fa6', [2 + i * 1.1, -2 - i * 3.6, 0], [2.9 - i * .32, 4.6, 2.9 - i * .32], [0, 0, .25 - i * .11]);
            for (let k of [-1, 1]) part(q.head, 'cone', '#f4ecd6', [10, -7, 4.5 * k], [1.4, 11, 1.4], [0, 0, -2.4]);
            rig.trunk = trunk;
            Object.assign(rig, q);
            break;
        case 'buffalo':
            q = quad(inner, { len: 38, bh: 19, bw: 17, leg: 12, legW: 3.2, col: '#4a423a', head: 8, snout: '#3a332d', tail: 12, neck: 2, hoof: '#1d1915' });
            part(inner, 'sph', '#564d43', [6, 25, 0], [12, 8, 9]);
            for (let k of [-1, 1]) {
                part(q.head, 'cyl', '#d8cba3', [1, 6, 5 * k], [1.8, 9, 1.8], [k * 1.2, 0, 0]);
                part(q.head, 'cone', '#d8cba3', [3, 9, 10 * k], [1.6, 6, 1.6], [0, 0, -.6]);
            }
            Object.assign(rig, q);
            break;
        case 'mongoose':
            q = quad(inner, { len: 30, bh: 9, bw: 8, leg: 5, legW: 1.6, col: '#a98b66', belly: '#d2bb98', head: 5, snout: '#c4a782', tail: 20, neck: 2, tailCol: '#7d6143' });
            earPair(q.head, '#7d6143', 0, 4, 3, 1.8);
            Object.assign(rig, q);
            break;
        case 'wolf':
            q = quad(inner, { len: 31, bh: 12, bw: 10, leg: 12, legW: 2, col: '#7d828b', belly: '#d7d8dc', head: 5.8, snout: '#b9bcc2', tail: 15, tailCol: '#61666e', neck: 5, paw: '#5c6068' });
            for (let k of [-1, 1]) part(q.head, 'cone4', '#4c5058', [-.5, 6.2, 2.6 * k], [1.6, 4.5, 1.6], [k * .2, 0, 0]);
            part(inner, 'sph', '#9da2aa', [12, 20, 0], [7, 6, 6]);
            Object.assign(rig, q);
            break;
        case 'bear':
            q = quad(inner, { len: 42, bh: 24, bw: 22, leg: 13, legW: 5, col: '#5a3d2b', belly: '#6c4b36', head: 9, snout: '#a17a58', tail: 3, neck: 4, paw: '#3e2a1d' });
            earPair(q.head, '#4a3223', -.5, 7.5, 5.5, 3);
            part(inner, 'sph', '#634431', [10, 30, 0], [11, 8, 11]);
            Object.assign(rig, q);
            break;
        case 'hippo':
            q = quad(inner, { len: 46, bh: 22, bw: 24, leg: 9, legW: 5, col: '#7d6c7e', belly: '#c7a0a6', head: 11, snout: '#94808f', jawCol: '#c99aa1', tail: 5, neck: 3 });
            part(q.head, 'box', '#8a798b', [9, -2, 0], [15, 10, 15]);
            for (let k of [-1, 1]) {
                part(q.head, 'sph', '#7d6c7e', [-2, 8, 5 * k], 2.2);
                part(q.head, 'sph0', '#3a2f3a', [15, 3, 3 * k], 1.2);
                part(q.jaw, 'cone', '#f3ead2', [8, 3, 4 * k], [1, 4, 1]);
            }
            Object.assign(rig, q);
            break;
        case 'antelope':
            q = quad(inner, { len: 26, bh: 12, bw: 9, leg: 14, legW: 1.6, col: '#c08447', belly: '#f2e2c4', head: 5, snout: '#e6cfa6', tail: 6, neck: 9, hoof: '#2b2119' });
            for (let k of [-1, 1]) part(q.head, 'cone', '#3c2c1e', [-1, 9, 2 * k], [1, 13, 1], [k * .15, 0, .35]);
            earPair(q.head, '#c08447', -1, 4, 4, 2);
            Object.assign(rig, q);
            break;
        case 'deer':
            q = quad(inner, { len: 28, bh: 13, bw: 10, leg: 14, legW: 1.8, col: '#8a5a33', belly: '#d9bb94', head: 5.5, snout: '#5e3f25', tail: 5, neck: 9, hoof: '#2b2119' });
            for (let k of [-1, 1]) {
                let a = pivot(q.head, [-1, 5, 2.5 * k]);
                part(a, 'cyl', '#e2d2b0', [0, 5, 2 * k], [.9, 11, .9], [k * .4, 0, 0]);
                part(a, 'cyl', '#e2d2b0', [2, 8, 3.5 * k], [.7, 6, .7], [k * .3, 0, -.8]);
                part(a, 'cyl', '#e2d2b0', [-1.5, 9, 4 * k], [.7, 5, .7], [k * .5, 0, .7]);
            }
            Object.assign(rig, q);
            break;
        case 'boar':
            q = quad(inner, { len: 26, bh: 14, bw: 12, leg: 7, legW: 2.4, col: '#5a4535', head: 6.5, snout: '#3b2c22', tail: 5, neck: 1, hoof: '#1d1712' });
            part(inner, 'sph', '#4a382b', [4, 17, 0], [10, 4, 4]);
            for (let k of [-1, 1]) part(q.head, 'cone', '#eee3c6', [8, -2, 2.8 * k], [.7, 4, .7], [0, 0, -.6]);
            earPair(q.head, '#4a382b', -1, 5, 3, 2);
            Object.assign(rig, q);
            break;
        case 'rabbit':
            q = quad(inner, { len: 14, bh: 10, bw: 9, leg: 3, legW: 1.8, col: '#a39686', belly: '#e9e1d5', head: 4.5, snout: '#ece4d8', tail: 0, neck: 3 });
            for (let k of [-1, 1]) part(q.head, 'sph', '#a39686', [-1, 8, 1.8 * k], [1.4, 5.5, 2]);
            part(inner, 'sph', '#f5f1ea', [-7.5, 7, 0], 2.4);
            Object.assign(rig, q);
            rig.hop = true;
            break;
        case 'rodent':
            q = quad(inner, { len: 12, bh: 6, bw: 6, leg: 2, legW: 1.1, col: '#857a6e', belly: '#c9bfb2', head: 3.2, snout: '#d9a7a1', tail: 10, neck: 1, tailCol: '#c99a96' });
            earPair(q.head, '#c99a96', -.5, 3, 2, 1.6);
            Object.assign(rig, q);
            break;
        case 'shark': {
            rig.kind = 'swim';
            part(inner, 'sph', '#71909f', [0, 0, 0], [24, 7.5, 9]);
            part(inner, 'sph', '#e8eef0', [2, -2.8, 0], [19, 4.4, 7]);
            part(inner, 'sph', '#7d9cab', [17, .4, 0], [8, 5.5, 6.6]);
            part(inner, 'cone4', '#5b7a89', [-1, 11, 0], [5.5, 13, 1.6], [0, 0, -.35]);
            for (let k of [-1, 1]) part(inner, 'cone4', '#66879a', [4, -3, 9 * k], [4, 12, 1.2], [k * 1.3, 0, -.5]);
            let tail = pivot(inner, [-22, 0, 0]);
            part(tail, 'cone4', '#5b7a89', [-5, 6, 0], [3.5, 14, 1.4], [0, 0, .7]);
            part(tail, 'cone4', '#5b7a89', [-4, -4, 0], [3, 9, 1.2], [0, 0, 2.3]);
            eyes(inner, 21, 2, 4.6, 1.1);
            let jaw = pivot(inner, [18, -3, 0]);
            part(jaw, 'sph', '#dfe6e8', [3, -.5, 0], [6, 1.6, 5]);
            rig.tail = tail;
            rig.jaw = jaw;
            break;
        }
        case 'fish':
        case 'school': {
            rig.kind = 'swim';
            let n = id === 'school' ? 6 : 1;
            rig.fishes = [];
            for (let i = 0; i < n; i++) {
                let f = pivot(inner, n > 1 ? [rnd(-9, 9), rnd(-2, 2), rnd(-9, 9)] : [0, 0, 0]);
                let s = n > 1 ? .45 : 1;
                part(f, 'sph', n > 1 ? '#b9d4dd' : '#d98b3d', [0, 0, 0], [8 * s, 4.5 * s, 2.6 * s], null, { metalness: .3, roughness: .4 });
                part(f, 'cone4', n > 1 ? '#8fb3c2' : '#b86a2a', [-9 * s, 0, 0], [3.5 * s, 6 * s, 1 * s], [0, 0, Math.PI / 2]);
                rig.fishes.push(f);
            }
            break;
        }
        case 'croc': {
            let by = 4.5;
            part(inner, 'sph', '#5f7d3a', [0, by, 0], [19, 4.8, 9.5]);
            part(inner, 'sph', '#b3be82', [0, by - 2, 0], [16, 2.6, 8]);
            for (let x of [-12, -6, 0, 6, 12]) for (let k of [-1, 1]) part(inner, 'cone4', '#455c2b', [x, by + 4.2, 3.2 * k], [1.4, 2.6, 1.4]);
            let head = pivot(inner, [17, by + .5, 0]);
            part(head, 'box', '#62803c', [8, .6, 0], [20, 3.4, 7.5]);
            let jaw = pivot(head, [0, -1.2, 0]);
            part(jaw, 'box', '#55732f', [8, -.8, 0], [19, 1.8, 7]);
            for (let i = 0; i < 5; i++) for (let k of [-1, 1]) part(jaw, 'cone4', '#f2ecd4', [4 + i * 3, .6, 3.4 * k], [.5, 1.4, .5]);
            for (let k of [-1, 1]) part(head, 'sph', '#c9b45a', [1, 3, 2.8 * k], 1.5, null, { roughness: .3 });
            let tail = pivot(inner, [-18, by, 0]);
            part(tail, 'cone', '#56722f', [-11, 0, 0], [4.8, 24, 3.2], [0, 0, Math.PI / 2]);
            for (let [lx, lz] of [[10, 9], [10, -9], [-9, 9], [-9, -9]]) {
                let hip = pivot(inner, [lx, by, lz]);
                part(hip, 'cyl', '#52702e', [0, -2.5, lz > 0 ? 1 : -1], [1.8, 5, 1.8], [lz > 0 ? .5 : -.5, 0, 0]);
                rig.legs.push(hip);
            }
            rig.head = head;
            rig.tail = tail;
            rig.jaw = jaw;
            break;
        }
        case 'cobra':
        case 'snake': {
            rig.kind = 'snake';
            let s = id === 'snake' ? .7 : 1,
                col = id === 'snake' ? '#7d6a3e' : '#6f9147',
                light = id === 'snake' ? '#c2ad6c' : '#c9d78a';
            rig.segs = [];
            for (let i = 0; i < 10; i++) rig.segs.push(part(inner, 'sph', i % 2 ? col : '#5f7f3c', [-i * 4 * s, 2.4 * s, 0], [3.3 * s * (1 - i * .06), 2.4 * s, 3.3 * s * (1 - i * .06)]));
            let neck = pivot(inner, [3 * s, 2 * s, 0]);
            part(neck, 'cyl', col, [0, 7 * s, 0], [2.4 * s, 14 * s, 2.4 * s]);
            if (id === 'cobra') part(neck, 'sph', light, [-.5, 11, 0], [1.6, 7, 7]);
            let head = pivot(neck, [2 * s, 14 * s, 0]);
            part(head, 'sph', col, [1.5 * s, 0, 0], [4.2 * s, 2.4 * s, 3 * s]);
            eyes(head, 3.2 * s, 1.2 * s, 1.6 * s, .8 * s);
            part(head, 'cone4', '#c43b3b', [6 * s, -.5, 0], [.5, 3, .5], [0, 0, -Math.PI / 2]);
            rig.head = head;
            rig.neck = neck;
            break;
        }
        case 'lizard': {
            part(inner, 'sph', '#7a9b46', [0, 2.2, 0], [8, 2.2, 3.4]);
            let head = pivot(inner, [8, 2.4, 0]);
            part(head, 'sph', '#86a84f', [2, 0, 0], [3.4, 1.8, 2.4]);
            eyes(head, 3, 1, 1.4, .7);
            let tail = pivot(inner, [-7, 2.2, 0]);
            part(tail, 'cone', '#6f8f3f', [-6, 0, 0], [1.8, 12, 1.4], [0, 0, Math.PI / 2]);
            for (let [lx, lz] of [[4, 4], [4, -4], [-4, 4], [-4, -4]]) {
                let hip = pivot(inner, [lx, 2, lz]);
                part(hip, 'cyl', '#6f8f3f', [0, -1, 0], [.8, 2.4, .8], [lz > 0 ? .6 : -.6, 0, 0]);
                rig.legs.push(hip);
            }
            rig.head = head;
            rig.tail = tail;
            break;
        }
        case 'eagle':
        case 'bird':
        case 'bat': {
            rig.kind = 'fly';
            let bat = id === 'bat', s = id === 'bird' ? .45 : bat ? .7 : 1,
                col = bat ? '#3a3038' : id === 'bird' ? '#5b7fb0' : '#6e4628',
                wcol = bat ? '#2a2229' : id === 'bird' ? '#3e5f8c' : '#53341f';
            part(inner, 'sph', col, [0, 0, 0], [12 * s, 6 * s, 6.5 * s]);
            let head = pivot(inner, [11 * s, 2 * s, 0]);
            part(head, 'sph', bat ? '#4a3d47' : id === 'bird' ? '#f0d36c' : '#f5efe0', [0, 0, 0], [5.5 * s, 5 * s, 5 * s]);
            if (bat) {
                for (let k of [-1, 1]) part(head, 'cone4', '#3a3038', [-1, 6 * s, 2.5 * k * s], [2 * s, 7 * s, 2 * s]);
                part(head, 'sph', '#c78a8a', [4.5 * s, -1 * s, 0], [1.6 * s, 1.2 * s, 2 * s]);
            } else part(head, 'cone4', '#e6b13c', [6 * s, -.8 * s, 0], [1.6 * s, 5 * s, 1.6 * s], [0, 0, -Math.PI / 2]);
            eyes(head, 3 * s, 1.4 * s, 2.8 * s, .9 * s);
            if (!bat) part(inner, 'box', wcol, [-14 * s, 0, 0], [10 * s, 1.2 * s, 9 * s]);
            rig.wings = [];
            for (let k of [-1, 1]) {
                let w = pivot(inner, [1 * s, 1.5 * s, 4 * s * k]);
                part(w, 'box', wcol, [-1 * s, 0, 13 * s * k], [11 * s, 1 * s, 26 * s]);
                part(w, 'box', bat ? '#1d171c' : '#2e2116', [-5 * s, -.3, 22 * s * k], [6 * s, .9 * s, 10 * s]);
                if (bat) for (let i = 0; i < 3; i++) part(w, 'cyl', '#1d171c', [-2 * s - i * 3 * s, .6, 14 * s * k], [.4, 24 * s, .4], [Math.PI / 2, 0, 0]);
                w.userData.k = k;
                rig.wings.push(w);
            }
            if (!bat) for (let k of [-1, 1]) part(inner, 'cyl', '#e6b13c', [-2 * s, -6 * s, 2 * s * k], [1 * s, 5 * s, 1 * s]);
            rig.head = head;
            break;
        }
        case 'insect': {
            rig.kind = 'swarm';
            rig.bugs = [];
            for (let i = 0; i < 9; i++) {
                let b = part(inner, 'sph0', i % 3 ? '#2d2a20' : '#6b8f2a', [0, 0, 0], 1.3);
                b.userData.o = [rnd(0, TAU), rnd(3, 9), rnd(2, 9), rnd(1.5, 3.5)];
                rig.bugs.push(b);
            }
            break;
        }
        case 'plant': {
            rig.kind = 'static';
            part(inner, 'sph', '#46813a', [0, 6, 0], [9, 7, 9]);
            part(inner, 'sph', '#5f9c45', [4, 9, 3], [6, 5, 6]);
            part(inner, 'sph', '#3a6d30', [-4, 7, -3], [6, 5, 6]);
            for (let i = 0; i < 7; i++) part(inner, 'sph0', i % 2 ? '#f2d14e' : '#f08aa8', [rnd(-7, 7), rnd(9, 13), rnd(-7, 7)], 1.3);
            break;
        }
        case 'water': {
            rig.kind = 'static';
            let pool = new THREE.Mesh(new THREE.CircleGeometry(12, 20), mat('#4fa6bd', { roughness: .1, metalness: .1, transparent: true, opacity: .9 }));
            pool.rotation.x = -Math.PI / 2;
            pool.position.y = .6;
            pool.receiveShadow = true;
            inner.add(pool);
            for (let i = 0; i < 9; i++) {
                let a = i / 9 * TAU;
                part(inner, 'rock', '#8e8a7c', [Math.cos(a) * 13, .8, Math.sin(a) * 13], [2.6, 1.8, 2.4], [a, a * 2, 0]);
            }
            break;
        }
    }
    g.userData.rig = rig;
    g.userData.inner = inner;
    let mats = [];
    g.traverse(o => {
        if (o.material) mats.push(o.material);
    });
    g.userData.mats = mats;
    return g;
}

// ---------- Escena ----------
function setup3D() {
    try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    } catch (e) {
        renderer = null;
        return;
    }
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    scene = new THREE.Scene();
    let horizon = new THREE.Color('#cfdcd3');
    scene.fog = new THREE.Fog(horizon, 750, 2100);
    scene.background = horizon;
    skyMesh = new THREE.Mesh(new THREE.SphereGeometry(3200, 32, 16), new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color('#6fa3d8') }, mid: { value: new THREE.Color('#b9d2e2') }, bot: { value: horizon } },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.08 ? mix(mid, top, smoothstep(0.08, 0.6, h)) : mix(bot, mid, smoothstep(-0.05, 0.08, h)); gl_FragColor = vec4(c, 1.0); }'
    }));
    scene.add(skyMesh);
    cam3 = new THREE.PerspectiveCamera(48, 1, 5, 6000);
    hemi = new THREE.HemisphereLight('#dfeeff', '#5d6b3d', 1.15);
    scene.add(hemi);
    sun = new THREE.DirectionalLight('#fff0d4', 2.6);
    sun.castShadow = true;
    let mobile = Math.min(window.innerWidth, window.innerHeight) < 700;
    sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    let sc = sun.shadow.camera;
    sc.left = -460; sc.right = 460; sc.top = 460; sc.bottom = -460; sc.near = 10; sc.far = 1600;
    sun.shadow.bias = -.0005;
    sun.shadow.normalBias = .8;
    scene.add(sun, sun.target);
    computeTerrain();
    buildTerrain();
    buildWater();
    buildRocksAndCaves();
    buildDecor();
    buildZones();
    buildMinimap();
    buildAim();
    markerTarget = new THREE.Mesh(new THREE.RingGeometry(6, 9, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, depthWrite: false }));
    markerTarget.rotation.x = -Math.PI / 2;
    markerLock = new THREE.Mesh(new THREE.RingGeometry(30, 34, 40), new THREE.MeshBasicMaterial({ color: '#fff5b5', transparent: true, opacity: .9, depthWrite: false }));
    markerLock.rotation.x = -Math.PI / 2;
    scene.add(markerTarget, markerLock);
}

function computeTerrain() {
    for (let j = 0; j < GNY; j++)
        for (let i = 0; i < GNX; i++) heights[j * GNX + i] = rawHeight(GX0 + i * G, GY0 + j * G);
    let c = new THREE.Color(),
        grassA = new THREE.Color('#7fa457'), grassB = new THREE.Color('#5f8a45'), grassC = new THREE.Color('#93ad5e'), sav = new THREE.Color('#bba965'),
        sand = new THREE.Color('#d4c48e'), mud = new THREE.Color('#857d58'), deep = new THREE.Color('#38605a'),
        rock = new THREE.Color('#8b8272'), rockD = new THREE.Color('#5f594f'), snow = new THREE.Color('#f1f4f5'), plat = new THREE.Color('#c0a468'),
        pine = new THREE.Color('#4d6440'), cave = new THREE.Color('#4a4238'), forest = new THREE.Color('#4f7a3c');
    for (let j = 0; j < GNY; j++)
        for (let i = 0; i < GNX; i++) {
            let k = j * GNX + i, x = GX0 + i * G, y = GY0 + j * G, h = heights[k];
            let hx = heights[j * GNX + Math.min(GNX - 1, i + 1)] - heights[j * GNX + Math.max(0, i - 1)],
                hy = heights[Math.min(GNY - 1, j + 1) * GNX + i] - heights[Math.max(0, j - 1) * GNX + i],
                slope = Math.hypot(hx, hy) / (G * 2);
            let inside = x > 10 && x < W - 10 && y > 10 && y < H - 10;
            let n = .5 + .5 * Math.sin(x * .05 + Math.cos(y * .043) * 2) * Math.cos(y * .037), n2 = .5 + .5 * Math.sin(x * .011 - y * .013 + Math.sin(y * .02));
            if (!inside && h > 8) {
                c.copy(pine).lerp(rock, smooth(20, 70, h)).lerp(rockD, slope > .9 ? .5 : 0).lerp(snow, smooth(150, 210, h));
            } else if (h < WATER + .2) {
                c.copy(mud).lerp(deep, smooth(WATER - 1, WATER - 10, h));
            } else if (caveMound(x, y) < 0) {
                c.copy(cave).offsetHSL(0, 0, (n - .5) * .05);
            } else {
                let s = shoreDist(x, y), t = (x + y) / (W + H);
                c.copy(grassA).lerp(grassB, n2 * .6).lerp(grassC, (1 - n2) * n * .5);
                c.lerp(sav, smooth(.55, .85, t) * .8 + (x > 1650 && y > 1350 ? .35 : 0));
                c.lerp(forest, x < 900 && y > 850 && y < 1700 ? .55 : x < 1000 && y < 750 ? .3 : 0);
                c.offsetHSL(0, 0, (n - .5) * .07);
                c.lerp(plat, plateau(x, y) * .55);
                let cm = caveMound(x, y);
                if (cm > 0) c.lerp(rock, cm * .75);
                if (slope > .5) c.lerp(rock, smooth(.5, 1.1, slope));
                c.lerp(sand, 1 - smooth(4, 30, s));
            }
            vcolors[k * 3] = c.r;
            vcolors[k * 3 + 1] = c.g;
            vcolors[k * 3 + 2] = c.b;
        }
}

function buildTerrain() {
    let pos = new Float32Array(GNX * GNY * 3);
    for (let j = 0; j < GNY; j++)
        for (let i = 0; i < GNX; i++) {
            let k = j * GNX + i;
            pos[k * 3] = GX0 + i * G;
            pos[k * 3 + 1] = heights[k];
            pos[k * 3 + 2] = GY0 + j * G;
        }
    let idx = new Uint32Array((GNX - 1) * (GNY - 1) * 6), n = 0;
    for (let j = 0; j < GNY - 1; j++)
        for (let i = 0; i < GNX - 1; i++) {
            let a = j * GNX + i, b = a + 1, d = a + GNX, e = d + 1;
            idx[n++] = a; idx[n++] = d; idx[n++] = b; idx[n++] = b; idx[n++] = d; idx[n++] = e;
        }
    let geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(vcolors, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeVertexNormals();
    let m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, metalness: 0 }));
    m.receiveShadow = true;
    scene.add(m);
}

function buildWater() {
    let geo = new THREE.PlaneGeometry(W + 240, H + 240, 130, 105);
    geo.rotateX(-Math.PI / 2);
    geo.translate(W / 2, WATER, H / 2);
    waterMesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#2a7d96', roughness: .12, metalness: .15, transparent: true, opacity: .8 }));
    waterMesh.userData.base = Float32Array.from(geo.attributes.position.array);
    waterMesh.receiveShadow = true;
    scene.add(waterMesh);
}

function instanced(geo, material, list, setup, shadow = true) {
    let m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length)),
        o = new THREE.Object3D(),
        c = new THREE.Color();
    list.forEach((d, i) => {
        o.rotation.set(0, 0, 0);
        setup(d, o, c, i);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        m.setColorAt(i, c);
    });
    m.count = list.length;
    m.castShadow = shadow;
    m.receiveShadow = true;
    scene.add(m);
    return m;
}

// Rocas sólidas (las mismas que bloquean el paso) y cuevas
function buildRocksAndCaves() {
    let rng = seeded(77), rocks = [];
    for (let s of solids) {
        let n = s.ridge ? 2 : 3;
        for (let k = 0; k < n; k++) rocks.push({ x: s.x + (rng() - .5) * s.r * .6, y: s.y + (rng() - .5) * s.r * .6, sx: s.r * (.7 + rng() * .4), sy: s.r * (s.ridge ? 1.3 + rng() * .8 : .7 + rng() * .5), sz: s.r * (.7 + rng() * .4), a: rng() * 6, b: rng() * 6, c: rng() });
    }
    for (let c of caves) {
        let R = c.r + c.wall / 2;
        for (let i = 0; i < 26; i++) {
            let a = i / 26 * TAU;
            if (angDiff(a, c.door) < c.gap + .08) continue;
            rocks.push({ x: c.x + Math.cos(a) * R, y: c.y + Math.sin(a) * R, sx: 24 + rng() * 8, sy: 30 + rng() * 16, sz: 20 + rng() * 8, a: rng() * 6, b: rng() * 6, c: rng() });
        }
        for (let k of [-1, 1]) {
            let a = c.door + k * (c.gap + .02);
            rocks.push({ x: c.x + Math.cos(a) * (R + 4), y: c.y + Math.sin(a) * (R + 4), sx: 18, sy: 52, sz: 18, a: 0, b: a, c: .5 });
        }
        // Techo (cúpula abierta por la boca) que se vuelve translúcido al entrar
        let roofMat = mat('#6f665a', { roughness: 1, flatShading: true, transparent: true, opacity: 1, side: THREE.DoubleSide });
        let rh = c.r + c.wall * .8;
        let roof = new THREE.Mesh(new THREE.SphereGeometry(rh, 24, 10, c.door + Math.PI / 2 + c.gap, TAU - c.gap * 2, 0, Math.PI / 2), roofMat);
        roof.scale.y = .62;
        roof.rotation.y = Math.PI;
        roof.position.set(c.x, caveFloor(c) - 2, c.y);
        roof.castShadow = true;
        roof.receiveShadow = true;
        scene.add(roof);
        c.roof = roof;
        // Arco de la entrada
        let arch = new THREE.Mesh(new THREE.TorusGeometry(c.r * .55, 9, 8, 16, Math.PI), mat('#625a4f', { flatShading: true }));
        arch.position.set(c.x + Math.cos(c.door) * (R + 6), caveFloor(c) - 4, c.y + Math.sin(c.door) * (R + 6));
        arch.rotation.y = -c.door + Math.PI / 2;
        arch.castShadow = true;
        scene.add(arch);
        c.arch = arch;
        // Interior: cristales y hongos luminosos
        let glow = [];
        for (let i = 0; i < 14; i++) {
            let a = rng() * TAU, d = 20 + rng() * (c.r - 30);
            if (angDiff(a, c.door) < .7 && d > c.r * .5) continue;
            glow.push({ x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d, s: 2 + rng() * 4, k: i % 3 });
        }
        instanced(GEO.octa, new THREE.MeshStandardMaterial({ color: '#7fe0ff', emissive: '#2fb5e0', emissiveIntensity: 1.4, roughness: .2 }), glow.filter(g => g.k === 0), (d, o, col) => {
            o.position.set(d.x, caveFloor(c) + d.s * 1.4, d.y);
            o.scale.set(d.s * .6, d.s * 2, d.s * .6);
            o.rotation.set(d.x, 0, d.y * .1);
            col.set('#ffffff');
        }, false);
        instanced(GEO.sphL, new THREE.MeshStandardMaterial({ color: '#d8ff9a', emissive: '#8ed64b', emissiveIntensity: 1.1, roughness: .5 }), glow.filter(g => g.k > 0), (d, o, col) => {
            o.position.set(d.x, caveFloor(c) + d.s * .7, d.y);
            o.scale.set(d.s, d.s * .5, d.s);
            col.set('#ffffff');
        }, false);
    }
    instanced(GEO.rock, mat('#ffffff', { roughness: .95, flatShading: true }), rocks, (d, o, col) => {
        o.position.set(d.x, heightAt(d.x, d.y) + d.sy * .35, d.y);
        o.scale.set(d.sx, d.sy, d.sz);
        o.rotation.set(d.a * .15, d.b, d.a * .1);
        col.setHSL(.09, .1 + d.c * .08, .42 + d.c * .14);
    });
}

function buildDecor() {
    let rng = seeded(9137), broad = [], acacia = [], pinesIn = [], small = [], grass = [], flowers = [], pines = [], reeds = [], ferns = [];
    const blocked = (x, y, m) => shoreDist(x, y) < m || bases.some(b => Math.hypot(b.x - x, b.y - y) < 120) || zones.some(z => Math.hypot(z.x - x, z.y - y) < (z.central ? 70 : 42)) || caves.some(c => Math.hypot(c.x - x, c.y - y) < c.r + c.wall + 18) || solids.some(s => Math.hypot(s.x - x, s.y - y) < s.r + 12);
    for (let i = 0; i < 5200; i++) {
        let x = 40 + rng() * (W - 80), y = 40 + rng() * (H - 80), r = rng();
        let forestW = x < 900 && y > 850 && y < 1700, woodsNW = x < 1050 && y < 760, sav = x > 1650 && y > 1350, pl = plateau(x, y) > .5;
        let p = forestW ? .42 : woodsNW ? .26 : sav ? .1 : pl ? .1 : .05;
        if (r < p) {
            if (blocked(x, y, 22)) continue;
            let s = 10 + rng() * 15;
            if (sav || pl) acacia.push({ x, y, r: s });
            else if (woodsNW && rng() < .45) pinesIn.push({ x, y, r: s * .8, h: heightAt(x, y) });
            else broad.push({ x, y, r: s, k: rng() });
        } else if (r < p + .06) {
            if (!blocked(x, y, 6)) small.push({ x, y, r: 4 + rng() * 7 });
        } else if (r < p + .16 && forestW) {
            if (!blocked(x, y, 8)) ferns.push({ x, y, r: 4 + rng() * 4 });
        }
    }
    for (let i = 0; i < 9000; i++) {
        let x = 30 + rng() * (W - 60), y = 30 + rng() * (H - 60);
        if (shoreDist(x, y) < 4 || caveMound(x, y) !== 0 && caveMound(x, y) < 0) continue;
        if (rng() < .07) flowers.push({ x, y, c: rng() });
        else grass.push({ x, y, c: rng(), s: rng() });
    }
    for (let i = 0; i < 3200; i++) {
        let x = -EXT + rng() * (W + EXT * 2), y = -EXT + rng() * (H + EXT * 2);
        if (x > 5 && x < W - 5 && y > 5 && y < H - 5) continue;
        let h = heightAt(x, y);
        if (h > 6 && h < 140) pines.push({ x, y, r: 10 + rng() * 14, h });
    }
    for (let i = 0; i < 6000; i++) {
        let x = rng() * W, y = rng() * H, s = shoreDist(x, y);
        if (s > -14 && s < 7 && !bases.some(b => Math.hypot(b.x - x, b.y - y) < 80)) reeds.push({ x, y, k: rng() });
    }
    let trunkMat = mat('#6a4e33'), leaf = mat('#ffffff', { roughness: .9 }), plain = mat('#ffffff', { roughness: .95 });
    instanced(GEO.cylT, trunkMat, broad.concat(acacia), (d, o, c) => {
        let h = acacia.includes(d) ? 22 + d.r * .6 : 14 + d.r * .5;
        o.position.set(d.x, heightAt(d.x, d.y) + h / 2 - 1, d.y);
        o.scale.set(2 + d.r * .08, h, 2 + d.r * .08);
        o.rotation.set((d.r % 1 - .5) * .12, 0, (d.x % 1 - .5) * .12);
        c.set('#ffffff');
    });
    instanced(GEO.sphL, leaf, broad.flatMap(d => [0, 1, 2, 3].map(kk => Object.assign({}, d, { kk }))), (d, o, c) => {
        let h = 14 + d.r * .5, s = d.r * (d.kk ? .72 : 1.05), ox = [0, -.45, .42, .05][d.kk] * d.r, oz = [0, -.3, .3, .45][d.kk] * d.r, oy = [0, .4, .35, .75][d.kk] * d.r;
        o.position.set(d.x + ox, heightAt(d.x, d.y) + h + d.r * .5 + oy, d.y + oz);
        o.scale.set(s, s * .88, s);
        o.rotation.set(d.x, d.y, 0);
        c.setHSL(.26 + d.kk * .012 + d.k * .03, .36 + d.k * .12, .24 + d.kk * .04 + d.k * .04);
    });
    instanced(GEO.cylT, leaf, acacia, (d, o, c) => {
        let h = 22 + d.r * .6;
        o.position.set(d.x, heightAt(d.x, d.y) + h + 2, d.y);
        o.scale.set(d.r * 1.7, 5.5, d.r * 1.5);
        o.rotation.set(Math.PI, d.x, 0);
        c.setHSL(.22, .35, .36 + (d.r % 3) * .02);
    });
    instanced(GEO.cone, leaf, pinesIn.flatMap(d => [0, 1].map(kk => Object.assign({}, d, { kk }))), (d, o, c) => {
        o.position.set(d.x, d.h + d.r * (1.4 + d.kk * 1.1), d.y);
        o.scale.set(d.r * (.85 - d.kk * .25), d.r * 2.2, d.r * (.85 - d.kk * .25));
        c.setHSL(.33, .35, .2 + d.kk * .04);
    });
    instanced(GEO.cylT, trunkMat, pinesIn, (d, o, c) => {
        o.position.set(d.x, d.h + d.r * .6, d.y);
        o.scale.set(1.6, d.r * 1.4, 1.6);
        c.set('#ffffff');
    });
    instanced(GEO.rock, mat('#ffffff', { roughness: .95, flatShading: true }), small, (d, o, c) => {
        o.position.set(d.x, heightAt(d.x, d.y) + d.r * .25, d.y);
        o.scale.set(d.r, d.r * .6, d.r * .8);
        o.rotation.set(d.x * .1, d.y, 0);
        c.setHSL(.1, .08, .45 + (d.r % 1) * .1);
    });
    instanced(GEO.cone4, plain, grass, (d, o, c) => {
        o.position.set(d.x, heightAt(d.x, d.y) + 2.2, d.y);
        o.scale.set(1.6 + d.s, 4.5 + d.s * 4, 1.6 + d.s);
        o.rotation.set((d.c - .5) * .3, d.x, (d.s - .5) * .3);
        let t = (d.x + d.y) / (W + H);
        c.setHSL(.23 - t * .08 + d.c * .03, .45, .3 + d.c * .12 + t * .08);
    }, false);
    instanced(GEO.sph0, plain, flowers, (d, o, c) => {
        o.position.set(d.x, heightAt(d.x, d.y) + 3.4, d.y);
        o.scale.setScalar(1.3);
        c.set(d.c < .35 ? '#f2d14e' : d.c < .7 ? '#f08aa8' : '#e9edf5');
    }, false);
    instanced(GEO.cone, plain, ferns, (d, o, c) => {
        o.position.set(d.x, heightAt(d.x, d.y) + d.r * .5, d.y);
        o.scale.set(d.r * 1.3, d.r, d.r * 1.3);
        c.setHSL(.3, .45, .26);
    }, false);
    instanced(GEO.cone, leaf, pines, (d, o, c) => {
        o.position.set(d.x, d.h + d.r * 1.3, d.y);
        o.scale.set(d.r * .75, d.r * 3, d.r * .75);
        c.setHSL(.33, .3, d.h > 90 ? .27 : .2);
    });
    instanced(GEO.cyl, plain, reeds, (d, o, c) => {
        o.position.set(d.x, Math.max(WATER, heightAt(d.x, d.y)) + 4, d.y);
        o.scale.set(.6, 8 + d.k * 6, .6);
        o.rotation.set((d.k - .5) * .3, 0, ((d.k * 7) % 1 - .5) * .3);
        c.setHSL(.2, .4, .38 + d.k * .1);
    }, false);
    // Bandadas de aves en el cielo
    birdsG = new THREE.Group();
    for (let i = 0; i < 14; i++) {
        let b = buildModel('bird');
        b.scale.setScalar(.8);
        b.userData.o = { a: rnd(0, TAU), r: rnd(300, 900), h: rnd(160, 260), s: rnd(.05, .1), cx: rnd(600, 2000), cy: rnd(500, 1600) };
        birdsG.add(b);
    }
    scene.add(birdsG);
}
let birdsG = null;

function groundRing(x, y, r, color, width, opacity) {
    let pts = [];
    for (let i = 0; i <= 64; i++) {
        let a = i / 64 * TAU, xx = x + Math.cos(a) * r, yy = y + Math.sin(a) * r;
        pts.push(new THREE.Vector3(xx, surfaceAt(xx, yy) + 1.4, yy));
    }
    let m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, width, 5, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity }));
    scene.add(m);
    return m;
}

function buildZones() {
    for (let z of zones) {
        if (!z.cave) groundRing(z.x, z.y, z.central ? 100 : 75, z.central ? '#ffd877' : '#f4dc84', z.central ? 2.2 : 1.4, z.central ? .85 : .55);
        z.lbl = makeLabel('zone', (z.cave ? '🕳️ ' : z.central ? '⭐ ' : '') + z.n);
    }
    bases.forEach((b, i) => {
        groundRing(b.x, b.y, 70, colors[i], 2.4, .95);
        let beam = new THREE.Mesh(new THREE.CylinderGeometry(54, 64, 160, 32, 1, true), new THREE.MeshBasicMaterial({ color: colors[i], transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false }));
        beam.position.set(b.x, surfaceAt(b.x, b.y) + 80, b.y);
        scene.add(beam);
        b.lbl = makeLabel('zone base', 'RESPAWN ' + teamNames[i].split(' ')[0], colors[i]);
    });
}

// Minimapa generado a partir de los colores del terreno
let miniImg = null;

function buildMinimap() {
    let cw = 150, ch = Math.round(150 * H / W);
    mini.width = cw;
    mini.height = ch;
    miniImg = document.createElement('canvas');
    miniImg.width = cw;
    miniImg.height = ch;
    let c = miniImg.getContext('2d'), img = c.createImageData(cw, ch);
    for (let y = 0; y < ch; y++)
        for (let x = 0; x < cw; x++) {
            let wx = x / cw * W, wy = y / ch * H, d = depth(wx, wy), k = 4 * (y * cw + x);
            let gi = Math.round((wx - GX0) / G), gj = Math.round((wy - GY0) / G), vk = (gj * GNX + gi) * 3;
            let r = vcolors[vk], g = vcolors[vk + 1], b = vcolors[vk + 2];
            if (d) [r, g, b] = d === 2 ? [.16, .42, .55] : [.33, .63, .68];
            if (solidAt(wx, wy)) [r, g, b] = [.45, .42, .38];
            img.data[k] = Math.pow(r, 1 / 2.2) * 255;
            img.data[k + 1] = Math.pow(g, 1 / 2.2) * 255;
            img.data[k + 2] = Math.pow(b, 1 / 2.2) * 255;
            img.data[k + 3] = 255;
        }
    c.putImageData(img, 0, 0);
}

// Indicadores de rango de ataque
function buildAim() {
    aimG = new THREE.Group();
    let m = (col, op) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthTest: false, depthWrite: false, side: THREE.DoubleSide });
    let sector = (th, col) => {
        let s = new THREE.Group();
        let f = new THREE.Mesh(new THREE.CircleGeometry(1, 40, -th, th * 2), m(col, .22));
        let e = new THREE.Mesh(new THREE.RingGeometry(.95, 1, 40, 1, -th, th * 2), m(col, .9));
        s.add(f, e);
        s.rotation.x = -Math.PI / 2;
        return s;
    };
    aimG.userData.atk = sector(1.05, '#ffffff');
    aimG.userData.cone = sector(.8, '#ffcf6b');
    let circle = new THREE.Group();
    circle.add(new THREE.Mesh(new THREE.CircleGeometry(1, 48), m('#9fd8ff', .16)), new THREE.Mesh(new THREE.RingGeometry(.96, 1, 64), m('#9fd8ff', .9)));
    circle.rotation.x = -Math.PI / 2;
    aimG.userData.circle = circle;
    let dashG = new THREE.Group(), bar = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m('#ffcf6b', .32)), tip = new THREE.Mesh(new THREE.CircleGeometry(1, 3), m('#ffcf6b', .85));
    bar.position.x = .5;
    tip.position.x = 1;
    dashG.add(bar, tip);
    dashG.rotation.x = -Math.PI / 2;
    dashG.userData = { bar, tip };
    aimG.userData.dash = dashG;
    let self = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 40), m('#9dffb0', .8));
    self.rotation.x = -Math.PI / 2;
    aimG.userData.self = self;
    for (let k of ['atk', 'cone', 'circle', 'dash', 'self']) {
        aimG.userData[k].renderOrder = 20;
        aimG.userData[k].traverse(o => o.renderOrder = 20);
        aimG.add(aimG.userData[k]);
    }
    scene.add(aimG);
    rangeRing = new THREE.Mesh(new THREE.RingGeometry(.97, 1, 64), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .22, depthWrite: false }));
    rangeRing.rotation.x = -Math.PI / 2;
    scene.add(rangeRing);
}

function autoDir(p, kind) {
    let range = kind === 'atk' ? atkRange(p) : (SK[animal(p).skills[kind]].range || 100) + 25;
    let q = nearby(p, range);
    return q ? Math.atan2(q.y - p.y, q.x - p.x) : p.angle;
}

function updateAim(p) {
    let ud = aimG.userData;
    for (let k of ['atk', 'cone', 'circle', 'dash', 'self']) ud[k].visible = false;
    let ok = active(p) && !finished;
    rangeRing.visible = ok && document.body.classList.contains('touch');
    if (!ok) return;
    let y = surfaceAt(p.x, p.y) + 2;
    if (animal(p).hab === 'air') y = Math.max(y, heightAt(p.x, p.y) + 2);
    rangeRing.position.set(p.x, y, p.y);
    rangeRing.scale.setScalar(atkRange(p));
    if (!aim.active) return;
    let dir = aim.dir ?? autoDir(p, aim.kind);
    aimG.position.set(p.x, y + .5, p.y);
    if (aim.kind === 'atk') {
        ud.atk.visible = true;
        ud.atk.scale.setScalar(atkRange(p));
        ud.atk.rotation.z = -dir;
        return;
    }
    let sk = SK[animal(p).skills[aim.kind]];
    if (sk.shape === 'dash') {
        ud.dash.visible = true;
        ud.dash.rotation.z = -dir;
        ud.dash.userData.bar.scale.set(sk.range, animal(p).r * 1.3, 1);
        ud.dash.userData.bar.position.x = sk.range / 2;
        ud.dash.userData.tip.scale.setScalar(animal(p).r * .9);
        ud.dash.userData.tip.position.x = sk.range;
    } else if (sk.shape === 'cone') {
        ud.cone.visible = true;
        ud.cone.scale.setScalar(sk.range + animal(p).r * .5);
        ud.cone.rotation.z = -dir;
    } else if (sk.shape === 'circle') {
        ud.circle.visible = true;
        ud.circle.scale.setScalar(sk.range);
    } else {
        ud.self.visible = true;
        ud.self.scale.setScalar(animal(p).r + 14);
    }
}

// ---------- Etiquetas HTML proyectadas ----------
function makeLabel(cls, text, color) {
    let d = document.createElement('div');
    d.className = 'lbl ' + cls;
    if (text) d.innerHTML = `<span>${text}</span>`;
    if (color) d.style.color = color;
    labelsLayer.append(d);
    return d;
}

function place(el, x, y, z, maxD = 900) {
    tmpV.set(x, y, z).project(cam3);
    let far = Math.hypot(x - cam.tx, z - cam.ty) > maxD;
    if (tmpV.z > 1 || tmpV.z < -1 || far || Math.abs(tmpV.x) > 1.2 || Math.abs(tmpV.y) > 1.2) {
        if (el.style.display !== 'none') el.style.display = 'none';
        return false;
    }
    if (el.style.display === 'none') el.style.display = '';
    el.style.transform = `translate(${((tmpV.x * .5 + .5) * view.w).toFixed(1)}px,${((-tmpV.y * .5 + .5) * view.h).toFixed(1)}px) translate(-50%,-100%)`;
    return true;
}
const fxPool = [];

// ---------- Efectos visuales ----------
const effects = [];
const parts = [];
const partGeo = { puff: GEO.sphL, spark: GEO.tetra, drop: GEO.sph0, leaf: GEO.octa };

function particle(kind, col, x, y, z, vx, vy, vz, life, size, grav = 0, grow = 1, op = 1) {
    let p = parts.find(q => q.dead && q.kind === kind);
    if (!p) {
        if (parts.length > 420) return;
        let m = new THREE.Mesh(partGeo[kind], new THREE.MeshStandardMaterial({ color: col, transparent: true, roughness: .9, depthWrite: false }));
        scene.add(m);
        p = { mesh: m, kind };
        parts.push(p);
    }
    p.dead = false;
    p.mesh.visible = true;
    p.mesh.material.color.set(col);
    p.mesh.material.emissive.set(kind === 'spark' ? col : '#000000');
    p.mesh.position.set(x, y, z);
    Object.assign(p, { vx, vy, vz, life, max: life, size, grav, grow, op });
}

function updateParticles(dt) {
    for (let p of parts) {
        if (p.dead) continue;
        p.life -= dt;
        if (p.life <= 0) {
            p.dead = true;
            p.mesh.visible = false;
            continue;
        }
        let u = 1 - p.life / p.max;
        p.vy -= p.grav * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.scale.setScalar(p.size * (1 + (p.grow - 1) * u));
        p.mesh.rotation.x += dt * 4;
        p.mesh.rotation.y += dt * 3;
        p.mesh.material.opacity = p.op * (1 - u * u);
    }
}

function effect(mesh, life, fn) {
    scene.add(mesh);
    effects.push({ mesh, life, max: life, fn });
}

function updateEffects(dt) {
    for (let i = effects.length - 1; i >= 0; i--) {
        let e = effects[i];
        e.life -= dt;
        let u = 1 - e.life / e.max;
        if (e.life <= 0) {
            scene.remove(e.mesh);
            e.mesh.traverse(o => {
                if (o.geometry && !Object.values(GEO).includes(o.geometry)) o.geometry.dispose();
                o.material?.dispose?.();
            });
            effects.splice(i, 1);
            continue;
        }
        e.fn(u, e.mesh);
    }
}

function fxMat(col, op = .9, extra = {}) {
    return new THREE.MeshBasicMaterial(Object.assign({ color: col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }, extra));
}

function slashFx(x, y, dir, r, col, wide, h) {
    let g = new THREE.Group(), n = wide ? 4 : 3;
    for (let i = 0; i < n; i++) {
        let arc = new THREE.Mesh(new THREE.RingGeometry(r * (.55 + i * .1), r * (.6 + i * .1), 24, 1, -.9, 1.8), fxMat(col, .95));
        arc.rotation.x = -Math.PI / 2;
        arc.position.y = i * 1.5;
        g.add(arc);
    }
    g.position.set(x, h, y);
    effect(g, .32, (u, m) => {
        m.rotation.y = -dir + .9 - u * 1.8 * .6;
        m.children.forEach(c => c.material.opacity = .95 * (1 - u));
        m.scale.setScalar(.8 + u * .4);
    });
}

function biteFx(x, y, dir, r, col, h) {
    let g = new THREE.Group();
    for (let k of [-1, 1]) {
        let jaw = new THREE.Mesh(new THREE.RingGeometry(r * .5, r * .62, 20, 1, 0, Math.PI), fxMat(col, .95));
        jaw.rotation.z = k > 0 ? 0 : Math.PI;
        jaw.userData.k = k;
        g.add(jaw);
        for (let t = 0; t < 4; t++) {
            let tooth = new THREE.Mesh(GEO.cone4, fxMat('#ffffff', .95));
            let a = .5 + t * .7;
            tooth.position.set(Math.cos(a) * r * .5, Math.sin(a) * r * .5 * k, 0);
            tooth.scale.set(1.4, 4, 1.4);
            tooth.rotation.z = k > 0 ? Math.PI : 0;
            jaw.add(tooth);
        }
    }
    g.position.set(x + Math.cos(dir) * r, h, y + Math.sin(dir) * r);
    g.rotation.y = -dir + Math.PI / 2;
    effect(g, .35, (u, m) => {
        let c = Math.min(1, u * 2.4);
        m.children.forEach(j => {
            j.position.y = j.userData.k * (1 - c) * r * .45;
            j.material.opacity = .95 * (1 - Math.max(0, u - .5) * 2);
        });
    });
}

function shockFx(x, y, r, col) {
    let ring = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 48), fxMat(col, .8));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, surfaceAt(x, y) + 1.5, y);
    effect(ring, .55, (u, m) => {
        m.scale.setScalar(4 + r * u);
        m.material.opacity = .8 * (1 - u);
    });
    for (let i = 0; i < 14; i++) {
        let a = i / 14 * TAU;
        particle('puff', '#c9b68e', x + Math.cos(a) * 10, surfaceAt(x, y) + 3, y + Math.sin(a) * 10, Math.cos(a) * r * 1.4, rnd(8, 22), Math.sin(a) * r * 1.4, rnd(.5, .8), rnd(3, 6), 10, 2.4, .7);
    }
}

function roarFx(x, y, r, col, h) {
    for (let i = 0; i < 3; i++) {
        let t = new THREE.Mesh(new THREE.TorusGeometry(1, .04, 6, 48), fxMat(col, .8));
        t.rotation.x = Math.PI / 2;
        t.position.set(x, h, y);
        effect(t, .8 + i * .18, (u, m) => {
            let v = clamp((u * (1 + i * .25)) - i * .18, 0, 1);
            m.scale.setScalar(5 + r * v);
            m.position.y = h + v * 6;
            m.material.opacity = .85 * (1 - v);
        });
    }
}

function revealFx(x, y, r, col) {
    let ring = new THREE.Mesh(new THREE.RingGeometry(.97, 1, 72), fxMat(col, .9));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, surfaceAt(x, y) + 3, y);
    effect(ring, 1.1, (u, m) => {
        m.scale.setScalar(10 + r * u);
        m.material.opacity = .9 * (1 - u);
    });
}

function shieldFlashFx(p) {
    let s = new THREE.Mesh(GEO.sph, fxMat('#bfe8ff', .5, { blending: THREE.AdditiveBlending }));
    let r = animal(p).r * 1.7;
    effect(s, .5, (u, m) => {
        m.position.set(p.x, (views.get(p)?.y ?? 0) + r * .5, p.y);
        m.scale.setScalar(r * (.6 + u * .6));
        m.material.opacity = .5 * (1 - u);
    });
}

function processVfx() {
    while (vfxQ.length) {
        let e = vfxQ.shift(), gy = surfaceAt(e.x, e.y);
        let h = e.p ? (views.get(e.p)?.y ?? gy) + animal(e.p).r * .6 : gy + 10;
        switch (e.type) {
            case 'swing':
                if (e.atk === 'swipe' || e.atk === 'talon') slashFx(e.x, e.y, e.dir, e.r, '#fff6e0', e.atk === 'swipe', h);
                else if (e.atk === 'stomp' || e.atk === 'headbutt') {
                    shockFx(e.x + Math.cos(e.dir) * e.r * .5, e.y + Math.sin(e.dir) * e.r * .5, e.r * .7, '#e6d5ac');
                } else biteFx(e.x, e.y, e.dir, e.r * .6, '#ffffff', h);
                break;
            case 'slash':
                slashFx(e.x, e.y, e.dir, e.r, e.col, e.wide, gy + 14);
                break;
            case 'bite':
                biteFx(e.x, e.y, e.dir, e.r, e.col, gy + 12);
                break;
            case 'shock':
                shockFx(e.x, e.y, e.r, e.col);
                break;
            case 'roar':
                roarFx(e.x, e.y, e.r, e.col, gy + 14);
                break;
            case 'reveal':
                revealFx(e.x, e.y, e.r, e.col);
                break;
            case 'hit':
                for (let i = 0; i < (e.big ? 14 : 8); i++) {
                    let a = rnd(0, TAU), v = rnd(30, e.big ? 90 : 60);
                    particle(e.water ? 'drop' : 'spark', e.water ? '#bfe9ff' : i % 2 ? '#ffd27a' : '#ff7b5c', e.x, gy + 12, e.y, Math.cos(a) * v, rnd(20, 70), Math.sin(a) * v, rnd(.3, .5), e.big ? 2.2 : 1.6, 160, .4);
                }
                particle('puff', '#fff3d8', e.x, gy + 12, e.y, 0, 0, 0, .18, e.big ? 9 : 6, 0, 2.2, .8);
                break;
            case 'dash': {
                let n = 9;
                for (let i = 0; i < n; i++) {
                    let t = i / n, x = e.from.x + (e.x - e.from.x) * t, y = e.from.y + (e.y - e.from.y) * t, g = surfaceAt(x, y);
                    if (e.air) particle('puff', '#ffffff', x, (views.get(e.p)?.y ?? g) + 4, y, 0, 0, 0, .4, 2, 0, .3, .6);
                    else if (e.water) particle('drop', '#cfefff', x, g + 2, y, rnd(-15, 15), rnd(30, 60), rnd(-15, 15), .5, 1.8, 150, .6);
                    else particle('puff', '#cbb88f', x, g + 3, y, rnd(-8, 8), rnd(6, 16), rnd(-8, 8), rnd(.5, .8), rnd(3, 5), 0, 2.2, .65);
                }
                break;
            }
            case 'poison':
                for (let i = 0; i < 12; i++) particle('puff', i % 2 ? '#9be04a' : '#c3f77a', e.x + rnd(-8, 8), gy + 8, e.y + rnd(-8, 8), rnd(-10, 10), rnd(8, 20), rnd(-10, 10), rnd(.8, 1.2), rnd(2, 4), 0, 2.2, .7);
                break;
            case 'smoke':
                for (let i = 0; i < 12; i++) particle('puff', '#d6d9d2', e.x + rnd(-10, 10), gy + 4, e.y + rnd(-10, 10), rnd(-14, 14), rnd(10, 26), rnd(-14, 14), rnd(.6, 1), rnd(4, 7), 0, 2, .75);
                break;
            case 'splash':
                for (let i = 0; i < 18; i++) {
                    let a = rnd(0, TAU), v = rnd(20, 55);
                    particle('drop', '#d4f1ff', e.x, WATER + 1, e.y, Math.cos(a) * v, rnd(40, 90), Math.sin(a) * v, rnd(.6, .9), rnd(1.4, 2.4), 170, .6);
                }
                shockFx(e.x, e.y, e.r || 40, '#e6f7ff');
                break;
            case 'heal': {
                let col = { damage: '#ff9a5c', guard: '#9fd8ff', speed: '#fff27a', stealth: '#cfc6ff', cool: '#7dffd6' }[e.boost] || '#9dff8f';
                for (let i = 0; i < 12; i++) particle('leaf', col, e.x + rnd(-14, 14), gy + rnd(5, 20), e.y + rnd(-14, 14), 0, rnd(18, 32), 0, rnd(.8, 1.2), 1.6, 0, .4, .95);
                break;
            }
            case 'death':
                for (let i = 0; i < (e.small ? 8 : 18); i++) particle('puff', i % 3 ? '#d9cfb8' : '#a99d85', e.x + rnd(-12, 12), gy + 6, e.y + rnd(-12, 12), rnd(-20, 20), rnd(10, 30), rnd(-20, 20), rnd(.7, 1.1), rnd(4, 8), 0, 2.2, .75);
                break;
            case 'shieldUp':
                shieldFlashFx(e.p);
                break;
        }
    }
}

// ---------- Vistas de entidades ----------
function ringMesh(r, w, col) {
    let m = new THREE.Mesh(new THREE.RingGeometry(r - w, r, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    return m;
}

function newView(obj, kind) {
    let v = { kind, obj, group: new THREE.Group(), model: null, species: null, lbl: null, y: null, ang: null, px: obj.x, py: obj.y, phase: Math.random() * 9, lastAtk: 0, rings: {} };
    scene.add(v.group);
    if (kind === 'player') {
        let ours = obj === players[0];
        v.rings.team = ringMesh(1, .2, ours ? '#ffe6a3' : colors[obj.team]);
        v.rings.frenzy = ringMesh(1, .1, '#ffb14f');
        v.rings.poison = ringMesh(1, .08, '#b6f766');
        v.rings.protect = ringMesh(1, .06, '#ffffff');
        for (let k in v.rings) v.group.add(v.rings[k]);
        v.bubble = new THREE.Mesh(GEO.sph, new THREE.MeshStandardMaterial({ color: '#a8dcff', emissive: '#4aa8ff', emissiveIntensity: .5, transparent: true, opacity: .22, roughness: .1, depthWrite: false }));
        v.group.add(v.bubble);
        v.lbl = makeLabel('unit' + (ours ? ' me' : ''), '');
        v.lbl.innerHTML = '<span class="n"></span><i class="hp"><b></b></i><em class="prog"></em>';
    } else if (kind === 'prey') {
        v.lbl = makeLabel('unit prey', '');
        v.lbl.innerHTML = '<span class="n"></span><i class="hp"><b></b></i>';
    } else if (kind === 'corpse') {
        let g = new THREE.Group();
        part(g, 'sph', '#a8473a', [0, 0, 0], [6, 4.2, 4.6]);
        part(g, 'sph', '#d47b62', [1, 1.5, 0], [4.2, 2.6, 3.2]);
        part(g, 'cyl', '#f4ead2', [-6, 0, 0], [1.3, 8, 1.3], [0, 0, Math.PI / 2]);
        part(g, 'sph', '#f4ead2', [-10, 0, 1.4], 1.8);
        part(g, 'sph', '#f4ead2', [-10, 0, -1.4], 1.8);
        v.model = g;
        v.group.add(g);
        let r = ringMesh(14, 2, '#ffdfa0');
        v.group.add(r);
        v.ring = r;
    }
    return v;
}

function disposeView(v) {
    scene.remove(v.group);
    v.lbl?.remove();
}

function setModel(v, id, scale) {
    if (v.model) v.group.remove(v.model);
    v.model = buildModel(id);
    v.model.scale.setScalar(scale);
    v.group.add(v.model);
    v.species = id;
}

function animate(v, speed, dt, t, anim) {
    let rig = v.model.userData.rig, inner = v.model.userData.inner;
    v.phase += dt * (3 + speed * .11);
    let ph = v.phase, amp = clamp(speed / 70, 0, 1);
    inner.position.set(0, 0, 0);
    inner.rotation.set(0, 0, 0);
    if (rig.head) rig.head.rotation.set(0, 0, 0);
    if (rig.jaw) rig.jaw.rotation.z = 0;
    if (rig.kind === 'quad') {
        rig.legs.forEach((l, i) => l.rotation.z = Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * .7 * amp);
        inner.position.y = Math.abs(Math.sin(ph)) * (rig.hop ? 5 : 1.2) * amp;
        if (rig.tail) rig.tail.rotation.y = Math.sin(t * 3 + v.phase * .2) * .35;
        if (rig.head) rig.head.rotation.z = Math.sin(t * 1.7) * .05;
        if (rig.trunk) rig.trunk.rotation.z = Math.sin(t * 1.6) * .25;
    } else if (rig.kind === 'swim') {
        inner.rotation.y = Math.sin(ph * 1.4) * .12 * (amp + .3);
        if (rig.tail) rig.tail.rotation.y = Math.sin(ph * 2.2) * .5;
        if (rig.fishes) rig.fishes.forEach((f, i) => {
            f.rotation.y = Math.sin(ph * 2 + i) * .3;
            f.position.y = Math.sin(t * 2 + i) * 1.2;
        });
    } else if (rig.kind === 'fly') {
        let flap = Math.sin(ph * 1.8) * (.45 + amp * .3);
        rig.wings.forEach(w => w.rotation.x = flap * w.userData.k);
        inner.position.y = Math.sin(t * 2) * 1.5;
    } else if (rig.kind === 'snake') {
        rig.segs.forEach((s, i) => s.position.z = Math.sin(ph * 1.3 - i * .8) * (1.5 + i * .35));
        if (rig.neck) rig.neck.rotation.z = Math.sin(t * 1.4) * .08;
    } else if (rig.kind === 'swarm') {
        rig.bugs.forEach(b => {
            let [o, r, h, s] = b.userData.o;
            b.position.set(Math.cos(t * s + o) * r, h + Math.sin(t * 3 + o) * 1.5, Math.sin(t * s * 1.2 + o) * r);
        });
    }
    // Animaciones de ataque y habilidades
    if (!anim) return;
    let u = anim.k === 'eat' ? 0 : (time - anim.t) / anim.dur;
    if (anim.k !== 'eat' && (u < 0 || u > 1)) return;
    let s = Math.sin(u * Math.PI), j = rig.jaw;
    switch (anim.k) {
        case 'bite':
            inner.position.x = s * 8;
            if (rig.head) rig.head.rotation.z = -s * .15;
            if (j) j.rotation.z = -Math.sin(Math.min(1, u * 1.6) * Math.PI) * .7;
            if (rig.neck) rig.neck.rotation.z = -s * .9;
            if (rig.wings) rig.wings.forEach(w => w.rotation.x = s * 1.1 * w.userData.k);
            break;
        case 'strike':
            if (rig.neck) rig.neck.rotation.z = -s * 1.1;
            inner.position.x = s * 6;
            break;
        case 'swipe':
            if (rig.legs[0]) {
                rig.legs[0].rotation.z = s * 1.9;
                rig.legs[1].rotation.z = Math.sin(clamp(u - .15, 0, 1) * Math.PI) * 1.5;
            }
            inner.rotation.z = s * .28;
            inner.position.x = s * 6;
            if (j) j.rotation.z = -s * .5;
            break;
        case 'talon':
            inner.rotation.z = -s * .5;
            inner.position.x = s * 10;
            inner.position.y = -s * 6;
            if (rig.wings) rig.wings.forEach(w => w.rotation.x = (Math.sin(u * TAU * 2) * .9) * w.userData.k);
            break;
        case 'stomp':
            inner.rotation.z = Math.sin(Math.min(1, u * 1.4) * Math.PI) * .45;
            inner.position.x = s * 4;
            if (rig.trunk) rig.trunk.rotation.z = s * 1.2;
            break;
        case 'headbutt':
        case 'charge':
            if (rig.head) rig.head.rotation.z = -s * .55;
            inner.position.x = s * 12;
            inner.rotation.z = -s * .08;
            rig.legs.forEach((l, i) => l.rotation.z = Math.sin(u * TAU * 2 + i * 1.6) * .9);
            break;
        case 'roar':
            if (rig.head) rig.head.rotation.z = s * .45;
            if (j) j.rotation.z = -s * .9;
            if (rig.trunk) rig.trunk.rotation.z = s * 1.5;
            if (rig.wings) rig.wings.forEach(w => w.rotation.x = -s * .8 * w.userData.k);
            inner.scale?.setScalar?.(1);
            break;
        case 'leap':
            inner.position.y = s * 18;
            inner.rotation.z = (.35 - u * .7) * s;
            rig.legs.forEach((l, i) => l.rotation.z = (i < 2 ? 1 : -1) * s * .9);
            if (j) j.rotation.z = -s * .6;
            break;
        case 'dive':
            inner.position.y = -s * 34;
            inner.rotation.z = -s * .9;
            if (rig.wings) rig.wings.forEach(w => w.rotation.x = -.9 * s * w.userData.k);
            break;
        case 'spin':
            inner.rotation.x = u * TAU * 1.5;
            if (j) j.rotation.z = -.6;
            break;
        case 'eat':
            if (rig.head) rig.head.rotation.z = -.55 + Math.sin(t * 9) * .12;
            if (j) j.rotation.z = -Math.abs(Math.sin(t * 9)) * .4;
            if (rig.neck) rig.neck.rotation.z = -.9;
            inner.position.x = 2;
            break;
    }
}

function setFlash(v, on, ghost) {
    let key = (on ? 1 : 0) + (ghost ? 2 : 0);
    if (v.flashKey === key) return;
    v.flashKey = key;
    for (let m of v.model.userData.mats) {
        if (m.emissiveIntensity === undefined || m.color.getHex() === 0xffffff && m.emissiveIntensity > .5) continue;
        m.emissive.set(on ? '#ff5a3c' : '#000000');
        m.transparent = !!ghost;
        m.opacity = ghost ? .4 : 1;
        m.needsUpdate = true;
    }
}

function angLerp(a, b, k) {
    let d = ((b - a + Math.PI * 3) % TAU) - Math.PI;
    return a + d * k;
}

function entityY(x, y, hab, flying, id) {
    if (hab === 'air') return surfaceAt(x, y) + (flying ? 48 : id === 'bird' ? 26 : 8);
    if (hab === 'water') return WATER - (id === 'shark' ? 5.5 : 4);
    if (hab === 'amph' && depth(x, y) > 0) return WATER - (id === 'hippo' ? 6 : 3.5);
    return heightAt(x, y);
}

function updatePlayerView(v, p, dt, t) {
    let s = st(p), a = animal(p), on = active(p) && (p.team === 0 || seesFrom(players[0], p) || !active(players[0]));
    v.group.visible = on;
    if (!on) {
        v.lbl.style.display = 'none';
        v.px = p.x;
        v.py = p.y;
        v.y = null;
        return;
    }
    if (v.species !== s.id) {
        setModel(v, s.id, a.r / 20);
        v.flashKey = -1;
        v.y = null;
    }
    let moved = Math.hypot(p.x - v.px, p.y - v.py), speed = dt > 0 ? moved / dt : 0;
    v.px = p.x;
    v.py = p.y;
    let flying = a.hab === 'air' && p.airSafe > time;
    let ty = entityY(p.x, p.y, a.hab, flying, s.id);
    v.y = v.y === null ? ty : v.y + (ty - v.y) * Math.min(1, dt * 8);
    v.group.position.set(p.x, v.y, p.y);
    v.ang = v.ang === null ? -p.angle : angLerp(v.ang, -p.angle, Math.min(1, dt * 12));
    v.model.rotation.y = v.ang;
    animate(v, speed > 400 ? 0 : speed, dt, t, p.feed ? { k: 'eat' } : p.anim);
    let ghost = (s.stealth > time || buff(s, 'stealth')) && p.team === 0;
    setFlash(v, p.flash > time, ghost);
    let gy = Math.max(surfaceAt(p.x, p.y), heightAt(p.x, p.y)) - v.y + 1.2, R = a.r;
    let set = (m, show, r) => {
        m.visible = show;
        if (show) {
            m.scale.set(r, r, 1);
            m.position.y = gy;
        }
    };
    set(v.rings.team, true, R + 7);
    set(v.rings.protect, p.protect > time, R + 11);
    set(v.rings.frenzy, s.frenzyUntil > time, R + 14);
    set(v.rings.poison, s.poison > time, R + 9);
    let shielded = s.guard > time || buff(s, 'guard');
    v.bubble.visible = shielded;
    if (shielded) {
        v.bubble.scale.setScalar(R * 1.45);
        v.bubble.position.y = R * .55;
        v.bubble.material.opacity = .16 + Math.sin(t * 5) * .05;
    }
    let ours = p === players[0];
    let name = ours ? 'TÚ' : p.team === 0 ? `Aliado ${p.index}` : a.n;
    if (v.lblName !== name) {
        v.lbl.querySelector('.n').textContent = name;
        v.lbl.style.color = ours ? '#fff5b4' : p.team === 0 ? '#e2ffdf' : colors[p.team];
        v.lblName = name;
    }
    let hpW = Math.round(100 * s.hp / a.hp), hpCol = s.poison > time ? '#b56cff' : '#5fdc6e';
    if (v.hpW !== hpW || v.hpCol !== hpCol) {
        let b = v.lbl.querySelector('.hp b');
        b.style.width = hpW + '%';
        b.style.background = hpCol;
        v.hpW = hpW;
        v.hpCol = hpCol;
    }
    let prog = '';
    if (p.change || p.feed) {
        let x = p.change || p.feed, total = p.change ? 3 : x.f.large ? 3 : x.f.type === 'rival' ? 2.5 : 1.5;
        prog = (p.change ? 'CAMBIO ' : 'COMIENDO ') + Math.round(100 * clamp(1 - (x.end - time) / total, 0, 1)) + '%';
    }
    if (v.prog !== prog) {
        v.lbl.querySelector('.prog').textContent = prog;
        v.prog = prog;
    }
    place(v.lbl, p.x, v.y + (a.r * 1.7 + 14) * (a.r > 26 ? 1.2 : 1) + (s.id === 'cobra' ? 10 : 0), p.y, 650);
}

function updatePreyView(v, q, dt, t) {
    let a = P[q.type];
    v.group.visible = !q.dead;
    if (q.dead) {
        v.lbl.style.display = 'none';
        v.y = null;
        return;
    }
    if (v.species !== q.type + (q.large ? 'L' : '')) {
        setModel(v, q.type, a.r / (q.type === 'buffalo' ? 20 : 16) * (q.large ? 1.15 : 1));
        v.species = q.type + (q.large ? 'L' : '');
        v.y = null;
        v.ang = null;
    }
    let moved = Math.hypot(q.x - v.px, q.y - v.py), speed = dt > 0 ? moved / dt : 0;
    v.px = q.x;
    v.py = q.y;
    let ty = entityY(q.x, q.y, a.hab, false, q.type);
    v.y = v.y === null ? ty : v.y + (ty - v.y) * Math.min(1, dt * 8);
    v.group.position.set(q.x, v.y, q.y);
    v.ang = v.ang === null ? -q.angle : angLerp(v.ang, -q.angle, Math.min(1, dt * 8));
    v.model.rotation.y = v.ang;
    animate(v, a.speed ? speed : 0, dt, t, null);
    let show = q.large || (a.speed && q.hp < q.max);
    if (!show) {
        v.lbl.style.display = 'none';
        return;
    }
    let name = q.large ? 'ALFA' : '';
    if (v.lblName !== name) {
        v.lbl.querySelector('.n').textContent = name;
        v.lblName = name;
    }
    let hpW = Math.round(100 * q.hp / q.max);
    if (v.hpW !== hpW) {
        let b = v.lbl.querySelector('.hp b');
        b.style.width = hpW + '%';
        b.style.background = '#ffd84d';
        v.hpW = hpW;
    }
    place(v.lbl, q.x, v.y + a.r * 1.6 + 12, q.y, 600);
}

function updateCorpseView(v, f, t) {
    let g = surfaceAt(f.x, f.y), y = g + 10 + Math.sin(t * 2.4 + f.x) * 1.5;
    v.group.position.set(f.x, y, f.y);
    v.model.rotation.y = t * 1.5;
    v.ring.position.y = g - y + 1.3;
    v.ring.scale.setScalar(1 + Math.sin(t * 4) * .06);
}

// ---------- Cámara ----------
function updateCamera(follow, dt) {
    let k = cam.ready ? Math.min(1, dt * 5) : 1;
    cam.tx += (follow.x - cam.tx) * k;
    cam.ty += (follow.y - cam.ty) * k;
    let gh = surfaceAt(cam.tx, cam.ty);
    cam.h = cam.ready ? cam.h + (gh - cam.h) * k : gh;
    cam.ready = true;
    let fx = Math.sin(cam.yaw), fz = -Math.cos(cam.yaw),
        hd = cam.dist * Math.cos(cam.pitch), vd = cam.dist * Math.sin(cam.pitch);
    let cx = cam.tx - fx * hd, cz = cam.ty - fz * hd, cy = cam.h + vd;
    cy = Math.max(cy, surfaceAt(cx, cz) + 30);
    cam3.position.set(cx, cy, cz);
    cam3.lookAt(cam.tx + fx * 40, cam.h + 10, cam.ty + fz * 40);
    sun.position.set(cam.tx + 300, cam.h + 560, cam.ty - 220);
    sun.target.position.set(cam.tx, cam.h, cam.ty);
    skyMesh.position.set(cam.tx, 0, cam.ty);
}

function resize() {
    let r = canvas.getBoundingClientRect();
    if (!r.width || !renderer) return;
    view.w = r.width;
    view.h = r.height;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(r.width, r.height, false);
    cam3.aspect = r.width / r.height;
    cam3.updateProjectionMatrix();
    cam.ready = false;
}
window.addEventListener('resize', resize);

let lastDraw = 0;

function draw() {
    if (!players.length || !renderer) return;
    if (canvas.clientWidth && (Math.abs(canvas.clientWidth - view.w) > 1 || Math.abs(canvas.clientHeight - view.h) > 1)) resize();
    let now = performance.now() / 1000, dt = lastDraw ? Math.min(.05, now - lastDraw) : 0;
    lastDraw = now;
    let p = players[0],
        follow = active(p) ? p : (players.find(q => q.team === 0 && active(q)) || players.find(active) || p);
    updateCamera(follow, dt);
    let seen = new Set();
    for (let q of players) {
        let v = views.get(q) || views.set(q, newView(q, 'player')).get(q);
        seen.add(v);
        updatePlayerView(v, q, dt, now);
    }
    for (let q of prey) {
        let v = views.get(q) || views.set(q, newView(q, 'prey')).get(q);
        seen.add(v);
        updatePreyView(v, q, dt, now);
    }
    for (let f of corpses) {
        let v = views.get(f) || views.set(f, newView(f, 'corpse')).get(f);
        seen.add(v);
        updateCorpseView(v, f, now);
    }
    for (let [k, v] of views)
        if (!seen.has(v)) {
            disposeView(v);
            views.delete(k);
        }
    processVfx();
    updateEffects(dt);
    updateParticles(dt);
    // Cuevas: el techo se vuelve translúcido cuando estás dentro
    let inCave = caveAt(follow.x, follow.y);
    for (let c of caves) {
        let target = c === inCave ? .14 : 1, m = c.roof.material;
        m.opacity += (target - m.opacity) * Math.min(1, dt * 6);
        m.depthWrite = m.opacity > .9;
        c.arch.visible = c !== inCave;
    }
    // Agua animada
    let wp = waterMesh.geometry.attributes.position, base = waterMesh.userData.base;
    for (let i = 0; i < wp.count; i++) {
        let x = base[i * 3], z = base[i * 3 + 2];
        wp.array[i * 3 + 1] = WATER + Math.sin(x * .045 + now * 1.6) * .45 + Math.cos(z * .05 + now * 1.2) * .4 + Math.sin((x + z) * .02 + now * .7) * .3;
    }
    wp.needsUpdate = true;
    waterMesh.geometry.computeVertexNormals();
    // Aves decorativas
    for (let b of birdsG.children) {
        let o = b.userData.o;
        o.a += dt * o.s;
        b.position.set(o.cx + Math.cos(o.a) * o.r, o.h, o.cy + Math.sin(o.a) * o.r);
        b.rotation.y = -o.a - Math.PI;
        b.userData.rig.wings.forEach(w => w.rotation.x = Math.sin(now * 8 + o.r) * .6 * w.userData.k);
    }
    let lockOk = locked && ((locked.slots && active(locked)) || (!locked.slots && !locked.dead));
    markerLock.visible = !!lockOk;
    if (lockOk) {
        markerLock.position.set(locked.x, surfaceAt(locked.x, locked.y) + 1.6, locked.y);
        markerLock.rotation.z = now;
    }
    markerTarget.visible = !!(target && !target.slots && target.type === undefined && active(p));
    if (markerTarget.visible) markerTarget.position.set(target.x, surfaceAt(target.x, target.y) + 1.5, target.y);
    updateAim(p);
    for (let z of zones) place(z.lbl, z.x, surfaceAt(z.x, z.y) + (z.cave ? 70 : 30), z.y, 520);
    for (let b of bases) place(b.lbl, b.x, surfaceAt(b.x, b.y) + 60, b.y, 700);
    while (fxPool.length < particles.length) fxPool.push(makeLabel('fx', ''));
    fxPool.forEach((el, i) => {
        let f = particles[i];
        if (!f) {
            el.style.display = 'none';
            return;
        }
        if (el.dataset.t !== String(f.text)) {
            el.textContent = f.text;
            el.dataset.t = String(f.text);
        }
        el.style.color = f.col;
        el.style.opacity = Math.min(1, f.t * 2);
        place(el, f.x, surfaceAt(f.x, f.y) + 30 + (1 - f.t) * 26, f.y, 650);
    });
    renderer.render(scene, cam3);
    drawMini(p);
}

function circle(c, x, y, r, col, stroke = null, width = 1) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    if (col) {
        c.fillStyle = col;
        c.fill();
    }
    if (stroke) {
        c.lineWidth = width;
        c.strokeStyle = stroke;
        c.stroke();
    }
}

function drawMini(p) {
    let cw = mini.width, ch = mini.height, sx = cw / W, sy = ch / H;
    mc.clearRect(0, 0, cw, ch);
    mc.drawImage(miniImg, 0, 0);
    for (let z of zones) circle(mc, z.x * sx, z.y * sy, z.central ? 3.2 : z.cave ? 2.6 : 1.8, z.cave ? '#d6c3a5' : '#ffe59c');
    for (let i = 0; i < 3; i++) circle(mc, bases[i].x * sx, bases[i].y * sy, 4, null, colors[i], 1.5);
    for (let q of players)
        if (active(q) && (q.team === 0 || seesFrom(p, q))) circle(mc, q.x * sx, q.y * sy, q === p ? 3.5 : 2.2, colors[q.team], q === p ? '#fff' : null, 1);
    let cx = cam.tx * sx, cy = cam.ty * sy, a = cam.yaw - Math.PI / 2, s = cam.dist * sx * .9;
    mc.fillStyle = '#ffffff22';
    mc.strokeStyle = '#ffffffaa';
    mc.lineWidth = .8;
    mc.beginPath();
    mc.moveTo(cx, cy);
    mc.arc(cx, cy, s, a - .55, a + .55);
    mc.closePath();
    mc.fill();
    mc.stroke();
}

// ---------- Puntero → mundo ----------
function rayGround(e) {
    let r = canvas.getBoundingClientRect(),
        nx = (e.clientX - r.left) / r.width * 2 - 1,
        ny = -((e.clientY - r.top) / r.height * 2 - 1);
    let o = cam3.position.clone(),
        d = new THREE.Vector3(nx, ny, .5).unproject(cam3).sub(o).normalize();
    let step = 6;
    for (let s = 0; s < 5000; s += step) {
        let pt = o.clone().addScaledVector(d, s);
        if (pt.y <= surfaceAt(pt.x, pt.z)) {
            let lo = s - step, hi = s;
            for (let k = 0; k < 10; k++) {
                let m = (lo + hi) / 2, q = o.clone().addScaledVector(d, m);
                if (q.y <= surfaceAt(q.x, q.z)) hi = m;
                else lo = m;
            }
            let q = o.clone().addScaledVector(d, hi);
            return { x: clamp(q.x, 35, W - 35), y: clamp(q.z, 35, H - 35) };
        }
        if (s > 300) step = 10;
    }
    return null;
}

function pickEntity(e, candidates) {
    let r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, best = null, bd = 1e9;
    for (let q of candidates) {
        let v = views.get(q);
        if (!v || !v.group.visible) continue;
        let rad = q.slots ? animal(q).r : P[q.type].r;
        tmpV.set(q.x, (v.y ?? 0) + rad * .6, q.y).project(cam3);
        let sx = (tmpV.x * .5 + .5) * r.width, sy = (-tmpV.y * .5 + .5) * r.height,
            dd = Math.hypot(sx - mx, sy - my),
            lim = 22 + rad * 1.1 * (420 / cam.dist);
        if (dd < lim && dd < bd) {
            bd = dd;
            best = q;
        }
    }
    return best;
}
