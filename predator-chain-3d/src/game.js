import * as THREE from 'three';
'use strict';
const $ = id => document.getElementById(id),
    W = 1500,
    H = 1200,
    TAU = Math.PI * 2,
    clamp = (n, a, b) => Math.max(a, Math.min(b, n)),
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    rnd = (a, b) => a + Math.random() * (b - a),
    pick = a => a[Math.floor(Math.random() * a.length)],
    colors = ['#77e09e', '#ff796c', '#76b9ff'],
    teamNames = ['VERDE · TÚ', 'CORAL', 'AZUL'];
const A = {
    lion: {
        n: 'León',
        icon: '🦁',
        role: 'Luchador terrestre',
        hp: 180,
        dmg: 27,
        speed: 91,
        cost: 3,
        r: 20,
        hab: 'land',
        cat: 'P',
        col: '#d6a64f',
        food: ['antelope', 'deer', 'rabbit', 'buffalo'],
        skills: ['Salto de caza', 'Zarpazo doble', 'Rugido'],
        cd: [8, 6, 16]
    },
    elephant: {
        n: 'Elefante',
        icon: '🐘',
        role: 'Tanque',
        hp: 320,
        dmg: 32,
        speed: 65,
        cost: 4,
        r: 31,
        hab: 'land',
        cat: 'H',
        col: '#98a9af',
        food: ['plant', 'water'],
        skills: ['Pisotón', 'Embestida', 'Barrito'],
        cd: [10, 14, 18]
    },
    shark: {
        n: 'Tiburón',
        icon: '🦈',
        role: 'Depredador acuático',
        hp: 195,
        dmg: 30,
        speed: 115,
        cost: 3,
        r: 24,
        hab: 'water',
        cat: 'W',
        col: '#789cb8',
        food: ['fish', 'school'],
        skills: ['Ataque ascendente', 'Mordida feroz', 'Impulso'],
        cd: [10, 8, 12]
    },
    eagle: {
        n: 'Águila',
        icon: '🦅',
        role: 'Cazador aéreo',
        hp: 105,
        dmg: 20,
        speed: 132,
        cost: 2,
        r: 18,
        hab: 'air',
        cat: 'A',
        col: '#986b46',
        food: ['rabbit', 'rodent', 'bird', 'snake'],
        skills: ['Picado', 'Garras', 'Visión rapaz'],
        cd: [10, 12, 15]
    },
    cobra: {
        n: 'Cobra',
        icon: '🐍',
        role: 'Asesino venenoso',
        hp: 85,
        dmg: 15,
        speed: 79,
        cost: 2,
        r: 14,
        hab: 'land',
        cat: 'V',
        col: '#87af55',
        food: ['rodent', 'lizard'],
        skills: ['Mordida venenosa', 'Amenaza', 'Acecho'],
        cd: [8, 12, 15]
    },
    croc: {
        n: 'Caimán',
        icon: '🐊',
        role: 'Emboscador semiacuático',
        hp: 210,
        dmg: 30,
        speed: 88,
        cost: 3,
        r: 24,
        hab: 'amph',
        cat: 'M',
        col: '#708c45',
        food: ['fish', 'antelope', 'rabbit', 'deer', 'buffalo'],
        skills: ['Emboscada', 'Mordida giratoria', 'Inmersión'],
        cd: [10, 14, 8]
    },
    mongoose: {
        n: 'Mangosta',
        icon: '🐾',
        role: 'Especialista antiveneno',
        hp: 80,
        dmg: 16,
        speed: 112,
        cost: 1,
        r: 12,
        hab: 'land',
        cat: 'E',
        col: '#c6a579',
        food: ['rodent', 'lizard', 'insect', 'snake'],
        skills: ['Esquiva rápida', 'Ataque preciso', 'Rastreo'],
        cd: [6, 8, 15]
    },
    buffalo: {
        n: 'Búfalo',
        icon: '🐃',
        role: 'Defensor colectivo',
        hp: 220,
        dmg: 26,
        speed: 82,
        cost: 2,
        r: 25,
        hab: 'land',
        cat: 'H',
        col: '#625b4f',
        food: ['plant', 'water'],
        skills: ['Guardia', 'Arremetida', 'Protección'],
        cd: [12, 9, 16]
    }
};
const P = {
    antelope: {
        n: 'Antílope',
        icon: '🦌',
        hp: 74,
        speed: 67,
        hab: 'land',
        r: 15,
        boost: 'damage'
    },
    deer: {
        n: 'Ciervo',
        icon: '🦌',
        hp: 85,
        speed: 60,
        hab: 'land',
        r: 16,
        boost: 'guard'
    },
    rabbit: {
        n: 'Conejo',
        icon: '🐇',
        hp: 30,
        speed: 69,
        hab: 'land',
        r: 10,
        boost: 'speed'
    },
    rodent: {
        n: 'Roedor',
        icon: '🐁',
        hp: 25,
        speed: 53,
        hab: 'land',
        r: 9,
        boost: 'stealth'
    },
    fish: {
        n: 'Pez grande',
        icon: '🐟',
        hp: 65,
        speed: 62,
        hab: 'water',
        r: 12,
        boost: 'damage'
    },
    school: {
        n: 'Banco de peces',
        icon: '🐟',
        hp: 35,
        speed: 48,
        hab: 'water',
        r: 11,
        boost: 'speed'
    },
    buffalo: {
        n: 'Gran ungulado',
        icon: '🐃',
        hp: 235,
        speed: 42,
        hab: 'land',
        r: 27,
        boost: 'damage'
    },
    plant: {
        n: 'Vegetación',
        icon: '🌿',
        hp: 1,
        speed: 0,
        hab: 'land',
        r: 12,
        boost: 'heal'
    },
    water: {
        n: 'Abrevadero',
        icon: '💧',
        hp: 1,
        speed: 0,
        hab: 'land',
        r: 12,
        boost: 'guard'
    },
    insect: {
        n: 'Insectos',
        icon: '🦗',
        hp: 15,
        speed: 32,
        hab: 'land',
        r: 8,
        boost: 'cool'
    },
    lizard: {
        n: 'Lagartija',
        icon: '🦎',
        hp: 28,
        speed: 47,
        hab: 'land',
        r: 9,
        boost: 'stealth'
    },
    bird: {
        n: 'Ave pequeña',
        icon: '🐦',
        hp: 25,
        speed: 70,
        hab: 'air',
        r: 9,
        boost: 'speed'
    },
    snake: {
        n: 'Serpiente',
        icon: '🐍',
        hp: 32,
        speed: 40,
        hab: 'land',
        r: 10,
        boost: 'damage'
    }
};
const boostNames = {
    damage: 'Ferocidad',
    guard: 'Aguante',
    speed: 'Agilidad',
    stealth: 'Sigilo',
    cool: 'Recuperación',
    heal: 'Curación',
    frenzy: 'Frenesí'
};
const bases = [{
        x: 750,
        y: 145
    }, {
        x: 220,
        y: 985
    }, {
        x: 1280,
        y: 985
    }],
    lake = {
        x: 750,
        y: 620,
        rx: 260,
        ry: 207
    },
    rivers = [{
        x: 750,
        y: 90
    }, {
        x: 130,
        y: 1100
    }, {
        x: 1370,
        y: 1100
    }],
    zones = [{
        x: 750,
        y: 300,
        n: 'Pradera norte',
        kind: 'land',
        types: ['rabbit', 'rodent', 'plant', 'antelope']
    }, {
        x: 330,
        y: 895,
        n: 'Bosque oeste',
        kind: 'land',
        types: ['deer', 'rodent', 'insect', 'plant']
    }, {
        x: 1170,
        y: 895,
        n: 'Sabana este',
        kind: 'land',
        types: ['antelope', 'lizard', 'rabbit', 'plant']
    }, {
        x: 350,
        y: 460,
        n: 'Matorral',
        kind: 'land',
        types: ['rodent', 'snake', 'plant', 'rabbit']
    }, {
        x: 1150,
        y: 460,
        n: 'Acantilado',
        kind: 'land',
        types: ['bird', 'rabbit', 'lizard', 'plant']
    }, {
        x: 750,
        y: 1010,
        n: 'Ribera sur',
        kind: 'land',
        types: ['deer', 'water', 'plant', 'antelope']
    }, {
        x: 750,
        y: 620,
        n: 'Lago profundo',
        kind: 'water',
        types: ['fish', 'school', 'fish', 'school']
    }, {
        x: 540,
        y: 820,
        n: 'Manglar',
        kind: 'mixed',
        types: ['fish', 'school', 'water', 'rodent']
    }, {
        x: 960,
        y: 810,
        n: 'Estuario',
        kind: 'mixed',
        types: ['fish', 'school', 'water', 'lizard']
    }, {
        x: 450,
        y: 615,
        n: 'Gran cacería',
        kind: 'land',
        types: ['plant', 'water', 'antelope', 'deer'],
        central: true
    }];

function seg(x, y, a, b) {
    let dx = b.x - a.x,
        dy = b.y - a.y,
        t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy), 0, 1);
    return {
        d: Math.hypot(x - a.x - t * dx, y - a.y - t * dy),
        t
    };
}

function depth(x, y) {
    let v = Math.hypot((x - lake.x) / lake.rx, (y - lake.y) / lake.ry);
    let d = v < .78 ? 2 : v < 1 ? 1 : 0;
    for (let e of rivers) {
        let s = seg(x, y, lake, e);
        if (s.d < 39) {
            let shallow = (s.t > .40 && s.t < .51) || s.t > .89;
            d = Math.max(d, s.d < 25 && !shallow ? 2 : 1)
        }
    }
    return d;
}

function valid(h, x, y) {
    if (x < 34 || x > W - 34 || y < 34 || y > H - 34) return false;
    let d = depth(x, y);
    return h === 'air' || h === 'amph' || (h === 'water' ? d > 0 : d < 2);
}

function nearestValid(h, x, y, max = 160) {
    if (valid(h, x, y)) return {
        x,
        y
    };
    for (let r = 12; r <= max; r += 12)
        for (let k = 0; k < 20; k++) {
            let a = k * TAU / 20,
                xx = x + Math.cos(a) * r,
                yy = y + Math.sin(a) * r;
            if (valid(h, xx, yy)) return {
                x: xx,
                y: yy
            }
        }
    return null;
}

function placeNear(h, z, r = 90) {
    for (let i = 0; i < 60; i++) {
        let a = rnd(0, TAU),
            d = rnd(8, r),
            x = z.x + Math.cos(a) * d,
            y = z.y + Math.sin(a) * d;
        if (valid(h, x, y)) return {
            x,
            y
        }
    }
    return nearestValid(h, z.x, z.y, 250) || {
        x: 750,
        y: 300
    };
}
let selected = ['lion', 'elephant', 'eagle', 'mongoose'],
    players = [],
    teams = [],
    prey = [],
    corpses = [],
    particles = [],
    events = [],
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
    nextAlpha = 45,
    alphaCount = 0,
    camera = {
        x: 750,
        y: 600,
        scale: 1
    },
    pointer = null;

function selection() {
    $('cards').innerHTML = '';
    for (let [id, a] of Object.entries(A)) {
        let b = document.createElement('button');
        b.className = 'animal' + (selected.includes(id) ? ' on' : '');
        b.innerHTML = `<span class="cost">${a.cost} PT</span><span class="emoji">${a.icon}</span><b>${a.n}</b><small>${a.role}<br>Salud ${a.hp} · Daño ${a.dmg}</small>`;
        b.setAttribute('aria-pressed', selected.includes(id));
        b.onclick = () => {
            if (selected.includes(id)) selected = selected.filter(x => x !== id);
            else if (selected.length < 4 && selected.reduce((s, x) => s + A[x].cost, 0) + a.cost <= 11) selected.push(id);
            else {
                $('selectionMsg').textContent = 'Quita otro animal o reduce los puntos.';
                return;
            }
            selection()
        };
        $('cards').append(b)
    }
    let cost = selected.reduce((s, x) => s + A[x].cost, 0);
    $('budget').textContent = `${selected.length}/4 animales · ${cost}/11 puntos`;
    $('selectionMsg').textContent = selected.length === 4 ? 'El primero será tu animal inicial.' : 'Selecciona exactamente cuatro especies.';
    $('start').disabled = selected.length !== 4 || cost > 11;
}

function makeSlot(id) {
    return {
        id,
        hp: A[id].hp,
        energy: 100,
        dead: false,
        boosts: {},
        strength: {},
        feeds: [],
        frenzyUntil: 0,
        cd: [0, 0, 0],
        guard: 0,
        stealth: 0,
        stun: 0,
        poison: 0,
        poisonBy: null,
        lastFight: -100,
        damageLog: []
    };
}

function st(p) {
    return p.slots[p.active]
}

function animal(p) {
    return A[st(p).id]
};

function active(p) {
    return !teams[p.team].out && !p.respawn && !st(p).dead;
}

function aliveCount(p) {
    return p.slots.filter(s => !s.dead).length;
}
const botDecks = [
    ['lion', 'buffalo', 'croc', 'eagle'],
    ['shark', 'croc', 'cobra', 'mongoose'],
    ['buffalo', 'lion', 'eagle', 'cobra'],
    ['eagle', 'lion', 'mongoose', 'croc'],
    ['croc', 'shark', 'buffalo', 'mongoose'],
    ['lion', 'elephant', 'cobra', 'mongoose'],
    ['cobra', 'eagle', 'shark', 'buffalo'],
    ['elephant', 'croc', 'eagle', 'mongoose']
];

function newPlayer(team, index, deck) {
    let p = {
        team,
        index,
        slots: deck.map(makeSlot),
        active: 0,
        x: 0,
        y: 0,
        angle: 0,
        attackAt: 0,
        switchAt: 0,
        change: null,
        respawn: 0,
        respawnChoice: null,
        protect: 0,
        feed: null,
        think: 0,
        botGoal: null,
        aiAttack: 0,
        slowUntil: 0,
        stunUntil: 0,
        flash: 0,
        kills: 0,
        hunts: 0,
        damage: 0,
        seen: 0
    };
    spawn(p);
    return p;
}

function spawn(p) {
    let a = animal(p),
        b = bases[p.team],
        spot = nearestValid(a.hab, b.x + (p.index - 1) * 25, b.y, 210) || placeNear(a.hab, b, 120);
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
}

function spawnPrey(type, z, large = false) {
    let a = P[type],
        pos = placeNear(a.hab, z, large ? 60 : 95);
    return {
        type,
        z,
        x: pos.x,
        y: pos.y,
        hp: a.hp,
        max: a.hp,
        dead: false,
        revive: 0,
        angle: rnd(0, TAU),
        turn: 0,
        attackAt: 0,
        large,
        hitBy: null
    };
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
    nextAlpha = 45;
    alphaCount = 0;
    lastHUD = 0;
    events = [];
    corpses = [];
    particles = [];
    teams = colors.map(() => ({
        kills: 0,
        lost: 0,
        out: false
    }));
    players = [];
    let i = 0;
    for (let t = 0; t < 3; t++)
        for (let j = 0; j < 3; j++) players.push(newPlayer(t, j, t === 0 && j === 0 ? selected : botDecks[i++]));
    prey = [];
    for (let z of zones)
        for (let id of z.types) prey.push(spawnPrey(id, z));
    $('setup').classList.add('hidden');
    $('game').classList.remove('hidden');
    $('pause').classList.remove('hidden');
    $('menu').classList.remove('hidden');
    $('pause').textContent = 'Pausa';
    $('overlay').classList.add('hidden');
    camera.x = players[0].x;
    camera.y = players[0].y;
    resize();
    log('¡Comienza la cacería!');
    hud();
    canvas.focus({
        preventScroll: true
    });
}

function log(s) {
    events.unshift({
        s,
        t: time
    });
    events = events.slice(0, 4)
}

function tell(s) {
    notice = s;
    noticeUntil = time + 3;
}

function fx(x, y, text, col = '#fff') {
    particles.push({
        x,
        y,
        text,
        col,
        t: 1
    });
    if (particles.length > 80) particles.shift()
}

function setEnd(t, reason) {
    if (finished) return;
    finished = true;
    paused = false;
    let won = t === 0;
    let title = t === null ? 'Empate' : won ? '¡Victoria!' : 'Derrota';
    $('overlayContent').innerHTML = `<div class="sub">Cadena rota · Fin de partida</div><h2>${title}</h2><p>${t===null?'Ningún ganador':teamNames[t]} · ${reason}</p><p>Tus bajas: ${players[0].kills} · Cazas: ${players[0].hunts} · Daño: ${Math.round(players[0].damage)}</p><button class="primary" id="again">Volver a jugar</button> <button id="endmenu">Cambiar selección</button>`;
    $('overlay').classList.remove('hidden');
    $('again').onclick = init;
    $('endmenu').onclick = toMenu;
    hud();
}

function checkWin() {
    let living = teams.map((t, i) => t.out ? -1 : i).filter(i => i >= 0);
    let twelve = living.find(i => teams[i].kills >= 12);
    if (twelve !== undefined) return setEnd(twelve, '12 bajas conseguidas');
    if (living.length === 1) return setEnd(living[0], 'Último equipo superviviente');
    if (!living.length) return setEnd(null, 'Todos eliminados');
    if (time >= 600) {
        let sorted = living.sort((a, b) => teams[b].kills - teams[a].kills || teams[a].lost - teams[b].lost);
        if (sorted.length > 1 && teams[sorted[0]].kills === teams[sorted[1]].kills && teams[sorted[0]].lost === teams[sorted[1]].lost) setEnd(null, 'Igualdad en bajas y pérdidas');
        else setEnd(sorted[0], 'Fin del tiempo: más bajas (desempate por menos pérdidas)');
    }
}

function eliminate(p) {
    let t = teams[p.team];
    if (!t.out && (t.lost >= 8 || aliveCount(p) === 0)) {
        t.out = true;
        log(`${teamNames[p.team]} eliminado: ${t.lost>=8?'8 pérdidas':'jugador sin animales'}`);
        for (let q of players.filter(q => q.team === p.team)) {
            q.change = null;
            q.feed = null;
            q.respawn = 0;
        }
        if (p.team === 0) tell('Tu equipo ha sido eliminado. Puedes observar la resolución.');
    }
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

function mult(p, q) {
    let a = animal(p),
        b = animal(q);
    if (st(p).id === 'mongoose' && st(q).id === 'cobra') return 1.2;
    if (st(p).id === 'eagle' && st(q).id === 'cobra') return 1.2;
    return matrix[cats.indexOf(a.cat)][cats.indexOf(b.cat)];
}

function deal(p, q, amount, poison = false) {
    if (!active(q) || q.protect > time || p.team === q.team || teams[p.team].out) return;
    let s = st(q),
        a = st(p);
    let dmg = amount * (poison ? 1 : mult(p, q)) * (poison ? 1 : a.frenzyUntil > time ? 1.2 : 1 + .15 * power(a, 'damage'));
    dmg *= s.guard > time ? .78 : 1 - .15 * power(s, 'guard');
    if (poison && s.id === 'mongoose') dmg *= .5;
    dmg = Math.min(s.hp, Math.max(0, dmg));
    if (dmg <= 0) return;
    s.hp -= dmg;
    p.damage += dmg;
    s.lastFight = time;
    a.lastFight = time;
    s.damageLog.push({
        p,
        dmg,
        t: time
    });
    s.damageLog = s.damageLog.filter(x => time - x.t <= 8);
    q.flash = time + .15;
    q.change = null;
    q.feed = null;
    fx(q.x, q.y - 15, Math.round(dmg), '#ffdfb4');
    if (s.hp <= .001) kill(p, q);
}

function kill(attacker, q) {
    let s = st(q);
    if (s.dead) return;
    s.hp = 0;
    s.dead = true;
    let credit = [0, 0, 0];
    for (let x of s.damageLog)
        if (x.p.team !== q.team && time - x.t <= 8 && !teams[x.p.team].out) credit[x.p.team] += x.dmg;
    let best = attacker.team;
    for (let t = 0; t < 3; t++)
        if (credit[t] > credit[best]) best = t;
    let killer = attacker.team === best ? attacker : s.damageLog.filter(x => x.p.team === best).sort((a, b) => b.dmg - a.dmg)[0]?.p;
    if (killer) killer.kills++;
    teams[best].kills++;
    teams[q.team].lost++;
    corpses.push({
        x: q.x,
        y: q.y,
        type: 'rival',
        species: s.id,
        team: q.team,
        boost: 'damage',
        until: time + 18,
        used: false
    });
    log(`${teamNames[best]} abatió ${A[s.id].n.toLowerCase()} ${teamNames[q.team]}`);
    q.change = null;
    q.feed = null;
    q.respawn = time + 5;
    q.respawnChoice = q.slots.findIndex(x => !x.dead);
    if (q === players[0]) {
        target = null;
        locked = null;
        tell('Animal perdido. Elige otro para reaparecer.');
    }
    eliminate(q);
    checkWin();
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
    if (q.hp <= 0) {
        q.dead = true;
        q.revive = time + (q.large ? 999 : q.type === 'antelope' || q.type === 'deer' ? 45 : 30);
        corpses.push({
            x: q.x,
            y: q.y,
            type: q.type,
            boost: P[q.type].boost,
            until: time + 24,
            used: false,
            large: q.large
        });
        p.hunts++;
        if (p === players[0]) tell('Presa abatida. Acércate y pulsa Comer.');
    }
}

function neutralHit(q, p) {
    let s = st(p);
    if (!active(p) || p.protect > time) return;
    let d = Math.min(s.hp, 13 * (s.guard > time || buff(s, 'guard') ? .8 : 1));
    s.hp -= d;
    s.lastFight = time;
    p.change = null;
    p.feed = null;
    fx(p.x, p.y - 20, Math.round(d), '#ffdfb4');
    if (s.hp <= .001) {
        s.dead = true;
        s.hp = 0;
        teams[p.team].lost++;
        p.respawn = time + 5;
        p.respawnChoice = p.slots.findIndex(x => !x.dead);
        log(`${A[s.id].n} de ${teamNames[p.team]} cayó cazando`);
        eliminate(p);
        checkWin();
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
        return true
    }
    return !q.dead && P[q.type].speed > 0 && (a.hab !== 'water' || depth(q.x, q.y) > 0) && (a.hab !== 'land' || depth(q.x, q.y) < 2);
}

function nearby(p, range, prefer = true) {
    let candidates = players.filter(q => canHit(p, q) && dist(p, q) <= range + animal(q).r * .45).concat(prey.filter(q => canHit(p, q) && dist(p, q) <= range + P[q.type].r * .45));
    if (p === players[0] && locked && candidates.includes(locked)) return locked;
    candidates.sort((a, b) => (dist(p, a) + (prefer && !a.slots ? 12 : 0)) - (dist(p, b) + (prefer && !b.slots ? 12 : 0)));
    return candidates[0];
}

function hit(p, q, d) {
    if (!q) return;
    if (q.slots) deal(p, q, d);
    else hurtPrey(p, q, d);
}

function attack(p) {
    if (!active(p) || p.change || p.feed || p.attackAt > time || p.stunUntil > time) return;
    let a = animal(p),
        q = nearby(p, a.r + 35);
    p.attackAt = time + (st(p).id === 'elephant' ? 1.1 : .88);
    p.protect = 0;
    p.airSafe = 0;
    p.airExpose = time + 1.5;
    if (!q) {
        if (p === players[0]) tell('Acércate a una presa o rival.');
        fx(p.x + Math.cos(p.angle) * 24, p.y + Math.sin(p.angle) * 24, '·', '#fff');
        return;
    }
    p.angle = Math.atan2(q.y - p.y, q.x - p.x);
    hit(p, q, a.dmg);
}

function dash(p, d, dir = p.angle) {
    for (let i = 0; i < 8; i++) {
        let x = p.x + Math.cos(dir) * d / 8,
            y = p.y + Math.sin(dir) * d / 8;
        if (valid(animal(p).hab, x, y)) {
            p.x = x;
            p.y = y
        } else break;
    }
}

function ability(p, k) {
    if (!active(p) || p.change || p.feed || p.stunUntil > time) return;
    let s = st(p),
        a = animal(p);
    if (s.cd[k] > time || s.energy < 13) {
        if (p === players[0]) tell('Habilidad en recarga o sin resistencia.');
        return;
    }
    let q = nearby(p, 100),
        id = s.id;
    let need = k === 0 && ['lion', 'shark', 'eagle', 'croc', 'cobra', 'mongoose'].includes(id) && id !== 'mongoose' || k === 1 && ['lion', 'shark', 'eagle', 'croc', 'mongoose'].includes(id);
    if (need && !q) {
        if (p === players[0]) tell('No hay objetivo al alcance.');
        return;
    }
    s.cd[k] = time + a.cd[k] * (1 - .15 * power(s, 'cool'));
    s.energy -= 13;
    p.protect = 0;
    p.airSafe = 0;
    p.airExpose = time + 1.5;
    if (q) p.angle = Math.atan2(q.y - p.y, q.x - p.x);
    fx(p.x, p.y - 30, a.skills[k], '#f4e7a5');
    let area = (r, d, slow = 0) => {
        for (let v of players.concat(prey))
            if (v !== p && canHit(p, v) && dist(p, v) < r) {
                hit(p, v, d);
                if (v.slots && slow) v.slowUntil = time + slow;
            }
    };
    if (id === 'lion') {
        if (k === 0) {
            dash(p, Math.min(64, Math.max(0, dist(p, q) - 27)));
            if (dist(p, q) < 75) hit(p, q, 44)
        }
        if (k === 1) {
            if (dist(p, q) < 66) hit(p, q, 43);
            else if (p === players[0]) tell('El objetivo está demasiado lejos.')
        }
        if (k === 2) {
            area(100, 9, 2);
            for (let v of players)
                if (v.team !== p.team && dist(p, v) < 100) {
                    v.feed = null;
                    v.change = null;
                }
        }
    }
    if (id === 'elephant') {
        if (k === 0) area(88, 42, 2.5);
        if (k === 1) {
            dash(p, 68);
            area(70, 50, 1.2)
        }
        if (k === 2) {
            area(115, 10, 2);
            s.guard = time + 4;
        }
    }
    if (id === 'buffalo') {
        if (k === 0) s.guard = time + 4;
        if (k === 1) {
            dash(p, 55);
            area(61, 39, 2)
        }
        if (k === 2)
            for (let v of players)
                if (v.team === p.team && active(v) && dist(p, v) < 125) st(v).guard = time + 4;
    }
    if (id === 'shark') {
        if (k === 0) {
            dash(p, Math.min(74, Math.max(0, dist(p, q) - 28)));
            if (dist(p, q) < 73) hit(p, q, 48)
        }
        if (k === 1 && dist(p, q) < 70) hit(p, q, 53);
        if (k === 2) {
            dash(p, 100);
            s.boosts.speed = time + 4;
            s.strength.speed = 1;
        }
    }
    if (id === 'eagle') {
        if (k === 0) {
            dash(p, Math.min(90, Math.max(0, dist(p, q) - 23)));
            if (dist(p, q) < 67) hit(p, q, 42)
        }
        if (k === 1 && dist(p, q) < 65) {
            hit(p, q, 24);
            if (q.slots) q.slowUntil = time + 2.5;
        }
        if (k === 2) {
            p.seen = time + 10;
            s.boosts.speed = time + 4;
            s.strength.speed = 1;
        }
    }
    if (id === 'cobra') {
        if (k === 0) {
            dash(p, Math.min(40, Math.max(0, dist(p, q) - 17)));
            if (dist(p, q) < 51) {
                hit(p, q, 23);
                if (q.slots && active(q)) {
                    st(q).poison = time + 5;
                    st(q).poisonBy = p;
                    st(q).poisonTick = time + 1;
                }
            }
        }
        if (k === 1) area(65, 12, 3);
        if (k === 2) {
            s.stealth = time + 8;
            s.boosts.speed = time + 5;
            s.strength.speed = 1;
        }
    }
    if (id === 'croc') {
        if (k === 0) {
            dash(p, Math.min(68, Math.max(0, dist(p, q) - 26)));
            if (dist(p, q) < 68) hit(p, q, 45)
        }
        if (k === 1 && dist(p, q) < 70) {
            hit(p, q, 52);
            if (q.slots) q.stunUntil = time + .7;
        }
        if (k === 2) {
            s.guard = time + 3;
            s.stealth = time + 5;
            dash(p, 55);
        }
    }
    if (id === 'mongoose') {
        if (k === 0) {
            dash(p, 80);
            s.guard = time + 1.5;
        }
        if (k === 1 && dist(p, q) < 63) {
            hit(p, q, q.slots && st(q).id === 'cobra' ? 43 : 27);
        }
        if (k === 2) {
            p.seen = time + 10;
            s.boosts.speed = time + 5;
            s.strength.speed = 1;
        }
    }
}

function affinity(s, f) {
    if (f.type === 'rival') {
        let b = A[f.species];
        if (A[s.id].cat === 'H') return 0;
        if (s.id === 'mongoose') return b.cat === 'V' ? 1 : 0;
        if (s.id === 'eagle' || s.id === 'cobra') return b.cat === 'E' || b.cat === 'V' ? 1 : .25;
        if (s.id === 'shark') return depth(f.x, f.y) > 0 ? 1 : 0;
        return b.cat === 'H' || b.cat === 'E' ? 1 : .6;
    }
    let a = A[s.id];
    if (a.food.includes(f.type)) return 1;
    if (a.cat === 'H' || P[f.type].speed === 0) return 0;
    if (s.id === 'shark' && P[f.type].hab !== 'water') return 0;
    if (s.id === 'cobra' || s.id === 'mongoose') return P[f.type].r <= 12 ? .6 : 0;
    return P[f.type].r <= 16 ? .6 : .25;
}

function foodNear(p) {
    let list = corpses.filter(f => !f.used && f.until > time).concat(prey.filter(f => !f.dead && P[f.type].speed === 0));
    return list.filter(f => dist(p, f) < 52 && affinity(st(p), f) > 0).sort((a, b) => dist(p, a) - dist(p, b))[0];
}

function eat(p) {
    if (!active(p) || p.change || p.feed || p.stunUntil > time) return;
    let f = foodNear(p);
    if (!f) {
        if (p === players[0]) tell('No hay alimento compatible cerca.');
        return;
    }
    p.feed = {
        f,
        end: time + (f.large ? 3 : f.type === 'rival' ? 2.5 : 1.5)
    };
    if (p === players[0]) tell('Alimentándote… evita recibir daño.');
}

function finishEat(p) {
    let f = p.feed.f,
        s = st(p),
        a = affinity(s, f);
    p.feed = null;
    if (!a || f.used || f.dead || f.until && f.until < time) return;
    if (f.until) f.used = true;
    else {
        f.dead = true;
        f.revive = time + 25;
    }
    let kind = f.boost || 'heal';
    let healing = kind === 'heal' ? .18 : .10;
    s.hp = Math.min(animal(p).hp, s.hp + animal(p).hp * healing * a);
    if (kind !== 'heal') {
        let live = Object.keys(s.boosts).filter(k => buff(s, k) && k !== kind);
        if (live.length >= 2) delete s.boosts[live.sort((a, b) => s.boosts[a] - s.boosts[b])[0]];
        s.boosts[kind] = time + 25;
        s.strength[kind] = a;
    }
    s.feeds = s.feeds.filter(t => time - t < 45);
    if (a >= .6) s.feeds.push(time);
    if ((s.feeds.length >= 3 || f.large && a >= .6) && time >= (s.frenzyReady || 0)) {
        s.frenzyUntil = time + 15;
        s.frenzyReady = time + 105;
        s.feeds = [];
        fx(p.x, p.y - 40, '¡FRENESÍ!', '#ffb46b');
    }
    if (p === players[0]) tell(`${boostNames[kind]} · afinidad ${Math.round(a*100)}% · salud recuperada`);
}

function change(p, i, quiet = false) {
    if (!Number.isInteger(i) || i < 0 || i > 3 || p.slots[i].dead || teams[p.team].out) return;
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
    let spot = nearestValid(A[p.slots[i].id].hab, p.x, p.y, 35);
    if (!spot) {
        if (!quiet) tell('Terreno incompatible. Acércate a una orilla o zona válida.');
        return;
    }
    p.change = {
        i,
        end: time + 5
    };
    if (p === players[0]) {
        target = null;
        locked = null;
        tell('Cambio iniciado. Cinco segundos sin recibir daño.');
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
    if (a.hab === 'land' && depth(p.x, p.y) === 1) speed *= .65;
    if (a.hab === 'air') {
        if (s.energy > 4) {
            if (!(p.airExpose > time)) p.airSafe = time + .12;
            s.energy = Math.max(0, s.energy - dt * 13);
        } else speed *= .7;
    }
    p.angle = Math.atan2(dy, dx);
    let d = speed * dt;
    let nx = p.x + dx * d,
        ny = p.y + dy * d;
    if (valid(a.hab, nx, ny)) {
        p.x = nx;
        p.y = ny;
    } else if (valid(a.hab, nx, p.y)) p.x = nx;
    else if (valid(a.hab, p.x, ny)) p.y = ny;
    else {
        for (let angle of [0.8, -.8, 1.5, -1.5]) {
            let xx = p.x + Math.cos(p.angle + angle) * d,
                yy = p.y + Math.sin(p.angle + angle) * d;
            if (valid(a.hab, xx, yy)) {
                p.x = xx;
                p.y = yy;
                break;
            }
        }
    }
}

function ai(p, dt) {
    if (p.change || p.feed) return;
    let s = st(p),
        a = animal(p);
    let opponents = players.filter(q => q.team !== p.team && active(q) && canHit(p, q)).sort((a, b) => dist(p, a) - dist(p, b));
    let enemy = opponents[0];
    let food = foodNear(p);
    if (food && (!enemy || dist(p, enemy) > 110) && affinity(s, food) >= .6) {
        eat(p);
        return;
    }
    if (s.hp < a.hp * .32 && (!enemy || dist(p, enemy) > 125) && time > p.switchAt) {
        let i = p.slots.findIndex((v, i) => i !== p.active && !v.dead && v.hp > A[v.id].hp * .65 && nearestValid(A[v.id].hab, p.x, p.y, 35));
        if (i >= 0) {
            change(p, i, true);
            if (p.change) return;
        }
    }
    if (enemy && dist(p, enemy) < 250) {
        let d = dist(p, enemy);
        if (s.hp < a.hp * .18 && d < 105) {
            move(p, p.x - enemy.x, p.y - enemy.y, dt, true);
            return;
        }
        if (d > a.r + 22) move(p, enemy.x - p.x, enemy.y - p.y, dt, d > 95 && d < 155);
        else if (time > p.aiAttack) {
            attack(p);
            p.aiAttack = time + rnd(.22, .6);
        }
        if (d < 85 && Math.random() < dt * .75) ability(p, Math.floor(rnd(0, 3)));
        return;
    }
    let foodList = corpses.filter(f => !f.used && f.until > time && affinity(s, f) >= .6).concat(prey.filter(f => !f.dead && P[f.type].speed === 0 && affinity(s, f) > 0));
    foodList.sort((a, b) => dist(p, a) - dist(p, b));
    let f = foodList.find(f => dist(p, f) < 180 && nearestValid(a.hab, f.x, f.y, 40));
    if (f && s.hp < a.hp * .92) {
        move(p, f.x - p.x, f.y - p.y, dt, false);
        return;
    }
    let hunt = prey.filter(q => canHit(p, q) && affinity(s, q) >= .6 && dist(p, q) < 180 && nearestValid(a.hab, q.x, q.y, 40)).sort((a, b) => dist(p, a) - dist(p, b))[0];
    if (hunt && (!enemy || dist(p, enemy) > 210)) {
        if (dist(p, hunt) < a.r + 28) attack(p);
        else move(p, hunt.x - p.x, hunt.y - p.y, dt, false);
        return;
    }
    if (!p.botGoal || dist(p, p.botGoal) < 30 || time > p.think) {
        let choices = zones.filter(z => nearestValid(a.hab, z.x, z.y, 90));
        let z = pick(choices.length ? choices : zones);
        if (Math.random() < .6 && a.hab !== 'water') z = zones[9];
        if (a.hab === 'water') z = pick(zones.filter(z => z.kind !== 'land'));
        p.botGoal = placeNear(a.hab, z, 70);
        p.think = time + rnd(5, 12);
    }
    move(p, p.botGoal.x - p.x, p.botGoal.y - p.y, dt, false);
}

function update(dt) {
    time += dt;
    if (time >= nextAlpha) {
        alphaCount++;
        let z = zones[9];
        prey.push(spawnPrey('buffalo', z, true));
        log('¡Gran cacería! Ungulado alfa en el centro');
        nextAlpha += 110;
    }
    for (let q of prey) {
        if (q.dead) {
            if (time >= q.revive && !q.large) {
                Object.assign(q, spawnPrey(q.type, q.z));
            }
            continue;
        }
        let a = P[q.type];
        if (!a.speed) continue;
        let hunter = players.filter(p => active(p) && animal(p).cat !== 'H' && affinity(st(p), q) > 0 && dist(p, q) < 65).sort((a, b) => dist(q, a) - dist(q, b))[0];
        if (q.large && hunter && dist(q, hunter) < 65 && q.attackAt < time) {
            neutralHit(q, hunter);
            q.attackAt = time + 2;
        }
        if (hunter) {
            q.angle = Math.atan2(q.y - hunter.y, q.x - hunter.x);
            q.turn = time + 1;
        } else if (q.turn < time) {
            q.angle = dist(q, q.z) > 100 ? Math.atan2(q.z.y - q.y, q.z.x - q.x) : rnd(0, TAU);
            q.turn = time + rnd(1, 3);
        }
        let speed = a.speed * (hunter ? 1 : .27),
            x = q.x + Math.cos(q.angle) * speed * dt,
            y = q.y + Math.sin(q.angle) * speed * dt;
        if (valid(a.hab, x, y) && dist({
                x,
                y
            }, q.z) < 165) {
            q.x = x;
            q.y = y
        } else {
            q.angle += 1.3;
            q.turn = time + .4;
        }
    }
    for (let p of players) {
        if (teams[p.team].out) continue;
        if (p.respawn) {
            if (time >= p.respawn && p.respawnChoice >= 0 && !p.slots[p.respawnChoice].dead) {
                p.active = p.respawnChoice;
                spawn(p);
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
            let dx = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0),
                dy = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
            if (joy.on && Math.hypot(joy.x, joy.y) > .18) {
                dx = joy.x;
                dy = joy.y;
            }
            if (dx || dy) {
                target = null;
                locked = null;
                let cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
                move(p, dx * cy - dy * sy, dx * sy + dy * cy, dt, keys.shift || sprintToggle);
            } else if (target) {
                let dest = locked && ((locked.slots && active(locked)) || (!locked.slots && !locked.dead)) ? locked : target;
                let distance = dist(p, dest);
                if (distance > (locked ? animal(p).r + 23 : 8)) move(p, dest.x - p.x, dest.y - p.y, dt, keys.shift || sprintToggle);
                else if (!locked) target = null;
            }
            if (keys[' '] || touchAttack) attack(p);
        } else ai(p, dt);
        if (finished) break;
    }
    corpses = corpses.filter(f => f.until > time && !f.used);
    particles = particles.filter(f => (f.t -= dt) > 0);
    checkWin();
}
const terrain = document.createElement('canvas');
terrain.width = W;
terrain.height = H;
const tc = terrain.getContext('2d');
let seed = 731;
const decor = [];

function sr() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
}

function circle(c, x, y, r, col, stroke = null, width = 1) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    if (col) {
        c.fillStyle = col;
        c.fill()
    }
    if (stroke) {
        c.lineWidth = width;
        c.strokeStyle = stroke;
        c.stroke()
    }
}

function ellipse(c, x, y, rx, ry, col) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fillStyle = col;
    c.fill()
}

function makeTerrain() {
    let g = tc.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#8ba85d');
    g.addColorStop(.45, '#73965c');
    g.addColorStop(1, '#b3a568');
    tc.fillStyle = g;
    tc.fillRect(0, 0, W, H);
    for (let i = 0; i < 420; i++) {
        let x = sr() * W,
            y = sr() * H,
            r = 12 + sr() * 65;
        ellipse(tc, x, y, r, r * .48, i % 2 ? '#ffffff08' : '#213f2610')
    }
    for (let e of rivers) {
        tc.lineCap = 'round';
        for (let [width, c] of [
                [100, '#b8b580'],
                [78, '#66b4b1'],
                [50, '#347f95']
            ]) {
            tc.beginPath();
            tc.moveTo(lake.x, lake.y);
            tc.lineTo(e.x, e.y);
            tc.strokeStyle = c;
            tc.lineWidth = width;
            tc.stroke();
        }
        for (let t of [.45, .94]) {
            let x = lake.x + (e.x - lake.x) * t,
                y = lake.y + (e.y - lake.y) * t;
            let dx = e.x - lake.x,
                dy = e.y - lake.y,
                L = Math.hypot(dx, dy);
            tc.beginPath();
            tc.moveTo(x - dy / L * 39, y + dx / L * 39);
            tc.lineTo(x + dy / L * 39, y - dx / L * 39);
            tc.strokeStyle = '#92c6b7';
            tc.lineWidth = t === .45 ? 42 : 30;
            tc.stroke();
        }
    }
    ellipse(tc, lake.x, lake.y, lake.rx + 12, lake.ry + 12, '#b8b580');
    ellipse(tc, lake.x, lake.y, lake.rx, lake.ry, '#65b1b2');
    ellipse(tc, lake.x, lake.y, lake.rx * .78, lake.ry * .78, '#337b96');
    for (let i = 0; i < 230; i++) {
        let x = sr() * W,
            y = sr() * H;
        if (depth(x, y)) {
            tc.strokeStyle = '#d5f7e229';
            tc.lineWidth = 1.5;
            tc.beginPath();
            tc.moveTo(x, y);
            tc.quadraticCurveTo(x + 12, y - 4, x + 23, y);
            tc.stroke();
        }
    }
    for (let i = 0; i < 640; i++) {
        let x = sr() * W,
            y = sr() * H;
        if (depth(x, y) || bases.some(b => dist(b, {
                x,
                y
            }) < 95) || zones.some(z => dist(z, {
                x,
                y
            }) < 35)) continue;
        let tree = (x < 530 && y > 300 && y < 950 || x > 980 && y < 800) && sr() < .45;
        if (tree) {
            let r = 10 + sr() * 15;
            decor.push({ kind: 'tree', x, y, r });
            ellipse(tc, x + 4, y + 9, r * 1.1, r * .48, '#23402645');
            tc.fillStyle = '#755b3b';
            tc.fillRect(x - 2, y - 2, 5, 13);
            circle(tc, x, y - 5, r, '#3b7047');
            circle(tc, x - 4, y - 10, r * .72, '#51864f');
            circle(tc, x - 7, y - 14, r * .35, '#84aa5e');
        } else if (sr() < .16) {
            let rw = 9 + sr() * 9;
            decor.push({ kind: 'rock', x, y, r: rw });
            ellipse(tc, x, y, rw, 5 + sr() * 6, '#838e73');
            ellipse(tc, x - 2, y - 3, 6, 3, '#b7bda0');
        } else {
            if (decor.length % 2) decor.push({ kind: 'grass', x, y, r: 1 });
            tc.strokeStyle = sr() < .5 ? '#4c783f66' : '#e5d38d88';
            tc.lineWidth = 1.6;
            tc.beginPath();
            tc.moveTo(x - 3, y + 4);
            tc.lineTo(x - 6, y - 3);
            tc.moveTo(x, y + 4);
            tc.lineTo(x, y - 7);
            tc.moveTo(x + 3, y + 4);
            tc.lineTo(x + 6, y - 4);
            tc.stroke();
        }
    }
    tc.strokeStyle = '#283e32';
    tc.lineWidth = 24;
    tc.strokeRect(0, 0, W, H);
}
makeTerrain();
function visible(q) {
    let p = players[0];
    if (q.team === 0 || !active(p) || p.seen > time || dist(q, p) < 120) return true;
    let s = st(q);
    return !(s.stealth > time || buff(s, 'stealth') || s.id === 'croc' && depth(q.x, q.y) > 0 || s.id === 'cobra' && depth(q.x, q.y) === 0) && dist(p, q) < 370;
}
// ===================== RENDER 3D (Three.js) =====================
// La simulación trabaja en un plano 2D (x, y). Aquí x → X, y → Z y la altura es Y.
const canvas = $('world'),
    mini = $('mini'),
    mc = mini.getContext('2d'),
    labelsLayer = $('labels');
const WATER = -1.2;
const cam = { yaw: 0, pitch: 0.84, dist: 440, tx: 750, ty: 600, h: 0, ready: false };
let renderer = null, scene, cam3, sun, hemi, terrainMesh, waterMesh, markerTarget, markerLock;
const views = new Map();
const tmpV = new THREE.Vector3();

// ---------- Relieve ----------
const EXT = 420, G = 8,
    GX0 = -EXT, GY0 = -EXT,
    GNX = Math.round((W + EXT * 2) / G) + 1,
    GNY = Math.round((H + EXT * 2) / G) + 1;
const heights = new Float32Array(GNX * GNY);

function smooth(a, b, v) {
    let t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
}

function shoreDist(x, y) {
    let v = Math.hypot((x - lake.x) / lake.rx, (y - lake.y) / lake.ry);
    let d = (v - 1) * 230;
    for (let e of rivers) d = Math.min(d, seg(x, y, lake, e).d - 39);
    return d;
}

function plateau(x, y) {
    let v = Math.hypot((x - 1235) / 255, (y - 430) / 235);
    return 1 - smooth(.86, 1, v);
}

function rawHeight(x, y) {
    // Montañas que cierran el valle
    let ox = Math.max(0, 18 - x, x - (W - 18)),
        oy = Math.max(0, 18 - y, y - (H - 18)),
        out = Math.hypot(ox, oy);
    let ridge = 6 * Math.sin(x * .031 + y * .017) + 5 * Math.cos(y * .027 - x * .011) + 3 * Math.sin((x - y) * .05);
    let mount = out > 0 ? Math.pow(out, 1.18) * .62 + ridge * smooth(0, 60, out) + 10 * smooth(0, 25, out) : 0;
    let d = depth(x, y);
    if (d > 0) {
        let w = -shoreDist(x, y);
        let bed = d === 1 ? WATER - Math.min(3, .6 + w * .15) : WATER - 3.4 - Math.min(11, Math.max(0, w - 10) * .22);
        return bed + mount;
    }
    let s = shoreDist(x, y),
        n = 4 + 2.4 * Math.sin(x * .013 + 1.3) + 2 * Math.cos(y * .017) + 1.4 * Math.sin((x + y) * .021) + .8 * Math.sin(x * .07) * Math.cos(y * .06);
    n += 9 * Math.exp(-(((x - 230) / 170) ** 2 + ((y - 640) / 210) ** 2));
    n += 5 * Math.exp(-(((x - 420) / 120) ** 2 + ((y - 1090) / 90) ** 2));
    n += 28 * plateau(x, y);
    return .3 + smooth(0, 75, s) * n + mount;
}

for (let j = 0; j < GNY; j++)
    for (let i = 0; i < GNX; i++) heights[j * GNX + i] = rawHeight(GX0 + i * G, GY0 + j * G);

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

// ---------- Utilidades de geometría ----------
const GEO = {
    sph: new THREE.IcosahedronGeometry(1, 1),
    sph0: new THREE.IcosahedronGeometry(1, 0),
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 7),
    cylT: new THREE.CylinderGeometry(.55, 1, 1, 7),
    cone: new THREE.ConeGeometry(1, 1, 7),
    cone4: new THREE.ConeGeometry(1, 1, 4),
    dode: new THREE.DodecahedronGeometry(1, 0)
};
const matCache = new Map();

function mat(col, opts = {}) {
    return new THREE.MeshLambertMaterial(Object.assign({ color: col, flatShading: true }, opts));
}

function part(parent, geo, col, pos, scale, rot) {
    let m = new THREE.Mesh(GEO[geo], mat(col));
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
        part(g, 'sph0', '#f6efd9', [x, y, z * k], s);
        part(g, 'sph0', '#141b16', [x + s * .55, y + s * .1, z * k], s * .55);
    }
}

// Cuadrúpedo genérico: mira hacia +X, patas con pivote en la cadera
function quad(g, o) {
    let L = o.len, BH = o.bh, BW = o.bw, LL = o.leg, by = LL + BH * .42;
    let rig = { legs: [], head: null, tail: null, body: null };
    rig.body = part(g, 'sph', o.col, [0, by, 0], [L / 2, BH / 2, BW / 2]);
    if (o.belly) part(g, 'sph', o.belly, [0, by - BH * .18, 0], [L * .42, BH * .34, BW * .4]);
    for (let [lx, lz] of [[L * .3, BW * .28], [L * .3, -BW * .28], [-L * .3, BW * .28], [-L * .3, -BW * .28]]) {
        let hip = pivot(g, [lx, LL + 1, lz]);
        part(hip, 'cylT', o.legCol || o.col, [0, -LL / 2, 0], [o.legW, LL + 2, o.legW]);
        if (o.hoof) part(hip, 'cyl', o.hoof, [0, -LL + .6, 0], [o.legW * .8, 1.4, o.legW * .8]);
        rig.legs.push(hip);
    }
    let head = pivot(g, [L / 2 + o.head * .35, by + (o.neck || 0), 0]);
    part(head, 'sph', o.headCol || o.col, [o.head * .3, 0, 0], [o.head * 1.05, o.head * .85, o.head * .85]);
    if (o.snout) part(head, 'sph', o.snout, [o.head * 1.05, -o.head * .22, 0], [o.head * .5, o.head * .4, o.head * .5]);
    eyes(head, o.head * .85, o.head * .3, o.head * .45, Math.max(1, o.head * .16));
    rig.head = head;
    if (o.tail) {
        let t = pivot(g, [-L / 2, by + BH * .15, 0]);
        part(t, 'cyl', o.tailCol || o.col, [-o.tail / 2, -o.tail * .2, 0], [1.1, o.tail, 1.1], [0, 0, 1.15]);
        rig.tail = t;
    }
    return rig;
}

function earPair(head, col, x, y, z, s) {
    for (let k of [-1, 1]) part(head, 'sph0', col, [x, y, z * k], [s * .5, s, s * .7]);
}

function buildModel(id) {
    let g = new THREE.Group(), rig = { kind: 'quad', legs: [] };
    let inner = new THREE.Group();
    g.add(inner);
    let q;
    switch (id) {
        case 'lion':
            q = quad(inner, { len: 34, bh: 15, bw: 14, leg: 11, legW: 2.6, col: '#d9a650', belly: '#ecc98a', head: 7.5, snout: '#f0d39a', tail: 17, neck: 5 });
            part(q.head, 'sph', '#8f5a27', [-1, 1, 0], [9, 11.5, 11.5]);
            part(q.head, 'sph', '#a8692d', [-3, 3, 0], [8, 9, 10]);
            part(q.head, 'sph', '#e2b462', [3, 0, 0], [6.8, 6, 6]);
            earPair(q.head, '#b47a34', 0, 7, 4.5, 3);
            part(q.tail, 'sph', '#7a4a20', [-16, -4, 0], 2.4);
            Object.assign(rig, q);
            break;
        case 'elephant':
            q = quad(inner, { len: 46, bh: 26, bw: 25, leg: 16, legW: 5.2, col: '#98a6ad', head: 11, tail: 10, neck: 8, legCol: '#8d9aa1' });
            for (let k of [-1, 1]) part(q.head, 'sph', '#8c99a0', [-1, 2, 11 * k], [3, 11, 9], [0, 0, 0]);
            let trunk = pivot(q.head, [10, -2, 0]);
            for (let i = 0; i < 5; i++) part(trunk, 'cyl', '#9aa8b0', [2 + i * 1.2, -3 - i * 4, 0], [2.9 - i * .35, 5, 2.9 - i * .35], [0, 0, .25 - i * .12]);
            for (let k of [-1, 1]) part(q.head, 'cone', '#f4ecd2', [10, -7, 4.5 * k], [1.4, 11, 1.4], [0, 0, -2.4]);
            rig.trunk = trunk;
            Object.assign(rig, q);
            break;
        case 'buffalo':
            q = quad(inner, { len: 38, bh: 19, bw: 17, leg: 12, legW: 3.2, col: '#4f4840', head: 8, snout: '#3a342e', tail: 12, neck: 2, hoof: '#221d19' });
            part(inner, 'sph', '#5c5449', [6, 12 + 13, 0], [12, 8, 9]);
            for (let k of [-1, 1]) {
                part(q.head, 'cyl', '#e3d6ac', [1, 6, 5 * k], [1.8, 9, 1.8], [k * 1.2, 0, 0]);
                part(q.head, 'cone', '#e3d6ac', [3, 9, 10 * k], [1.6, 6, 1.6], [0, 0, -.6]);
            }
            Object.assign(rig, q);
            break;
        case 'mongoose':
            q = quad(inner, { len: 30, bh: 9, bw: 8, leg: 5, legW: 1.6, col: '#b99a72', belly: '#d8c09c', head: 5, snout: '#cdb08a', tail: 20, neck: 2, tailCol: '#8b6d4b' });
            earPair(q.head, '#8b6d4b', 0, 4, 3, 1.8);
            Object.assign(rig, q);
            break;
        case 'antelope':
            q = quad(inner, { len: 26, bh: 12, bw: 9, leg: 14, legW: 1.6, col: '#c48b4c', belly: '#f2e2c4', head: 5, snout: '#e6cfa6', tail: 6, neck: 9 });
            for (let k of [-1, 1]) part(q.head, 'cone', '#3c2c1e', [-1, 9, 2 * k], [1, 13, 1], [k * .15, 0, .35]);
            earPair(q.head, '#c48b4c', -1, 4, 4, 2);
            Object.assign(rig, q);
            break;
        case 'deer':
            q = quad(inner, { len: 28, bh: 13, bw: 10, leg: 14, legW: 1.8, col: '#8e5f37', belly: '#d9bb94', head: 5.5, snout: '#5e3f25', tail: 5, neck: 9 });
            for (let k of [-1, 1]) {
                let a = pivot(q.head, [-1, 5, 2.5 * k]);
                part(a, 'cyl', '#e2d2b0', [0, 5, 2 * k], [.9, 11, .9], [k * .4, 0, 0]);
                part(a, 'cyl', '#e2d2b0', [2, 8, 3.5 * k], [.7, 6, .7], [k * .3, 0, -.8]);
                part(a, 'cyl', '#e2d2b0', [-1.5, 9, 4 * k], [.7, 5, .7], [k * .5, 0, .7]);
            }
            Object.assign(rig, q);
            break;
        case 'rabbit':
            q = quad(inner, { len: 14, bh: 10, bw: 9, leg: 3, legW: 1.8, col: '#a79b8c', belly: '#e9e1d5', head: 4.5, snout: '#ece4d8', tail: 0, neck: 3 });
            for (let k of [-1, 1]) part(q.head, 'sph', '#a79b8c', [-1, 8, 1.8 * k], [1.4, 5.5, 2]);
            part(inner, 'sph', '#f5f1ea', [-7.5, 7, 0], 2.4);
            Object.assign(rig, q);
            rig.hop = true;
            break;
        case 'rodent':
            q = quad(inner, { len: 12, bh: 6, bw: 6, leg: 2, legW: 1.1, col: '#8a7f73', belly: '#c9bfb2', head: 3.2, snout: '#d9a7a1', tail: 10, neck: 1, tailCol: '#c99a96' });
            earPair(q.head, '#c99a96', -.5, 3, 2, 1.6);
            Object.assign(rig, q);
            break;
        case 'shark': {
            rig.kind = 'swim';
            part(inner, 'sph', '#7f9fb6', [0, 0, 0], [24, 7.5, 9]);
            part(inner, 'sph', '#e8eef0', [2, -2.8, 0], [19, 4.4, 7]);
            part(inner, 'sph', '#8fb0c5', [17, .4, 0], [8, 5.5, 6.6]);
            part(inner, 'cone4', '#5f8199', [-1, 11, 0], [5.5, 13, 1.6], [0, 0, -.35]);
            for (let k of [-1, 1]) part(inner, 'cone4', '#6f8fa6', [4, -3, 9 * k], [4, 12, 1.2], [k * 1.3, 0, -.5]);
            let tail = pivot(inner, [-22, 0, 0]);
            part(tail, 'cone4', '#5f8199', [-5, 6, 0], [3.5, 14, 1.4], [0, 0, .7]);
            part(tail, 'cone4', '#5f8199', [-4, -4, 0], [3, 9, 1.2], [0, 0, 2.3]);
            eyes(inner, 21, 2, 4.6, 1.3);
            rig.tail = tail;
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
                part(f, 'sph', n > 1 ? '#b9d4dd' : '#d98b3d', [0, 0, 0], [8 * s, 4.5 * s, 2.6 * s]);
                part(f, 'cone4', n > 1 ? '#8fb3c2' : '#b86a2a', [-9 * s, 0, 0], [3.5 * s, 6 * s, 1 * s], [0, 0, Math.PI / 2]);
                rig.fishes.push(f);
            }
            break;
        }
        case 'croc': {
            rig.kind = 'quad';
            let by = 4.5;
            part(inner, 'sph', '#6c8a42', [0, by, 0], [19, 4.8, 9.5]);
            part(inner, 'sph', '#b3be82', [0, by - 2, 0], [16, 2.6, 8]);
            for (let x of [-12, -6, 0, 6, 12]) for (let k of [-1, 1]) part(inner, 'cone4', '#4d6630', [x, by + 4.2, 3.2 * k], [1.4, 2.6, 1.4]);
            let head = pivot(inner, [17, by + .5, 0]);
            part(head, 'box', '#6f8d45', [8, 0, 0], [20, 4.2, 7.5]);
            part(head, 'box', '#61803c', [8, -2.6, 0], [19, 1.8, 7]);
            for (let k of [-1, 1]) part(head, 'sph0', '#e9e0b8', [1, 3, 2.8 * k], 1.6);
            for (let i = 0; i < 5; i++) for (let k of [-1, 1]) part(head, 'cone4', '#f2ecd4', [4 + i * 3, -1.4, 3.6 * k], [.5, 1.4, .5], [Math.PI, 0, 0]);
            let tail = pivot(inner, [-18, by, 0]);
            part(tail, 'cone', '#5f7c3a', [-11, 0, 0], [4.8, 24, 3.2], [0, 0, Math.PI / 2]);
            for (let [lx, lz] of [[10, 9], [10, -9], [-9, 9], [-9, -9]]) {
                let hip = pivot(inner, [lx, by, lz]);
                part(hip, 'cyl', '#5d7a38', [0, -2.5, lz > 0 ? 1 : -1], [1.8, 5, 1.8], [lz > 0 ? .5 : -.5, 0, 0]);
                rig.legs.push(hip);
            }
            rig.head = head;
            rig.tail = tail;
            rig.jaw = head;
            break;
        }
        case 'cobra':
        case 'snake': {
            rig.kind = 'snake';
            let s = id === 'snake' ? .7 : 1,
                col = id === 'snake' ? '#7d6a3e' : '#7fa04e',
                light = id === 'snake' ? '#c2ad6c' : '#c2d27e';
            rig.segs = [];
            for (let i = 0; i < 9; i++) {
                let m = part(inner, 'sph', i % 2 ? col : '#6f8f42', [-i * 4.2 * s, 2.4 * s, 0], [3.2 * s * (1 - i * .06), 2.4 * s, 3.2 * s * (1 - i * .06)]);
                rig.segs.push(m);
            }
            let neck = pivot(inner, [3 * s, 2 * s, 0]);
            part(neck, 'cyl', col, [0, 7 * s, 0], [2.4 * s, 14 * s, 2.4 * s]);
            if (id === 'cobra') part(neck, 'sph', light, [-.5, 11, 0], [1.6, 7, 7]);
            let head = pivot(neck, [2 * s, 14 * s, 0]);
            part(head, 'sph', col, [1.5 * s, 0, 0], [4.2 * s, 2.4 * s, 3 * s]);
            eyes(head, 3.2 * s, 1.2 * s, 1.6 * s, .9 * s);
            part(head, 'cone4', '#c43b3b', [6 * s, -.5, 0], [.5, 3, .5], [0, 0, -Math.PI / 2]);
            rig.head = head;
            rig.neck = neck;
            break;
        }
        case 'lizard': {
            rig.kind = 'quad';
            part(inner, 'sph', '#7a9b46', [0, 2.2, 0], [8, 2.2, 3.4]);
            let head = pivot(inner, [8, 2.4, 0]);
            part(head, 'sph', '#86a84f', [2, 0, 0], [3.4, 1.8, 2.4]);
            eyes(head, 3, 1, 1.4, .8);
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
        case 'bird': {
            rig.kind = 'fly';
            let s = id === 'bird' ? .45 : 1,
                col = id === 'bird' ? '#5b7fb0' : '#7a4f2e',
                wcol = id === 'bird' ? '#3e5f8c' : '#5b3a22';
            part(inner, 'sph', col, [0, 0, 0], [12 * s, 6 * s, 6.5 * s]);
            part(inner, 'sph', id === 'bird' ? '#f0d36c' : '#f5efe0', [11 * s, 2 * s, 0], [5.5 * s, 5 * s, 5 * s]);
            part(inner, 'cone4', '#e6b13c', [17 * s, 1.2 * s, 0], [1.6 * s, 5 * s, 1.6 * s], [0, 0, -Math.PI / 2]);
            eyes(inner, 14 * s, 3.4 * s, 2.8 * s, 1 * s);
            part(inner, 'box', wcol, [-14 * s, 0, 0], [10 * s, 1.2 * s, 9 * s]);
            rig.wings = [];
            for (let k of [-1, 1]) {
                let w = pivot(inner, [1 * s, 1.5 * s, 4 * s * k]);
                part(w, 'box', wcol, [-1 * s, 0, 13 * s * k], [11 * s, 1.2 * s, 26 * s]);
                part(w, 'box', '#2e2116', [-5 * s, -.3, 22 * s * k], [6 * s, 1 * s, 10 * s]);
                w.userData.k = k;
                rig.wings.push(w);
            }
            for (let k of [-1, 1]) part(inner, 'cyl', '#e6b13c', [-2 * s, -6 * s, 2 * s * k], [1 * s, 5 * s, 1 * s]);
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
            part(inner, 'sph', '#4f8a3c', [0, 6, 0], [9, 7, 9]);
            part(inner, 'sph', '#6aa44a', [4, 9, 3], [6, 5, 6]);
            part(inner, 'sph', '#3f7633', [-4, 7, -3], [6, 5, 6]);
            for (let i = 0; i < 6; i++) part(inner, 'sph0', i % 2 ? '#f2d14e' : '#f08aa8', [rnd(-7, 7), rnd(9, 13), rnd(-7, 7)], 1.3);
            break;
        }
        case 'water': {
            rig.kind = 'static';
            let pool = new THREE.Mesh(new THREE.CircleGeometry(12, 14), new THREE.MeshPhongMaterial({ color: '#5fb4c8', shininess: 90, transparent: true, opacity: .9 }));
            pool.rotation.x = -Math.PI / 2;
            pool.position.y = .6;
            pool.receiveShadow = true;
            inner.add(pool);
            for (let i = 0; i < 8; i++) {
                let a = i / 8 * TAU;
                part(inner, 'dode', '#8e8a7c', [Math.cos(a) * 13, .8, Math.sin(a) * 13], [2.6, 1.8, 2.4]);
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
    scene = new THREE.Scene();
    let sky = new THREE.Color('#bcd3cf');
    scene.background = sky;
    scene.fog = new THREE.Fog(sky, 700, 1700);
    cam3 = new THREE.PerspectiveCamera(48, 1, 5, 4000);
    hemi = new THREE.HemisphereLight('#e9f4ff', '#5a6b3c', 1.25);
    scene.add(hemi);
    sun = new THREE.DirectionalLight('#fff1d6', 2.1);
    sun.castShadow = true;
    let mobile = Math.min(window.innerWidth, window.innerHeight) < 700;
    sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    let sc = sun.shadow.camera;
    sc.left = -420; sc.right = 420; sc.top = 420; sc.bottom = -420; sc.near = 10; sc.far = 1400;
    sun.shadow.bias = -.0006;
    sun.shadow.normalBias = .6;
    scene.add(sun, sun.target);
    buildTerrain();
    buildWater();
    buildDecor();
    buildZones();
    markerTarget = new THREE.Mesh(new THREE.RingGeometry(6, 9, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8, depthWrite: false }));
    markerTarget.rotation.x = -Math.PI / 2;
    markerLock = new THREE.Mesh(new THREE.RingGeometry(30, 34, 32), new THREE.MeshBasicMaterial({ color: '#fff5b5', transparent: true, opacity: .9, depthWrite: false }));
    markerLock.rotation.x = -Math.PI / 2;
    scene.add(markerTarget, markerLock);
}

function hexMix(a, b, t) {
    return new THREE.Color(a).lerp(new THREE.Color(b), clamp(t, 0, 1));
}

function buildTerrain() {
    let pos = new Float32Array(GNX * GNY * 3),
        col = new Float32Array(GNX * GNY * 3),
        c = new THREE.Color(),
        grassA = new THREE.Color('#86a85a'), grassB = new THREE.Color('#6d9450'), sav = new THREE.Color('#bcae6a'),
        sand = new THREE.Color('#d2c48c'), mud = new THREE.Color('#8f8a62'), deep = new THREE.Color('#40675f'),
        rock = new THREE.Color('#8a8070'), rockD = new THREE.Color('#6b6558'), snow = new THREE.Color('#eef2f3'), plat = new THREE.Color('#c2a66a'),
        pine = new THREE.Color('#556b45');
    for (let j = 0; j < GNY; j++)
        for (let i = 0; i < GNX; i++) {
            let k = j * GNX + i,
                x = GX0 + i * G,
                y = GY0 + j * G,
                h = heights[k];
            pos[k * 3] = x;
            pos[k * 3 + 1] = h;
            pos[k * 3 + 2] = y;
            let hx = heights[j * GNX + Math.min(GNX - 1, i + 1)] - heights[j * GNX + Math.max(0, i - 1)],
                hy = heights[Math.min(GNY - 1, j + 1) * GNX + i] - heights[Math.max(0, j - 1) * GNX + i],
                slope = Math.hypot(hx, hy) / (G * 2);
            let inside = x > 10 && x < W - 10 && y > 10 && y < H - 10;
            let n = .5 + .5 * Math.sin(x * .05 + Math.cos(y * .043) * 2) * Math.cos(y * .037);
            if (!inside && h > 8) {
                c.copy(pine).lerp(rock, smooth(20, 70, h)).lerp(rockD, slope > .9 ? .5 : 0).lerp(snow, smooth(150, 200, h));
            } else if (h < WATER + .2) {
                c.copy(mud).lerp(deep, smooth(WATER - 1, WATER - 9, h));
            } else {
                let s = shoreDist(x, y),
                    t = (x + y) / (W + H);
                c.copy(grassA).lerp(grassB, smooth(.25, .5, t) * (1 - smooth(.55, .8, t)));
                c.lerp(sav, smooth(.55, .85, t) * .85 + (x > 980 && y < 800 ? .45 : 0));
                c.lerp(grassB, x < 530 && y > 300 && y < 950 ? .55 : 0);
                c.offsetHSL(0, 0, (n - .5) * .06);
                c.lerp(plat, plateau(x, y) * .5);
                if (slope > .55) c.lerp(rock, smooth(.55, 1.1, slope));
                c.lerp(sand, 1 - smooth(4, 30, s));
            }
            col[k * 3] = c.r;
            col[k * 3 + 1] = c.g;
            col[k * 3 + 2] = c.b;
        }
    let idx = [];
    for (let j = 0; j < GNY - 1; j++)
        for (let i = 0; i < GNX - 1; i++) {
            let a = j * GNX + i, b = a + 1, d = a + GNX, e = d + 1;
            idx.push(a, d, b, b, d, e);
        }
    let geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    terrainMesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);
}

function buildWater() {
    let geo = new THREE.PlaneGeometry(W + 240, H + 240, 90, 72);
    geo.rotateX(-Math.PI / 2);
    geo.translate(W / 2, WATER, H / 2);
    waterMesh = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ color: '#2f8aa3', specular: '#5f8f9c', shininess: 30, transparent: true, opacity: .8, flatShading: true }));
    waterMesh.userData.base = Float32Array.from(geo.attributes.position.array);
    waterMesh.receiveShadow = true;
    scene.add(waterMesh);
}

function instanced(geo, material, list, setup) {
    let m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length)),
        o = new THREE.Object3D(),
        c = new THREE.Color();
    list.forEach((d, i) => {
        setup(d, o, c);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        m.setColorAt(i, c);
    });
    m.count = list.length;
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    return m;
}

function buildDecor() {
    let broad = [], acacia = [], rocks = [], grass = [], pines = [], reeds = [];
    for (let d of decor) {
        if (d.kind === 'tree') (d.x > 900 ? acacia : broad).push(d);
        else if (d.kind === 'rock') rocks.push(d);
        else grass.push(d);
    }
    let r2 = 9137;
    const rr = () => (r2 = (r2 * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 2600; i++) {
        let x = -EXT + rr() * (W + EXT * 2), y = -EXT + rr() * (H + EXT * 2);
        if (x > 5 && x < W - 5 && y > 5 && y < H - 5) {
            if (rr() < .22) grass.push({ x, y, r: 1 });
            continue;
        }
        let h = heightAt(x, y);
        if (h > 6 && h < 135) pines.push({ x, y, r: 10 + rr() * 14, h });
    }
    for (let i = 0; i < 2400; i++) {
        let x = rr() * W, y = rr() * H, s = shoreDist(x, y);
        if (s > -14 && s < 6 && !bases.some(b => dist(b, { x, y }) < 80)) reeds.push({ x, y });
    }
    let trunkMat = mat('#6e5236'), leafMat = mat('#ffffff'), rockMat = mat('#ffffff'), grassMat = mat('#ffffff');
    instanced(GEO.cylT, trunkMat, broad.concat(acacia), (d, o, c) => {
        let h = d.x > 900 ? 22 + d.r * .6 : 14 + d.r * .5;
        o.position.set(d.x, heightAt(d.x, d.y) + h / 2 - 1, d.y);
        o.scale.set(2 + d.r * .08, h, 2 + d.r * .08);
        o.rotation.set(0, 0, 0);
        c.set('#ffffff');
    });
    instanced(GEO.sph, leafMat, broad.flatMap(d => [0, 1, 2].map(k => Object.assign({ k }, d))), (d, o, c) => {
        let h = 14 + d.r * .5, s = d.r * (d.k ? .72 : 1.08);
        o.position.set(d.x + (d.k === 1 ? -d.r * .45 : d.k === 2 ? d.r * .4 : 0), heightAt(d.x, d.y) + h + d.r * .55 + (d.k ? d.r * .45 : 0), d.y + (d.k === 2 ? d.r * .35 : d.k === 1 ? -d.r * .3 : 0));
        o.scale.set(s, s * .9, s);
        o.rotation.set(d.x, d.y, 0);
        c.set(d.k === 0 ? '#3f7447' : d.k === 1 ? '#4f8a4f' : '#6a9d55');
    });
    instanced(GEO.cylT, leafMat, acacia, (d, o, c) => {
        let h = 22 + d.r * .6;
        o.position.set(d.x, heightAt(d.x, d.y) + h + 2, d.y);
        o.scale.set(d.r * 1.7, 6, d.r * 1.5);
        o.rotation.set(Math.PI, d.x, 0);
        c.set(d.r % 2 > 1 ? '#6f8f45' : '#7f9a4c');
    });
    instanced(GEO.dode, rockMat, rocks, (d, o, c) => {
        o.position.set(d.x, heightAt(d.x, d.y) + 1, d.y);
        o.scale.set(6 + d.r * .5, 3.5 + d.r * .25, 5 + d.r * .4);
        o.rotation.set(d.x * .1, d.y, 0);
        c.set(d.r > 6 ? '#9b9887' : '#85826f');
    });
    instanced(GEO.cone4, grassMat, grass, (d, o, c) => {
        o.position.set(d.x, heightAt(d.x, d.y) + 2.4, d.y);
        o.scale.set(2.4, 5.5 + (d.x % 3), 2.4);
        o.rotation.set(0, d.y, 0);
        c.set((d.x + d.y) % 7 > 3 ? '#5f8a3e' : '#c9b86c');
    });
    instanced(GEO.cone, leafMat, pines, (d, o, c) => {
        o.position.set(d.x, d.h + d.r * 1.3, d.y);
        o.scale.set(d.r * .75, d.r * 3, d.r * .75);
        o.rotation.set(0, d.x, 0);
        c.set(d.h > 90 ? '#4c6247' : '#36573c');
    });
    instanced(GEO.cyl, grassMat, reeds, (d, o, c) => {
        o.position.set(d.x, Math.max(WATER, heightAt(d.x, d.y)) + 4, d.y);
        o.scale.set(.6, 8 + (d.x * 7 % 5), .6);
        o.rotation.set((d.y % 1) * .3 - .15, 0, (d.x % 1) * .3 - .15);
        c.set('#7e9a4a');
    });
}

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
        groundRing(z.x, z.y, z.central ? 100 : 75, z.central ? '#ffd877' : '#f4dc84', z.central ? 2.2 : 1.4, z.central ? .9 : .65);
        z.lbl = makeLabel('zone', z.n);
    }
    bases.forEach((b, i) => {
        groundRing(b.x, b.y, 70, colors[i], 2.4, .95);
        let beam = new THREE.Mesh(new THREE.CylinderGeometry(54, 64, 160, 32, 1, true), new THREE.MeshBasicMaterial({ color: colors[i], transparent: true, opacity: .1, side: THREE.DoubleSide, depthWrite: false }));
        beam.position.set(b.x, surfaceAt(b.x, b.y) + 80, b.y);
        scene.add(beam);
        b.lbl = makeLabel('zone base', 'RESPAWN ' + teamNames[i].split(' ')[0], colors[i]);
    });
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
const view = { w: 1, h: 1 };
const fxPool = [];

// ---------- Vistas de entidades ----------
function ringMesh(r, w, col) {
    let m = new THREE.Mesh(new THREE.RingGeometry(r - w, r, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    return m;
}

function newView(obj, kind) {
    let v = { kind, obj, group: new THREE.Group(), model: null, species: null, lbl: null, y: null, ang: null, px: obj.x, py: obj.y, phase: Math.random() * 9, lunge: 0, lastAtk: 0, seen: true, rings: {} };
    scene.add(v.group);
    if (kind === 'player') {
        let ours = obj === players[0];
        v.rings.team = ringMesh(1, .22, ours ? '#ffe6a3' : colors[obj.team]);
        v.rings.frenzy = ringMesh(1, .1, '#ffb14f');
        v.rings.poison = ringMesh(1, .08, '#b6f766');
        v.rings.guard = ringMesh(1, .08, '#c7e9ff');
        v.rings.protect = ringMesh(1, .06, '#ffffff');
        for (let k in v.rings) v.group.add(v.rings[k]);
        v.lbl = makeLabel('unit' + (ours ? ' me' : ''), '');
        v.lbl.innerHTML = '<span class="n"></span><i class="hp"><b></b></i><em class="prog"></em>';
    } else if (kind === 'prey') {
        v.lbl = makeLabel('unit prey', '');
        v.lbl.innerHTML = '<span class="n"></span><i class="hp"><b></b></i>';
    } else if (kind === 'corpse') {
        let g = new THREE.Group();
        part(g, 'sph', '#b5533f', [0, 0, 0], [6, 4.2, 4.6]);
        part(g, 'sph', '#e08a6c', [1, 1.5, 0], [4.2, 2.6, 3.2]);
        part(g, 'cyl', '#f4ead2', [-6, 0, 0], [1.3, 8, 1.3], [0, 0, Math.PI / 2]);
        part(g, 'sph0', '#f4ead2', [-10, 0, 1.4], 1.8);
        part(g, 'sph0', '#f4ead2', [-10, 0, -1.4], 1.8);
        v.model = g;
        v.group.add(g);
        let r = ringMesh(14, 2, '#ffdfa0');
        r.position.y = -10;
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

function animate(v, speed, dt, t) {
    let rig = v.model.userData.rig, inner = v.model.userData.inner;
    v.phase += dt * (3 + speed * .11);
    let ph = v.phase, amp = clamp(speed / 70, 0, 1);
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
    if (v.lunge > 0) {
        v.lunge = Math.max(0, v.lunge - dt * 4);
        inner.position.x = Math.sin((1 - v.lunge) * Math.PI) * 9;
    } else inner.position.x = 0;
}

function setFlash(v, on, ghost) {
    let key = (on ? 1 : 0) + (ghost ? 2 : 0);
    if (v.flashKey === key) return;
    v.flashKey = key;
    for (let m of v.model.userData.mats) {
        m.emissive?.set(on ? '#ff7055' : '#000000');
        m.transparent = !!ghost;
        m.opacity = ghost ? .45 : 1;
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
    if (hab === 'amph' && depth(x, y) > 0) return WATER - 3.5;
    return heightAt(x, y);
}

function updatePlayerView(v, p, dt, t, focus) {
    let s = st(p), a = animal(p), on = active(p) && visible(p);
    v.group.visible = on;
    if (!on) {
        v.lbl.style.display = 'none';
        v.px = p.x; v.py = p.y; v.y = null;
        return;
    }
    if (v.species !== s.id) {
        setModel(v, s.id, a.r / 20);
        v.flashKey = -1;
        v.y = null;
    }
    let moved = Math.hypot(p.x - v.px, p.y - v.py), speed = dt > 0 ? moved / dt : 0;
    v.px = p.x; v.py = p.y;
    let flying = a.hab === 'air' && p.airSafe > time;
    let ty = entityY(p.x, p.y, a.hab, flying, s.id);
    v.y = v.y === null ? ty : v.y + (ty - v.y) * Math.min(1, dt * 8);
    v.group.position.set(p.x, v.y, p.y);
    v.ang = v.ang === null ? -p.angle : angLerp(v.ang, -p.angle, Math.min(1, dt * 12));
    v.model.rotation.y = v.ang;
    if (p.attackAt !== v.lastAtk) {
        if (p.attackAt > time) v.lunge = 1;
        v.lastAtk = p.attackAt;
    }
    animate(v, speed, dt, t);
    let ghost = (s.stealth > time || buff(s, 'stealth')) && p.team === 0;
    setFlash(v, p.flash > time, ghost);
    // Anillos de estado a ras de suelo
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
    set(v.rings.guard, s.guard > time || buff(s, 'guard'), R + 10);
    // Etiqueta
    let ours = p === players[0];
    let name = ours ? 'TÚ' : p.team === 0 ? `Aliado ${p.index}` : a.n;
    if (v.lblName !== name) {
        v.lbl.querySelector('.n').textContent = name;
        v.lbl.style.color = ours ? '#fff5b4' : p.team === 0 ? '#e2ffdf' : colors[p.team];
        v.lblName = name;
    }
    let hpW = Math.round(100 * s.hp / a.hp);
    if (v.hpW !== hpW) {
        let b = v.lbl.querySelector('.hp b');
        b.style.width = hpW + '%';
        b.style.background = colors[p.team];
        v.hpW = hpW;
    }
    let prog = '';
    if (p.change || p.feed) {
        let x = p.change || p.feed, total = p.change ? 5 : x.f.large ? 3 : x.f.type === 'rival' ? 2.5 : 1.5;
        prog = (p.change ? 'CAMBIO ' : 'COMIENDO ') + Math.round(100 * clamp(1 - (x.end - time) / total, 0, 1)) + '%';
    }
    if (v.prog !== prog) {
        v.lbl.querySelector('.prog').textContent = prog;
        v.prog = prog;
    }
    place(v.lbl, p.x, v.y + (a.r * 1.7 + 14) * (s.id === 'elephant' ? 1.25 : 1) + (s.id === 'cobra' ? 10 : 0), p.y, 650);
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
    v.px = q.x; v.py = q.y;
    let ty = entityY(q.x, q.y, a.hab, false, q.type);
    v.y = v.y === null ? ty : v.y + (ty - v.y) * Math.min(1, dt * 8);
    v.group.position.set(q.x, v.y, q.y);
    v.ang = v.ang === null ? -q.angle : angLerp(v.ang, -q.angle, Math.min(1, dt * 8));
    v.model.rotation.y = v.ang;
    animate(v, a.speed ? speed : 0, dt, t);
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
        v.lbl.querySelector('.hp b').style.width = hpW + '%';
        v.hpW = hpW;
    }
    place(v.lbl, q.x, v.y + a.r * 1.6 + 12, q.y, 600);
}

function updateCorpseView(v, f, t) {
    let y = surfaceAt(f.x, f.y) + 10 + Math.sin(t * 2.4 + f.x) * 1.5;
    v.group.position.set(f.x, y, f.y);
    v.model.rotation.y = t * 1.5;
    v.ring.position.y = surfaceAt(f.x, f.y) - y + 1.3;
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
    sun.position.set(cam.tx + 260, cam.h + 520, cam.ty - 180);
    sun.target.position.set(cam.tx, cam.h, cam.ty);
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
        updatePlayerView(v, q, dt, now, follow);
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
    // Agua animada
    let wp = waterMesh.geometry.attributes.position, base = waterMesh.userData.base;
    for (let i = 0; i < wp.count; i++) {
        let x = base[i * 3], z = base[i * 3 + 2];
        wp.array[i * 3 + 1] = WATER + Math.sin(x * .045 + now * 1.6) * .45 + Math.cos(z * .05 + now * 1.2) * .4;
    }
    wp.needsUpdate = true;
    waterMesh.geometry.computeVertexNormals();
    // Marcadores de objetivo
    let lockOk = locked && ((locked.slots && active(locked)) || (!locked.slots && !locked.dead));
    markerLock.visible = !!lockOk;
    if (lockOk) {
        markerLock.position.set(locked.x, surfaceAt(locked.x, locked.y) + 1.6, locked.y);
        markerLock.rotation.z = now;
    }
    markerTarget.visible = !!(target && !target.slots && target.type === undefined && active(p));
    if (markerTarget.visible) markerTarget.position.set(target.x, surfaceAt(target.x, target.y) + 1.5, target.y);
    // Etiquetas de zonas y bases
    for (let z of zones) place(z.lbl, z.x, surfaceAt(z.x, z.y) + 30, z.y, 520);
    for (let b of bases) place(b.lbl, b.x, surfaceAt(b.x, b.y) + 60, b.y, 700);
    // Números flotantes
    while (fxPool.length < particles.length) fxPool.push(makeLabel('fx', ''));
    fxPool.forEach((el, i) => {
        let f = particles[i];
        if (!f) {
            el.style.display = 'none';
            return;
        }
        if (el.dataset.t !== f.text) {
            el.textContent = f.text;
            el.dataset.t = f.text;
        }
        el.style.color = f.col;
        el.style.opacity = Math.min(1, f.t * 2);
        place(el, f.x, surfaceAt(f.x, f.y) + 30 + (1 - f.t) * 26, f.y, 650);
    });
    renderer.render(scene, cam3);
    drawMini(p);
}

function drawMini(p) {
    mc.clearRect(0, 0, 150, 120);
    mc.drawImage(terrain, 0, 0, 150, 120);
    for (let z of zones) circle(mc, z.x / W * 150, z.y / H * 120, z.central ? 3.5 : 1.9, '#ffe59c');
    for (let i = 0; i < 3; i++) circle(mc, bases[i].x / W * 150, bases[i].y / H * 120, 4, null, colors[i], 1.5);
    for (let q of players)
        if (active(q) && visible(q)) circle(mc, q.x / W * 150, q.y / H * 120, q === p ? 3.5 : 2, colors[q.team], q === p ? '#fff' : null, 1);
    // Cono de visión de la cámara
    let cx = cam.tx / W * 150, cy = cam.ty / H * 120, a = cam.yaw - Math.PI / 2, s = cam.dist / W * 150 * .9;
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

// ---------- Entrada: punto del mundo bajo el puntero ----------
function rayGround(e) {
    let r = canvas.getBoundingClientRect(),
        nx = (e.clientX - r.left) / r.width * 2 - 1,
        ny = -((e.clientY - r.top) / r.height * 2 - 1);
    let o = cam3.position.clone(),
        d = new THREE.Vector3(nx, ny, .5).unproject(cam3).sub(o).normalize();
    let prev = o.clone(), step = 6;
    for (let s = 0; s < 4000; s += step) {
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

function fmt(t) {
    let n = Math.max(0, Math.ceil(t));
    return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;
}

function hud() {
    if (!players.length) return;
    let p = players[0],
        s = st(p),
        a = animal(p),
        isActive = active(p);
    $('scores').innerHTML = teams.map((t, i) => `<div class="score" style="border-top:3px solid ${colors[i]}"><strong style="color:${colors[i]}">${teamNames[i]} ${t.kills}/12</strong><small>${t.out?'ELIMINADO':`${t.lost}/8 pérdidas`}</small></div>`).join('') + `<div class="clock">${fmt(600-time)}</div>`;
    $('vitals').innerHTML = `<b>${a.icon} ${a.n}</b> <span class="small">${Math.ceil(s.hp)}/${a.hp} HP</span><div class="bar"><i style="width:${100*s.hp/a.hp}%"></i></div><div class="bar energy"><i style="width:${s.energy}%"></i></div><div class="small">${s.frenzyUntil>time?'🔥 Frenesí · '+Math.ceil(s.frenzyUntil-time)+' s ':''}${Object.keys(s.boosts).filter(k=>buff(s,k)).map(k=>boostNames[k]+' '+Math.ceil(s.boosts[k]-time)+' s').join(' · ')||'Sin boost'}</div>`;
    $('team').innerHTML = '<b>Tu equipo</b>' + players.filter(q => q.team === 0).map(q => `<div class="teamline">${q===p?'Tú':`Aliado ${q.index}`} · <span style="color:${aliveCount(q)===1?'#ff8b76':'#9ddb9a'}">${'♥ '.repeat(aliveCount(q))}</span><span class="small">${'· '.repeat(4-aliveCount(q))}</span>${aliveCount(q)===1?' ¡CRÍTICO!':''}</div>`).join('');
    let slots = $('slots');
    if (slots.children.length !== 4) {
        slots.innerHTML = '';
        for (let i = 0; i < 4; i++) {
            let b = document.createElement('button');
            b.onclick = () => change(players[0], i);
            slots.append(b);
        }
    }
    p.slots.forEach((v, i) => {
        let b = slots.children[i],
            a = A[v.id];
        b.className = 'slot' + (i === p.active ? ' active' : '') + (v.dead ? ' dead' : '');
        b.disabled = v.dead || teams[0].out || finished;
        b.innerHTML = `<b>${a.icon}</b>${i+1} · ${a.n}<br>${v.dead?'Perdido':p.respawn&&p.respawnChoice===i?'Reaparecer':Math.ceil(v.hp/a.hp*100)+'%'}`;
    });
    $('hint').textContent = teams[0].out ? 'Equipo eliminado · modo espectador' : p.respawn ? `Respawn en ${Math.max(0,Math.ceil(p.respawn-time))} s · elige animal` : p.change ? `Cambio: ${Math.max(0,Math.ceil(p.change.end-time))} s` : p.feed ? 'Alimentación en curso' : `DELTA DE LOS COLOSOS · ${zones.slice().sort((a,b)=>dist(p,a)-dist(p,b))[0].n}`;
    $('feed').innerHTML = events.filter(e => time - e.t < 13).slice(0, 3).map(e => e.s).join('<br>');
    $('status').textContent = noticeUntil > time ? notice : p.respawn ? 'Elige otro animal en tu cadena.' : foodNear(p) && isActive ? 'Alimento compatible cerca · pulsa E / Comer.' : ' ';
    for (let i = 0; i < 3; i++) {
        $('a' + (i + 1)).innerHTML = `<b>${a.skills[i]}</b>${s.cd[i]>time?Math.ceil(s.cd[i]-time)+' s':['Q','F','R'][i]}`;
        $('a' + (i + 1)).disabled = !isActive || finished || paused || s.cd[i] > time;
    }
    for (let id of ['atk', 'eat', 'sprint']) $(id).disabled = !isActive || finished || paused;
    $('sprint').textContent = sprintToggle ? 'Sprint activado' : 'Sprint / Shift';
    touchHud();
}

function loop(t) {
    let dt = last ? Math.min(.045, (t - last) / 1000) : 0;
    last = t;
    if (running && !paused && !finished) {
        update(dt);
        if (time - lastHUD > .15) {
            hud();
            lastHUD = time;
        }
    }
    if (running) draw();
    requestAnimationFrame(loop);
}

function toMenu() {
    if (document.body.classList.contains('fs')) setFull(false);
    running = false;
    paused = false;
    finished = false;
    keys = {};
    $('game').classList.add('hidden');
    $('setup').classList.remove('hidden');
    $('pause').classList.add('hidden');
    $('menu').classList.add('hidden');
    selection();
}

function pause() {
    if (!running || finished) return;
    paused = !paused;
    keys = {};
    $('pause').textContent = paused ? 'Continuar' : 'Pausa';
    if (paused) {
        $('overlayContent').innerHTML = '<h2>Pausa</h2><p>La partida está detenida.</p><button class="primary" id="resume">Continuar</button>';
        $('overlay').classList.remove('hidden');
        $('resume').onclick = pause;
    } else {
        $('overlay').classList.add('hidden');
        canvas.focus({
            preventScroll: true
        });
    }
    hud();
}

function actionable() {
    return running && !paused && !finished && players.length && active(players[0]);
}

function command(fn) {
    if (actionable()) {
        fn(players[0]);
        hud();
    }
}
$('start').onclick = init;
$('pause').onclick = pause;
$('menu').onclick = toMenu;
$('atk').onclick = () => command(attack);
$('a1').onclick = () => command(p => ability(p, 0));
$('a2').onclick = () => command(p => ability(p, 1));
$('a3').onclick = () => command(p => ability(p, 2));
$('eat').onclick = () => command(eat);
$('sprint').onclick = () => {
    sprintToggle = !sprintToggle;
    hud();
};
// ---------- Puntero ----------
// Ratón: clic izquierdo mueve / fija objetivo; botón derecho arrastrando gira la cámara; rueda = zoom.
// Táctil: toque corto mueve / fija objetivo; deslizar un dedo gira la cámara; pellizcar = zoom.
let drag = null;
const touches = new Map();
let pinch = null;

function tapAt(e) {
    if (!actionable()) return;
    let candidates = players.filter(q => q.team !== 0 && active(q) && visible(q)).concat(prey.filter(q => !q.dead && P[q.type].speed > 0));
    locked = pickEntity(e, candidates);
    let pt = locked ? null : rayGround(e);
    target = locked || pt;
}
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
    if (!running || !renderer) return;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture?.(e.pointerId);
    if (e.pointerType === 'touch') {
        touches.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: performance.now(), moved: false, yaw: cam.yaw, pitch: cam.pitch });
        if (touches.size === 2) {
            let [t1, t2] = [...touches.values()];
            pinch = { d: Math.hypot(t1.x - t2.x, t1.y - t2.y) || 1, dist: cam.dist };
            for (let t of touches.values()) t.moved = true;
        }
        return;
    }
    if (e.button === 2 || e.button === 1) {
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch };
        return;
    }
    tapAt(e);
    pointer = e.pointerId;
});
canvas.addEventListener('pointermove', e => {
    let t = touches.get(e.pointerId);
    if (t) {
        t.x = e.clientX;
        t.y = e.clientY;
        if (pinch && touches.size >= 2) {
            let [t1, t2] = [...touches.values()];
            cam.dist = clamp(pinch.dist * pinch.d / (Math.hypot(t1.x - t2.x, t1.y - t2.y) || 1), 180, 900);
            return;
        }
        if (!t.moved && Math.hypot(t.x - t.x0, t.y - t.y0) > 12) {
            t.moved = true;
            t.x0 = t.x;
            t.y0 = t.y;
            t.yaw = cam.yaw;
            t.pitch = cam.pitch;
        }
        if (t.moved) {
            cam.yaw = t.yaw - (t.x - t.x0) * .007;
            cam.pitch = clamp(t.pitch + (t.y - t.y0) * .004, .45, 1.35);
        }
        return;
    }
    if (drag && drag.id === e.pointerId) {
        cam.yaw = drag.yaw - (e.clientX - drag.x) * .006;
        cam.pitch = clamp(drag.pitch + (e.clientY - drag.y) * .004, .45, 1.35);
        return;
    }
    if (pointer === e.pointerId && actionable() && !locked) {
        let pt = rayGround(e);
        if (pt) target = pt;
    }
});
const endPointer = e => {
    let t = touches.get(e.pointerId);
    if (t) {
        if (e.type === 'pointerup' && !t.moved && touches.size === 1 && performance.now() - t.t0 < 450) tapAt(e);
        touches.delete(e.pointerId);
        if (touches.size < 2) pinch = null;
        return;
    }
    if (drag && drag.id === e.pointerId) drag = null;
    if (pointer === e.pointerId) pointer = null;
};
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('wheel', e => {
    e.preventDefault();
    cam.dist = clamp(cam.dist * (e.deltaY > 0 ? 1.1 : .9), 180, 900);
}, { passive: false });

// ---------- Mandos táctiles (iPad / móvil) ----------
let joy = { on: false, id: null, x: 0, y: 0 },
    touchAttack = false;
const stick = $('stick'), knob = stick.querySelector('.knob');

function joyMove(e) {
    let r = stick.getBoundingClientRect(),
        R = r.width / 2,
        dx = e.clientX - (r.left + R),
        dy = e.clientY - (r.top + R),
        d = Math.hypot(dx, dy),
        k = d > R ? R / d : 1;
    joy.x = dx * k / R;
    joy.y = dy * k / R;
    knob.style.transform = `translate(${joy.x * R * .62}px,${joy.y * R * .62}px)`;
}

function joyEnd() {
    joy.on = false;
    joy.id = null;
    joy.x = joy.y = 0;
    knob.style.transform = '';
    stick.classList.remove('on');
}
stick.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (joy.on) return;
    joy.on = true;
    joy.id = e.pointerId;
    stick.setPointerCapture?.(e.pointerId);
    stick.classList.add('on');
    target = null;
    locked = null;
    joyMove(e);
});
stick.addEventListener('pointermove', e => {
    if (joy.on && e.pointerId === joy.id) joyMove(e);
});
stick.addEventListener('pointerup', e => e.pointerId === joy.id && joyEnd());
stick.addEventListener('pointercancel', e => e.pointerId === joy.id && joyEnd());

function press(id, fn) {
    $(id).addEventListener('pointerdown', e => {
        e.preventDefault();
        fn();
    });
}
press('tAtk', () => {
    touchAttack = true;
    command(attack);
});
for (let ev of ['pointerup', 'pointercancel', 'pointerleave']) $('tAtk').addEventListener(ev, () => touchAttack = false);
press('tQ', () => command(p => ability(p, 0)));
press('tF', () => command(p => ability(p, 1)));
press('tR', () => command(p => ability(p, 2)));
press('tE', () => command(eat));
press('tSpr', () => {
    sprintToggle = !sprintToggle;
    hud();
});
for (let i = 0; i < 4; i++) press('ts' + i, () => {
    if (running && !paused && !finished && players.length) {
        change(players[0], i);
        hud();
    }
});
window.addEventListener('blur', () => {
    joyEnd();
    touchAttack = false;
});
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        joyEnd();
        touchAttack = false;
    }
});

const touchCache = {};

function setHTML(id, html) {
    if (touchCache[id] !== html) {
        $(id).innerHTML = html;
        touchCache[id] = html;
    }
}

function touchHud() {
    if (!document.body.classList.contains('touch') || !players.length) return;
    let p = players[0], s = st(p), a = animal(p), ok = active(p) && !finished && !paused;
    ['tQ', 'tF', 'tR'].forEach((id, i) => {
        let cd = s.cd[i] > time;
        setHTML(id, `<b>${a.skills[i]}</b>${cd ? `<i>${Math.ceil(s.cd[i] - time)} s</i>` : ''}`);
        $(id).disabled = !ok || cd;
    });
    $('tAtk').disabled = !ok;
    $('tE').disabled = !ok;
    $('tE').classList.toggle('ready', !!(ok && foodNear(p)));
    $('tSpr').classList.toggle('on', sprintToggle);
    for (let i = 0; i < 4; i++) {
        let v = p.slots[i], b = $('ts' + i), sa = A[v.id];
        setHTML('ts' + i, `${sa.icon}<small>${v.dead ? '✖' : p.respawn && p.respawnChoice === i ? 'Elegido' : Math.ceil(v.hp / sa.hp * 100) + '%'}</small>`);
        b.classList.toggle('active', i === p.active);
        b.classList.toggle('dead', v.dead);
        b.disabled = v.dead || teams[0].out || finished;
    }
    let boosts = (s.frenzyUntil > time ? '🔥 Frenesí ' + Math.ceil(s.frenzyUntil - time) + ' s · ' : '') + (Object.keys(s.boosts).filter(k => buff(s, k)).map(k => boostNames[k] + ' ' + Math.ceil(s.boosts[k] - time) + ' s').join(' · ') || '');
    setHTML('tVit', `<b>${a.icon} ${a.n}</b> <span>${Math.ceil(s.hp)}/${a.hp}</span><div class="bar"><i style="width:${100 * s.hp / a.hp}%"></i></div><div class="bar energy"><i style="width:${s.energy}%"></i></div>${boosts ? `<div class="bst">${boosts}</div>` : ''}`);
    setHTML('tScore', teams.map((t, i) => `<span style="color:${colors[i]}">${teamNames[i].split(' ')[0]} ${t.kills}${t.out ? ' ✖' : ''}</span>`).join('') + `<b>${fmt(600 - time)}</b>`);
}

function setTouch(on) {
    document.body.classList.toggle('touch', on);
    $('touchToggle').textContent = on ? '🎮 Táctil' : '⌨️ Teclado';
    $('touchToggle').setAttribute('aria-pressed', on);
    for (let k in touchCache) delete touchCache[k];
    hud();
}
$('touchToggle').onclick = () => setTouch(!document.body.classList.contains('touch'));
setTouch(matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1);

// Pantalla completa (con modo alternativo si el navegador no la permite)
function setFull(on) {
    document.body.classList.toggle('fs', on);
    $('fsBtn').textContent = on ? '✕' : '⛶';
    let d = document, el = d.documentElement;
    try {
        if (on && !(d.fullscreenElement || d.webkitFullscreenElement)) (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el)?.catch?.(() => {});
        if (!on && (d.fullscreenElement || d.webkitFullscreenElement)) (d.exitFullscreen || d.webkitExitFullscreen)?.call(d)?.catch?.(() => {});
    } catch (err) {}
    setTimeout(resize, 120);
}
$('fsBtn').onclick = () => setFull(!document.body.classList.contains('fs'));
for (let ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => {
    if (!(document.fullscreenElement || document.webkitFullscreenElement) && document.body.classList.contains('fs')) {
        document.body.classList.remove('fs');
        $('fsBtn').textContent = '⛶';
        setTimeout(resize, 120);
    }
});
$('camL').onclick = () => cam.yaw -= Math.PI / 4;
$('camR').onclick = () => cam.yaw += Math.PI / 4;
$('camIn').onclick = () => cam.dist = clamp(cam.dist * .82, 180, 900);
$('camOut').onclick = () => cam.dist = clamp(cam.dist * 1.2, 180, 900);
$('camReset').onclick = () => {
    cam.yaw = 0;
    cam.pitch = .84;
    cam.dist = 440;
};


window.addEventListener('keydown', e => {
    if (!running || paused || finished || e.repeat) return;
    let k = e.key.toLowerCase();
    if (k === 'z') cam.yaw -= Math.PI / 4;
    if (k === 'x') cam.yaw += Math.PI / 4;
    if (k === 'c') cam.dist = cam.dist > 400 ? 300 : cam.dist > 250 ? 620 : 470;
});


window.addEventListener('keydown', e => {
    if (!running) return;
    let k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (k === 'escape') {
        if (!e.repeat) pause();
        return;
    }
    if (paused || finished) return;
    keys[k] = true;
    if (e.repeat) return;
    if (['1', '2', '3', '4'].includes(k)) change(players[0], Number(k) - 1);
    if (!actionable()) return;
    if (k === ' ') attack(players[0]);
    if (k === 'q') ability(players[0], 0);
    if (k === 'f') ability(players[0], 1);
    if (k === 'r') ability(players[0], 2);
    if (k === 'e') eat(players[0]);
});
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
window.addEventListener('blur', () => keys = {});
document.addEventListener('visibilitychange', () => {
    if (document.hidden && running && !paused && !finished) pause();
});
setup3D();
if (!renderer) $('selectionMsg').textContent = 'Tu navegador no soporta WebGL: el modo 3D no puede iniciarse.';
selection();
requestAnimationFrame(loop);
