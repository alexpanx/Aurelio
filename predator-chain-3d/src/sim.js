// ===================== SIMULACIÓN =====================
let selected = ['lion', 'elephant', 'eagle', 'mongoose'],
    players = [],
    teams = [],
    prey = [],
    corpses = [],
    particles = [],
    events = [],
    vfxQ = [],
    time = 0,
    running = false,
    paused = false,
    finished = false,
    last = 0,
    target = null,
    locked = null,
    keys = {},
    sprintToggle = false,
    notice = '',
    noticeUntil = 0,
    lastHUD = 0,
    nextAlpha = 40,
    alphaCount = 0,
    pointer = null;
// Apuntado de ataques (joystick táctil o teclado + ratón)
const aim = { kind: null, dir: null, active: false };

function makeSlot(id) {
    return { id, hp: A[id].hp, energy: 100, dead: false, boosts: {}, strength: {}, feeds: [], frenzyUntil: 0, cd: [0, 0], guard: 0, stealth: 0, poison: 0, poisonBy: null, lastFight: -100, damageLog: [] };
}

function st(p) {
    return p.slots[p.active];
}

function animal(p) {
    return A[st(p).id];
}

function active(p) {
    return !teams[p.team].out && !p.out && !p.respawn && !st(p).dead;
}

function aliveCount(p) {
    return p.slots.filter(s => !s.dead).length;
}

// Mazos aleatorios para la IA respetando el presupuesto
function randomDeck() {
    for (let tries = 0; tries < 200; tries++) {
        let ids = Object.keys(A).sort(() => Math.random() - .5).slice(0, 4);
        let cost = ids.reduce((s, x) => s + A[x].cost, 0);
        if (cost <= BUDGET && cost >= 8 && ids.some(x => A[x].hab === 'land' || A[x].hab === 'amph')) return ids.sort((a, b) => (A[a].hab === 'water') - (A[b].hab === 'water'));
    }
    return ['lion', 'buffalo', 'eagle', 'mongoose'];
}

function newPlayer(team, index, deck) {
    let p = { team, index, slots: deck.map(makeSlot), active: 0, x: 0, y: 0, angle: 0, attackAt: 0, switchAt: 0, change: null, respawn: 0, respawnChoice: null, protect: 0, feed: null, think: 0, botGoal: null, aiAttack: 0, slowUntil: 0, stunUntil: 0, flash: 0, kills: 0, hunts: 0, damage: 0, seen: 0, anim: null, noAutoEat: 0, stuckX: 0, stuckY: 0, stuckAt: 0 };
    spawn(p);
    return p;
}

function spawn(p) {
    let a = animal(p),
        b = bases[p.team],
        spot = nearestValid(a.hab, b.x + (p.index - 1) * 28, b.y, 240) || placeNear(a.hab, b, 140);
    p.x = spot.x;
    p.y = spot.y;
    p.protect = time + 3;
    p.attackAt = time + .3;
    p.change = null;
    p.feed = null;
    p.respawn = 0;
    p.respawnChoice = null;
    p.slowUntil = 0;
    p.stunUntil = 0;
    p.botGoal = null;
    p.angle = Math.atan2(H / 2 - p.y, W / 2 - p.x);
}

function spawnPrey(type, z, large = false) {
    let a = P[type],
        pos = placeNear(a.hab, z, large ? 60 : z.cave ? 62 : 95);
    return { type, z, x: pos.x, y: pos.y, hp: a.hp, max: a.hp, dead: false, revive: 0, angle: rnd(0, TAU), turn: 0, attackAt: 0, large, hitBy: null };
}

function init() {
    time = 0;
    last = 0;
    paused = false;
    finished = false;
    running = true;
    target = null;
    locked = null;
    keys = {};
    sprintToggle = false;
    notice = '';
    noticeUntil = 0;
    nextAlpha = 40;
    alphaCount = 0;
    lastHUD = 0;
    events = [];
    corpses = [];
    particles = [];
    vfxQ.length = 0;
    aim.active = false;
    teams = colors.map(() => ({ kills: 0, lost: 0, out: false }));
    players = [];
    for (let t = 0; t < 3; t++)
        for (let j = 0; j < 3; j++) players.push(newPlayer(t, j, t === 0 && j === 0 ? selected : randomDeck()));
    prey = [];
    for (let z of zones)
        for (let id of z.types) prey.push(spawnPrey(id, z));
    $('setup').classList.add('hidden');
    $('game').classList.remove('hidden');
    $('pause').classList.remove('hidden');
    $('menu').classList.remove('hidden');
    $('pause').textContent = 'Pausa';
    $('overlay').classList.add('hidden');
    resize();
    resetCamera();
    log('¡Comienza la cacería! Gana el primero en llegar a ' + WIN_KILLS + ' bajas.');
    hud();
    canvas.focus({ preventScroll: true });
}

function log(s) {
    events.unshift({ s, t: time });
    events = events.slice(0, 4);
}

function tell(s) {
    notice = s;
    noticeUntil = time + 3;
}

function fx(x, y, text, col = '#fff') {
    particles.push({ x, y, text, col, t: 1 });
    if (particles.length > 80) particles.shift();
}

function vfx(type, x, y, o = {}) {
    vfxQ.push(Object.assign({ type, x, y, t: time }, o));
    if (vfxQ.length > 120) vfxQ.shift();
}

function playAnim(p, k, dur = .45) {
    p.anim = { k, t: time, dur };
}

function setEnd(t, reason) {
    if (finished) return;
    finished = true;
    paused = false;
    aim.active = false;
    let won = t === 0;
    let title = t === null ? 'Empate' : won ? '¡Victoria!' : 'Derrota';
    $('overlayContent').innerHTML = `<div class="sub">Cadena rota · Fin de partida</div><h2>${title}</h2><p>${t === null ? 'Ningún ganador' : teamNames[t]} · ${reason}</p><p>Tus bajas: ${players[0].kills} · Cazas: ${players[0].hunts} · Daño: ${Math.round(players[0].damage)} · Tiempo: ${fmt(time)}</p><button class="primary" id="again">Volver a jugar</button> <button id="endmenu">Cambiar selección</button>`;
    $('overlay').classList.remove('hidden');
    $('again').onclick = init;
    $('endmenu').onclick = toMenu;
    hud();
}

// La partida solo termina si un equipo llega a 10 bajas o si tu equipo pierde 8 animales
function checkWin() {
    if (finished) return;
    let top = teams.findIndex(t => !t.out && t.kills >= WIN_KILLS);
    if (top >= 0) return setEnd(top, `${WIN_KILLS} bajas conseguidas`);
    if (teams[0].out) return setEnd(teams[1].kills >= teams[2].kills ? 1 : 2, `Tu equipo perdió ${MAX_LOSSES} animales`);
    if (teams[1].out && teams[2].out) return setEnd(0, 'Ambos equipos rivales eliminados');
}

function eliminate(p) {
    let t = teams[p.team];
    if (!t.out && t.lost >= MAX_LOSSES) {
        t.out = true;
        log(`${teamNames[p.team]} eliminado: ${MAX_LOSSES} animales perdidos`);
        for (let q of players.filter(q => q.team === p.team)) {
            q.change = null;
            q.feed = null;
            q.respawn = 0;
        }
    }
}

function loseAnimal(q, killerTeam) {
    let s = st(q);
    s.hp = 0;
    s.dead = true;
    teams[q.team].lost++;
    vfx('death', q.x, q.y, { species: s.id });
    q.change = null;
    q.feed = null;
    q.respawn = time + 5;
    q.respawnChoice = q.slots.findIndex(x => !x.dead);
    if (q.respawnChoice < 0) {
        // Sin animales: este jugador queda eliminado, su equipo sigue
        q.out = true;
        q.respawn = 0;
        log(`${q === players[0] ? 'Te has quedado' : (q.team === 0 ? 'Aliado ' + q.index : teamNames[q.team].split(' ')[0] + ' ' + (q.index + 1)) + ' se queda'} sin animales: eliminado`);
        if (teams[q.team].lost < MAX_LOSSES && players.filter(v => v.team === q.team).every(v => v.out)) {
            teams[q.team].out = true;
            log(`${teamNames[q.team]} eliminado: sin animales`);
        }
    }
    if (q === players[0]) {
        target = null;
        locked = null;
        aim.active = false;
        tell(q.out ? 'Has perdido tus 4 animales: quedas eliminado. Tu equipo sigue luchando.' : 'Animal perdido. Elige otro para reaparecer.');
    }
    eliminate(q);
    checkWin();
}

const cats = ['H', 'P', 'V', 'A', 'M', 'W', 'E'],
    matrix = [
        [1, 1.15, .95, 1, 1, .9, 1],
        [.9, 1, 1, 1, .9, .9, 1.15],
        [1.1, 1.1, 1, .9, 1, 1, .9],
        [.9, 1, 1.15, 1, .95, .9, 1.15],
        [1, 1.15, 1, 1, 1, .9, 1.1],
        [1.1, 1.15, 1, 1, 1.15, 1, 1.15],
        [.95, .9, 1.15, .9, 1, .95, 1]
    ];

function buff(s, id) {
    return (s.boosts[id] || 0) > time;
}

function power(s, id) {
    return buff(s, id) ? (s.strength[id] ?? 1) : 0;
}

function giveBoost(s, kind, dur, str = 1) {
    s.boosts[kind] = Math.max(s.boosts[kind] || 0, time + dur);
    s.strength[kind] = Math.max(str, buff(s, kind) ? s.strength[kind] || 0 : 0);
}

function mult(p, q) {
    let a = animal(p), b = animal(q);
    if ((st(p).id === 'mongoose' || st(p).id === 'eagle') && b.cat === 'V') return 1.2;
    return matrix[cats.indexOf(a.cat)][cats.indexOf(b.cat)];
}

function deal(p, q, amount, poison = false) {
    if (!active(q) || p.team === q.team) return;
    if (!poison && (q.protect > time || teams[p.team].out)) return;
    let s = st(q), a = st(p);
    let dmg = amount * (poison ? 1 : mult(p, q)) * (poison ? 1 : a.frenzyUntil > time ? 1.2 : 1 + .15 * power(a, 'damage'));
    dmg *= s.guard > time ? .72 : 1 - .15 * power(s, 'guard');
    if (poison && s.id === 'mongoose') dmg *= .5;
    dmg = Math.min(s.hp, Math.max(0, dmg));
    if (dmg <= 0) return;
    s.hp -= dmg;
    p.damage += dmg;
    s.lastFight = time;
    a.lastFight = time;
    s.damageLog.push({ p, dmg, t: time });
    s.damageLog = s.damageLog.filter(x => time - x.t <= 8);
    q.flash = time + .15;
    q.change = null;
    q.feed = null;
    fx(q.x, q.y - 15, Math.round(dmg), poison ? '#c3f77a' : '#ffdfb4');
    if (!poison) vfx('hit', q.x, q.y, { big: dmg > 35, water: depth(q.x, q.y) > 0 });
    if (s.hp <= .001) kill(p, q);
}

function kill(attacker, q) {
    let s = st(q);
    if (s.dead) return;
    let credit = [0, 0, 0];
    for (let x of s.damageLog)
        if (x.p.team !== q.team && time - x.t <= 8 && !teams[x.p.team].out) credit[x.p.team] += x.dmg;
    let best = attacker.team;
    for (let t = 0; t < 3; t++)
        if (credit[t] > credit[best]) best = t;
    let killer = attacker.team === best ? attacker : s.damageLog.filter(x => x.p.team === best).sort((a, b) => b.dmg - a.dmg)[0]?.p;
    if (killer) killer.kills++;
    teams[best].kills++;
    corpses.push({ x: q.x, y: q.y, type: 'rival', species: s.id, team: q.team, boost: 'damage', until: time + 18, used: false });
    log(`${teamNames[best].split(' ')[0]} abatió ${A[s.id].n.toLowerCase()} de ${teamNames[q.team].split(' ')[0]}`);
    loseAnimal(q, best);
}

function hurtPrey(p, q, amount) {
    if (q.dead || P[q.type].speed === 0) return;
    let s = st(p),
        d = amount * (s.frenzyUntil > time ? 1.2 : 1 + .15 * power(s, 'damage'));
    q.hp -= d;
    q.hitBy = p;
    q.angle = Math.atan2(q.y - p.y, q.x - p.x);
    q.turn = time + 1.6;
    fx(q.x, q.y - 10, Math.round(d), '#f6df91');
    vfx('hit', q.x, q.y, { big: false, water: depth(q.x, q.y) > 0 });
    if (q.hp <= 0) {
        q.dead = true;
        q.revive = time + (q.large ? 999 : q.type === 'antelope' || q.type === 'deer' || q.type === 'boar' ? 45 : 30);
        corpses.push({ x: q.x, y: q.y, type: q.type, boost: P[q.type].boost, until: time + 24, used: false, large: q.large });
        vfx('death', q.x, q.y, { species: q.type, small: !q.large });
        p.hunts++;
        if (p === players[0]) tell('Presa abatida. Quédate quieto cerca para comértela.');
    }
}

function neutralHit(q, p) {
    let s = st(p);
    if (!active(p) || p.protect > time) return;
    let d = Math.min(s.hp, (q.large ? 13 : 7) * (s.guard > time || buff(s, 'guard') ? .8 : 1));
    s.hp -= d;
    s.lastFight = time;
    p.change = null;
    p.feed = null;
    p.flash = time + .15;
    fx(p.x, p.y - 20, Math.round(d), '#ffdfb4');
    vfx('hit', p.x, p.y, {});
    if (s.hp <= .001) {
        log(`${A[s.id].n} de ${teamNames[p.team].split(' ')[0]} cayó cazando`);
        loseAnimal(p, null);
    }
}

function canHit(p, q) {
    let a = animal(p);
    if (q.slots) {
        if (!active(q) || q.team === p.team || q.protect > time) return false;
        let b = animal(q);
        if (a.hab !== 'air' && b.hab === 'air' && q.airSafe > time) return false;
        if (a.hab === 'water' && depth(q.x, q.y) === 0) return false;
        if (a.hab === 'land' && depth(q.x, q.y) === 2) return false;
        return true;
    }
    return !q.dead && P[q.type].speed > 0 && (a.hab !== 'water' || depth(q.x, q.y) > 0) && (a.hab !== 'land' || depth(q.x, q.y) < 2);
}

// ¿Puede p ver a q? (cuevas y sigilo)
function seesFrom(p, q) {
    if (q.team === p.team || p.seen > time) return true;
    let d = dist(p, q);
    if (d < 95) return true;
    let s = st(q), c = caveAt(q.x, q.y);
    if (c && caveAt(p.x, p.y) !== c) return false;
    return !(s.stealth > time || buff(s, 'stealth') || (s.id === 'croc' || s.id === 'hippo') && depth(q.x, q.y) > 0 || s.id === 'cobra' && depth(q.x, q.y) === 0 && d > 160);
}

function targetsFor(p, range, dir = null, cone = 1.05) {
    let list = players.filter(q => canHit(p, q) && seesFrom(p, q) && dist(p, q) <= range + animal(q).r * .45).concat(prey.filter(q => canHit(p, q) && dist(p, q) <= range + P[q.type].r * .45));
    if (dir !== null) list = list.filter(q => dist(p, q) < 14 || angDiff(Math.atan2(q.y - p.y, q.x - p.x), dir) < cone);
    return list;
}

function nearby(p, range, dir = null) {
    let c = targetsFor(p, range, dir);
    if (p === players[0] && locked && c.includes(locked)) return locked;
    c.sort((a, b) => (dist(p, a) + (!a.slots ? 12 : 0)) - (dist(p, b) + (!b.slots ? 12 : 0)));
    return c[0];
}

function hit(p, q, d) {
    if (!q) return;
    if (q.slots) deal(p, q, d);
    else hurtPrey(p, q, d);
}

function atkRange(p) {
    return animal(p).r + 38;
}

function attack(p, dir = null) {
    if (!active(p) || p.change || p.feed || p.attackAt > time || p.stunUntil > time) return;
    let a = animal(p),
        q = nearby(p, atkRange(p), dir);
    p.attackAt = time + (a.r >= 28 ? 1.1 : .88);
    p.protect = 0;
    p.airSafe = 0;
    p.airExpose = time + 1.5;
    if (q) p.angle = Math.atan2(q.y - p.y, q.x - p.x);
    else if (dir !== null) p.angle = dir;
    playAnim(p, a.atk, .42);
    vfx('swing', p.x, p.y, { p, dir: p.angle, atk: a.atk, r: atkRange(p), species: st(p).id });
    if (!q) {
        if (p === players[0] && dir === null) tell('Nada al alcance: apunta o acércate a una presa o rival.');
        return;
    }
    hit(p, q, a.dmg);
}

function dash(p, d, dir = p.angle) {
    let from = { x: p.x, y: p.y };
    for (let i = 0; i < 10; i++) {
        let x = p.x + Math.cos(dir) * d / 10,
            y = p.y + Math.sin(dir) * d / 10;
        if (valid(animal(p).hab, x, y)) {
            p.x = x;
            p.y = y;
        } else break;
    }
    vfx('dash', p.x, p.y, { from, p, water: depth(p.x, p.y) > 0, air: animal(p).hab === 'air' });
}

function enemiesNear(p, r) {
    return players.filter(v => v.team !== p.team && active(v) && dist(p, v) < r);
}

function awayDir(p) {
    let e = enemiesNear(p, 260).sort((a, b) => dist(p, a) - dist(p, b))[0];
    return e ? Math.atan2(p.y - e.y, p.x - e.x) : p.angle;
}

function ability(p, k, dir = null) {
    if (!active(p) || p.change || p.feed || p.stunUntil > time) return false;
    let s = st(p), a = animal(p), id = a.skills[k], sk = SK[id];
    if (s.cd[k] > time || s.energy < 15) {
        if (p === players[0]) tell(s.cd[k] > time ? 'Habilidad en recarga.' : 'Sin resistencia suficiente.');
        return false;
    }
    let reach = sk.shape === 'dash' ? sk.range + 25 : sk.range || 100;
    let q = sk.kind === 'super' ? nearby(p, reach, dir) : null;
    if (sk.kind === 'super' && !q && dir === null && sk.shape !== 'cone') {
        if (p === players[0]) tell('No hay objetivo al alcance: apunta la habilidad.');
        return false;
    }
    s.cd[k] = time + sk.cd * (1 - .15 * power(s, 'cool'));
    s.energy -= 15;
    p.protect = 0;
    p.airSafe = 0;
    p.airExpose = time + 1.5;
    let face = q ? Math.atan2(q.y - p.y, q.x - p.x) : dir !== null ? dir : sk.kind === 'escape' && p !== players[0] ? awayDir(p) : p.angle;
    p.angle = face;
    fx(p.x, p.y - 32, `${KINDS[sk.kind].icon} ${sk.n}`, '#f4e7a5');
    let area = (r, d, slow = 0, stun = 0) => {
        for (let v of players.concat(prey))
            if (v !== p && canHit(p, v) && dist(p, v) < r) {
                hit(p, v, d);
                if (v.slots && slow) v.slowUntil = time + slow;
                if (v.slots && stun) v.stunUntil = time + stun;
            }
    };
    let coneHit = (r, d, slow = 0, stun = 0) => {
        for (let v of targetsFor(p, r, face, .8)) {
            hit(p, v, d);
            if (v.slots && slow) v.slowUntil = time + slow;
            if (v.slots && stun) v.stunUntil = time + stun;
        }
    };
    let lunge = (max, gap) => dash(p, q ? Math.min(max, Math.max(0, dist(p, q) - gap)) : max * .8, face);
    let close = (q, extra = 30) => q && dist(p, q) < a.r + (q.slots ? animal(q).r : P[q.type].r) + extra;
    let guardAllies = (r, dur) => {
        for (let v of players)
            if (v.team === p.team && active(v) && dist(p, v) < r) {
                st(v).guard = time + dur;
                vfx('shieldUp', v.x, v.y, { p: v });
            }
    };
    switch (id) {
        case 'leap':
            playAnim(p, 'leap', .55);
            lunge(sk.range, a.r + 8);
            if (close(q)) hit(p, q, 44);
            vfx('slash', p.x, p.y, { dir: face, r: 40, col: '#fff3d6' });
            break;
        case 'roar':
            playAnim(p, 'roar', .8);
            vfx('roar', p.x, p.y, { r: sk.range, col: '#ffd27a' });
            area(sk.range, 9, 2.5);
            for (let v of enemiesNear(p, sk.range)) {
                v.feed = null;
                v.change = null;
            }
            giveBoost(s, 'damage', 6);
            break;
        case 'charge':
            playAnim(p, 'charge', .6);
            dash(p, q ? Math.min(sk.range, dist(p, q)) : sk.range, face);
            vfx('shock', p.x, p.y, { r: 70, col: '#d9c49a' });
            area(70, 50, 1.5);
            break;
        case 'trumpet':
            playAnim(p, 'roar', .9);
            vfx('roar', p.x, p.y, { r: sk.range, col: '#bfe3ff' });
            guardAllies(sk.range, 4.5);
            for (let v of enemiesNear(p, sk.range)) v.slowUntil = time + 1.5;
            break;
        case 'maul':
            playAnim(p, 'bite', .5);
            lunge(sk.range, a.r + 6);
            if (close(q)) hit(p, q, 52);
            vfx('bite', p.x, p.y, { dir: face, r: 34, col: '#ffffff' });
            break;
        case 'surge':
            playAnim(p, 'charge', .5);
            dash(p, sk.range, face);
            giveBoost(s, 'speed', 4);
            break;
        case 'dive':
            playAnim(p, 'dive', .6);
            lunge(sk.range, a.r);
            if (close(q, 35)) {
                hit(p, q, 44);
                if (q.slots) q.slowUntil = time + 1.5;
            }
            vfx('shock', p.x, p.y, { r: 45, col: '#ffffff' });
            break;
        case 'hawkeye':
            playAnim(p, 'roar', .5);
            p.seen = time + 10;
            giveBoost(s, 'speed', 4);
            vfx('reveal', p.x, p.y, { r: 380, col: '#ffe9a0' });
            break;
        case 'venom':
            playAnim(p, 'strike', .45);
            lunge(sk.range, a.r + 4);
            if (close(q, 40)) {
                if (q.slots && active(q) && q.protect <= time) {
                    // El veneno se aplica antes del golpe para que cuente aunque el daño inicial sea bajo
                    let qs = st(q);
                    qs.poison = time + 5;
                    qs.poisonBy = p;
                    qs.poisonTick = time + 1;
                }
                hit(p, q, 23);
                vfx('poison', q.x, q.y, {});
            }
            break;
        case 'stalk':
            s.stealth = time + 8;
            giveBoost(s, 'speed', 5);
            vfx('smoke', p.x, p.y, {});
            break;
        case 'deathroll':
            playAnim(p, 'spin', .7);
            lunge(sk.range, a.r + 6);
            if (close(q)) {
                hit(p, q, 52);
                if (q.slots) q.stunUntil = time + .8;
            }
            vfx(depth(p.x, p.y) ? 'splash' : 'shock', p.x, p.y, { r: 50, col: '#cfe7c0' });
            break;
        case 'submerge':
            s.guard = time + 3.5;
            s.stealth = time + 5;
            if (depth(p.x, p.y) > 0) s.hp = Math.min(a.hp, s.hp + a.hp * .08);
            vfx(depth(p.x, p.y) ? 'splash' : 'smoke', p.x, p.y, { r: 40 });
            vfx('shieldUp', p.x, p.y, { p });
            break;
        case 'precise':
            playAnim(p, 'bite', .4);
            if (q) {
                p.angle = Math.atan2(q.y - p.y, q.x - p.x);
                if (dist(p, q) < sk.range + 20) hit(p, q, q.slots && animal(q).cat === 'V' ? 43 : 27);
            }
            vfx('bite', p.x, p.y, { dir: p.angle, r: 26, col: '#fff' });
            break;
        case 'dodge':
            playAnim(p, 'leap', .4);
            dash(p, sk.range, face);
            s.guard = time + 1.5;
            vfx('shieldUp', p.x, p.y, { p });
            break;
        case 'ram':
            playAnim(p, 'charge', .55);
            dash(p, q ? Math.min(sk.range, dist(p, q)) : sk.range, face);
            vfx('shock', p.x, p.y, { r: 61, col: '#d9c49a' });
            area(61, 40, 2);
            break;
        case 'herd':
            playAnim(p, 'roar', .7);
            vfx('roar', p.x, p.y, { r: sk.range, col: '#bfe3ff' });
            guardAllies(sk.range, 4);
            break;
        case 'fang':
            playAnim(p, 'bite', .45);
            lunge(sk.range, a.r + 6);
            if (close(q)) {
                hit(p, q, 38);
                if (q.slots) q.slowUntil = time + 2;
            }
            vfx('bite', p.x, p.y, { dir: face, r: 30, col: '#fff' });
            break;
        case 'howl':
            playAnim(p, 'roar', .9);
            vfx('roar', p.x, p.y, { r: sk.range, col: '#e8d1ff' });
            for (let v of players)
                if (v.team === p.team && active(v) && dist(p, v) < sk.range) {
                    giveBoost(st(v), 'damage', 6);
                    v.seen = time + 6;
                }
            break;
        case 'smash':
            playAnim(p, 'swipe', .55);
            coneHit(sk.range + a.r * .5, 46, 0, .5);
            vfx('slash', p.x, p.y, { dir: face, r: sk.range, col: '#fff3d6', wide: true });
            vfx('shock', p.x + Math.cos(face) * 40, p.y + Math.sin(face) * 40, { r: 50, col: '#c8a97a' });
            break;
        case 'thickhide':
            playAnim(p, 'roar', .6);
            s.guard = time + 5;
            s.hp = Math.min(a.hp, s.hp + a.hp * .12);
            vfx('heal', p.x, p.y, {});
            vfx('shieldUp', p.x, p.y, { p });
            break;
        case 'chomp':
            playAnim(p, 'bite', .6);
            coneHit(sk.range + a.r * .5, 50, 1.5);
            vfx('bite', p.x, p.y, { dir: face, r: 50, col: '#fff' });
            if (depth(p.x, p.y)) vfx('splash', p.x + Math.cos(face) * 40, p.y + Math.sin(face) * 40, { r: 45 });
            break;
        case 'wake':
            playAnim(p, 'charge', .5);
            dash(p, sk.range, face);
            s.guard = time + 2;
            giveBoost(s, 'speed', 3);
            break;
        case 'echo':
            p.seen = time + 10;
            giveBoost(s, 'speed', 3);
            for (let v of enemiesNear(p, sk.range)) st(v).stealth = 0;
            for (let v of players)
                if (v.team === p.team && v !== p && dist(p, v) < sk.range) v.seen = time + 6;
            vfx('reveal', p.x, p.y, { r: sk.range, col: '#c9a8ff' });
            break;
        case 'flutter':
            playAnim(p, 'leap', .4);
            dash(p, sk.range, face);
            s.guard = time + 1.5;
            s.stealth = time + 3;
            vfx('smoke', p.x, p.y, {});
            break;
    }
    return true;
}

function affinity(s, f) {
    let a = A[s.id];
    if (f.type === 'rival') {
        let b = A[f.species];
        if (a.herb) return 0;
        if (s.id === 'mongoose') return b.cat === 'V' ? 1 : 0;
        if (s.id === 'bat') return 0;
        if (s.id === 'eagle' || s.id === 'cobra') return b.cat === 'E' || b.cat === 'V' ? 1 : .25;
        if (s.id === 'shark') return depth(f.x, f.y) > 0 ? 1 : 0;
        return b.cat === 'H' || b.cat === 'E' ? 1 : .6;
    }
    if (a.food.includes(f.type)) return 1;
    if (a.herb || P[f.type].speed === 0) return 0;
    if (s.id === 'shark' && P[f.type].hab !== 'water') return 0;
    if (s.id === 'cobra' || s.id === 'mongoose' || s.id === 'bat') return P[f.type].r <= 12 ? .6 : 0;
    return P[f.type].r <= 16 ? .6 : .25;
}

function foodNear(p, range = 52) {
    let list = corpses.filter(f => !f.used && f.until > time).concat(prey.filter(f => !f.dead && P[f.type].speed === 0));
    return list.filter(f => dist(p, f) < range && affinity(st(p), f) > 0 && (animal(p).hab !== 'water' || depth(f.x, f.y) > 0)).sort((a, b) => dist(p, a) - dist(p, b))[0];
}

function eat(p, f = foodNear(p)) {
    if (!active(p) || p.change || p.feed || p.stunUntil > time || !f) return;
    p.feed = { f, end: time + (f.large ? 3 : f.type === 'rival' ? 2.5 : 1.5) };
    playAnim(p, 'eat', p.feed.end - time);
    if (p === players[0]) tell('Comiendo… muévete para cancelar.');
}

function finishEat(p) {
    let f = p.feed.f, s = st(p), a = affinity(s, f);
    p.feed = null;
    p.anim = null;
    if (!a || f.used || f.dead || f.until && f.until < time) return;
    if (f.until) f.used = true;
    else {
        f.dead = true;
        f.revive = time + 25;
    }
    let kind = f.boost || 'heal';
    s.hp = Math.min(animal(p).hp, s.hp + animal(p).hp * (kind === 'heal' ? .18 : .10) * a);
    if (kind !== 'heal') {
        let live = Object.keys(s.boosts).filter(k => buff(s, k) && k !== kind);
        if (live.length >= 2) delete s.boosts[live.sort((a, b) => s.boosts[a] - s.boosts[b])[0]];
        s.boosts[kind] = time + 25;
        s.strength[kind] = a;
    }
    vfx('heal', p.x, p.y, { boost: kind });
    s.feeds = s.feeds.filter(t => time - t < 45);
    if (a >= .6) s.feeds.push(time);
    if ((s.feeds.length >= 3 || f.large && a >= .6) && time >= (s.frenzyReady || 0)) {
        s.frenzyUntil = time + 15;
        s.frenzyReady = time + 105;
        s.feeds = [];
        fx(p.x, p.y - 40, '¡FRENESÍ!', '#ffb46b');
        vfx('roar', p.x, p.y, { r: 70, col: '#ffb14f' });
    }
    if (p === players[0]) tell(`${boostNames[kind]} · afinidad ${Math.round(a * 100)} % · salud recuperada`);
}

function change(p, i, quiet = false) {
    if (!Number.isInteger(i) || i < 0 || i > 3 || p.out || p.slots[i].dead || teams[p.team].out) return;
    if (p.respawn) {
        p.respawnChoice = i;
        hud();
        return;
    }
    if (i === p.active || p.change || p.feed) return;
    let s = st(p);
    if (p.switchAt > time || time - s.lastFight < 3 || players.some(q => q.team !== p.team && active(q) && dist(p, q) < 115)) {
        if (!quiet) tell('Aléjate del combate: 3 s sin daño y ningún rival cercano.');
        return;
    }
    if (!nearestValid(A[p.slots[i].id].hab, p.x, p.y, 35)) {
        if (!quiet) tell('Terreno incompatible. Acércate a una orilla o zona válida.');
        return;
    }
    p.change = { i, end: time + 3 };
    if (p === players[0]) {
        target = null;
        locked = null;
        tell('Cambio iniciado. Tres segundos sin recibir daño.');
    }
}

function finishChange(p) {
    let c = p.change,
        spot = nearestValid(A[p.slots[c.i].id].hab, p.x, p.y, 35);
    p.change = null;
    if (!spot || players.some(q => q.team !== p.team && active(q) && dist(p, q) < 90)) {
        if (p === players[0]) tell('Cambio cancelado: amenaza o terreno incompatible.');
        return;
    }
    p.active = c.i;
    p.x = spot.x;
    p.y = spot.y;
    p.switchAt = time + 12;
    p.attackAt = time + .3;
    vfx('smoke', p.x, p.y, {});
    if (p === players[0]) tell('Ahora controlas ' + animal(p).n + '.');
}

function move(p, dx, dy, dt, sprinting) {
    if (!active(p) || p.feed || p.stunUntil > time) return;
    let n = Math.hypot(dx, dy);
    if (n < .001) return;
    dx /= n;
    dy /= n;
    let s = st(p),
        a = animal(p),
        speed = a.speed * (p.change ? .4 : 1) * (p.slowUntil > time ? .65 : 1) * (s.frenzyUntil > time ? 1.15 : 1 + .12 * power(s, 'speed'));
    if (sprinting && s.energy > 2 && !p.change) {
        speed *= 1.43;
        s.energy = Math.max(0, s.energy - dt * 20);
    }
    if ((a.hab === 'land') && depth(p.x, p.y) === 1) speed *= .65;
    if (a.hab === 'air') {
        if (s.energy > 4) {
            if (!(p.airExpose > time)) p.airSafe = time + .12;
            s.energy = Math.max(0, s.energy - dt * 11);
        } else speed *= .7;
    }
    p.angle = Math.atan2(dy, dx);
    let d = speed * dt, nx = p.x + dx * d, ny = p.y + dy * d;
    if (valid(a.hab, nx, ny)) {
        p.x = nx;
        p.y = ny;
    } else if (valid(a.hab, nx, p.y)) p.x = nx;
    else if (valid(a.hab, p.x, ny)) p.y = ny;
    else {
        for (let ang of [.7, -.7, 1.3, -1.3, 1.9, -1.9]) {
            let xx = p.x + Math.cos(p.angle + ang) * d,
                yy = p.y + Math.sin(p.angle + ang) * d;
            if (valid(a.hab, xx, yy)) {
                p.x = xx;
                p.y = yy;
                break;
            }
        }
    }
}

function moveTo(p, gx, gy, dt, sprint) {
    let w = steer(p, gx, gy);
    move(p, w.x - p.x, w.y - p.y, dt, sprint);
}

function ai(p, dt) {
    if (p.change || p.feed) return;
    let s = st(p), a = animal(p);
    // Desatasco: si apenas se ha movido en 1,5 s, busca un desvío
    if (time - p.stuckAt > 1.5) {
        if (Math.hypot(p.x - p.stuckX, p.y - p.stuckY) < 12 && p.wantMove) {
            let ang = p.angle + (Math.random() < .5 ? 1 : -1) * rnd(1.2, 2.2);
            p.botGoal = nearestValid(a.hab, p.x + Math.cos(ang) * 140, p.y + Math.sin(ang) * 140, 120) || p.botGoal;
            p.detour = time + 1.4;
        }
        p.stuckX = p.x;
        p.stuckY = p.y;
        p.stuckAt = time;
    }
    p.wantMove = false;
    if (p.detour > time && p.botGoal) {
        p.wantMove = true;
        move(p, p.botGoal.x - p.x, p.botGoal.y - p.y, dt, false);
        return;
    }
    let opponents = players.filter(q => q.team !== p.team && active(q) && canHit(p, q) && seesFrom(p, q)).sort((a, b) => dist(p, a) - dist(p, b));
    let enemy = opponents[0];
    let food = foodNear(p);
    if (food && (!enemy || dist(p, enemy) > 110) && affinity(s, food) >= .6) {
        eat(p, food);
        return;
    }
    if (s.hp < a.hp * .32 && (!enemy || dist(p, enemy) > 125) && time > p.switchAt) {
        let i = p.slots.findIndex((v, i) => i !== p.active && !v.dead && v.hp > A[v.id].hp * .65 && nearestValid(A[v.id].hab, p.x, p.y, 35));
        if (i >= 0) {
            change(p, i, true);
            if (p.change) return;
        }
    }
    if (enemy && dist(p, enemy) < 260) {
        let d = dist(p, enemy);
        if (s.hp < a.hp * .2 && d < 110) {
            if (Math.random() < dt * 1.5) {
                let k = a.skills.findIndex(id => SK[id].kind === 'escape' || SK[id].kind === 'shield');
                if (k >= 0) ability(p, k);
            }
            p.wantMove = true;
            move(p, p.x - enemy.x, p.y - enemy.y, dt, true);
            return;
        }
        if (d > a.r + 24) {
            p.wantMove = true;
            moveTo(p, enemy.x, enemy.y, dt, d > 95 && d < 160);
        } else if (time > p.aiAttack) {
            attack(p);
            p.aiAttack = time + rnd(.22, .6);
        }
        if (d < 95 && Math.random() < dt * .8) {
            let k = Math.random() < .65 ? a.skills.findIndex(id => SK[id].kind === 'super') : Math.floor(rnd(0, 2));
            ability(p, k < 0 ? 0 : k);
        }
        return;
    }
    let foodList = corpses.filter(f => !f.used && f.until > time && affinity(s, f) >= .6).concat(prey.filter(f => !f.dead && P[f.type].speed === 0 && affinity(s, f) > 0));
    foodList.sort((a, b) => dist(p, a) - dist(p, b));
    let f = foodList.find(f => dist(p, f) < 200 && nearestValid(a.hab, f.x, f.y, 40));
    if (f && s.hp < a.hp * .92) {
        p.wantMove = true;
        moveTo(p, f.x, f.y, dt, false);
        return;
    }
    let hunt = prey.filter(q => canHit(p, q) && affinity(s, q) >= .6 && dist(p, q) < 200 && nearestValid(a.hab, q.x, q.y, 40)).sort((a, b) => dist(p, a) - dist(p, b))[0];
    if (hunt && (!enemy || dist(p, enemy) > 220)) {
        if (dist(p, hunt) < a.r + 30) attack(p);
        else {
            p.wantMove = true;
            moveTo(p, hunt.x, hunt.y, dt, false);
        }
        return;
    }
    if (!p.botGoal || dist(p, p.botGoal) < 30 || time > p.think) {
        let choices = zones.filter(z => nearestValid(a.hab, z.x, z.y, 90) && (a.hab !== 'water' || z.kind !== 'land' && z.kind !== 'cave'));
        let z = pick(choices.length ? choices : zones);
        if (Math.random() < .45 && a.hab !== 'water') z = centralZones.slice().sort((x, y) => dist(p, x) - dist(p, y))[Math.random() < .7 ? 0 : 1];
        p.botGoal = placeNear(a.hab, z, 70);
        p.think = time + rnd(6, 14);
    }
    p.wantMove = true;
    moveTo(p, p.botGoal.x, p.botGoal.y, dt, false);
}

// Entrada del jugador (teclado o joystick), relativa a la cámara
function playerInput() {
    let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0),
        dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
    if (joy.on && Math.hypot(joy.x, joy.y) > .18) {
        dx = joy.x;
        dy = joy.y;
    }
    if (!dx && !dy) return null;
    let c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
    return { x: dx * c - dy * s, y: dx * s + dy * c };
}

function update(dt) {
    time += dt;
    if (time >= nextAlpha) {
        alphaCount++;
        let z = centralZones[(alphaCount - 1) % centralZones.length];
        prey.push(spawnPrey('buffalo', z, true));
        log(`¡Gran cacería! Ungulado alfa en ${z.n}`);
        nextAlpha += 95;
    }
    for (let q of prey) {
        if (q.dead) {
            if (time >= q.revive && !q.large) Object.assign(q, spawnPrey(q.type, q.z));
            continue;
        }
        let a = P[q.type];
        if (!a.speed) continue;
        let hunter = players.filter(p => active(p) && !animal(p).herb && affinity(st(p), q) > 0 && dist(p, q) < 70).sort((a, b) => dist(q, a) - dist(q, b))[0];
        if ((q.large || a.bites) && hunter && dist(q, hunter) < 60 && q.attackAt < time) {
            neutralHit(q, hunter);
            q.attackAt = time + 2;
        }
        if (hunter) {
            q.angle = Math.atan2(q.y - hunter.y, q.x - hunter.x);
            q.turn = time + 1;
        } else if (q.turn < time) {
            q.angle = dist(q, q.z) > q.z.lim * .6 ? Math.atan2(q.z.y - q.y, q.z.x - q.x) : rnd(0, TAU);
            q.turn = time + rnd(1, 3);
        }
        let speed = a.speed * (hunter ? 1 : .27),
            x = q.x + Math.cos(q.angle) * speed * dt,
            y = q.y + Math.sin(q.angle) * speed * dt;
        if (valid(a.hab, x, y) && dist({ x, y }, q.z) < q.z.lim && (!q.z.cave || caveAt(x, y) === q.z.cave)) {
            q.x = x;
            q.y = y;
        } else {
            q.angle += 1.3;
            q.turn = time + .4;
        }
    }
    for (let p of players) {
        if (teams[p.team].out || p.out) continue;
        if (p.respawn) {
            if (time >= p.respawn) {
                if (p.respawnChoice === null || p.respawnChoice < 0 || p.slots[p.respawnChoice].dead) p.respawnChoice = p.slots.findIndex(x => !x.dead);
                if (p.respawnChoice >= 0) {
                    p.active = p.respawnChoice;
                    spawn(p);
                    vfx('smoke', p.x, p.y, {});
                }
            }
            continue;
        }
        if (!active(p)) continue;
        let s = st(p);
        if (s.poison > time && s.poisonTick <= time && s.poisonBy) {
            s.poisonTick = time + 1;
            deal(s.poisonBy, p, 6, true);
            if (!active(p) || finished) continue;
        }
        s.energy = Math.min(100, s.energy + dt * 9);
        if (p.change && time >= p.change.end) finishChange(p);
        if (p.feed && time >= p.feed.end) finishEat(p);
        if (p === players[0]) {
            let mv = playerInput();
            if (mv && p.feed) {
                p.feed = null;
                p.anim = null;
                p.noAutoEat = time + .4;
            }
            let ox = p.x, oy = p.y;
            if (mv) {
                target = null;
                locked = null;
                move(p, mv.x, mv.y, dt, keys.shift || sprintToggle);
            } else if (target) {
                let dest = locked && ((locked.slots && active(locked)) || (!locked.slots && !locked.dead)) ? locked : target;
                let distance = dist(p, dest);
                if (distance > (locked ? animal(p).r + 23 : 8)) moveTo(p, dest.x, dest.y, dt, keys.shift || sprintToggle);
                else if (!locked) target = null;
                if (locked && distance <= atkRange(p)) attack(p);
            }
            let attacking = keys[' '] || (aim.active && aim.hold && aim.kind === 'atk');
            if (attacking) attack(p, aim.active && aim.kind === 'atk' ? aim.dir : null);
            // Comer automáticamente: si te quedas quieto con comida compatible dentro de tu rango de ataque
            let still = !mv && Math.hypot(p.x - ox, p.y - oy) < .5 && !attacking;
            if (!still) p.stillSince = time;
            else if (!p.feed && !p.change && time > p.noAutoEat && time - (p.stillSince || 0) > .25) {
                let f = foodNear(p, atkRange(p));
                if (f) {
                    if (dist(p, f) > animal(p).r) p.angle = Math.atan2(f.y - p.y, f.x - p.x);
                    eat(p, f);
                }
            }
        } else ai(p, dt);
        if (finished) break;
    }
    corpses = corpses.filter(f => f.until > time && !f.used);
    particles = particles.filter(f => (f.t -= dt) > 0);
    checkWin();
}
