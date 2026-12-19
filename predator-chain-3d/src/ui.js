// ===================== INTERFAZ, ENTRADA Y BUCLE =====================
function fmt(t) {
    let n = Math.max(0, Math.floor(t));
    return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}

function skillLabel(id) {
    let s = SK[id];
    return `${KINDS[s.kind].icon} ${s.n}`;
}

function selection() {
    $('cards').innerHTML = '';
    for (let [id, a] of Object.entries(A)) {
        let b = document.createElement('button');
        b.className = 'animal' + (selected.includes(id) ? ' on' : '');
        b.innerHTML = `<span class="cost">${a.cost} PT</span><span class="emoji">${a.icon}</span><b>${a.n}</b><small>${a.role}<br>Salud ${a.hp} · Daño ${a.dmg}</small><span class="sks">${a.skills.map(k => `<span title="${SK[k].d}"><i>${KINDS[SK[k].kind].icon}</i>${SK[k].n}</span>`).join('')}</span>`;
        b.setAttribute('aria-pressed', selected.includes(id));
        b.onclick = () => {
            if (selected.includes(id)) selected = selected.filter(x => x !== id);
            else if (selected.length < 4 && selected.reduce((s, x) => s + A[x].cost, 0) + a.cost <= BUDGET) selected.push(id);
            else {
                $('selectionMsg').textContent = 'Quita otro animal o reduce los puntos.';
                return;
            }
            selection();
        };
        $('cards').append(b);
    }
    let cost = selected.reduce((s, x) => s + A[x].cost, 0);
    $('budget').textContent = `${selected.length}/4 animales · ${cost}/${BUDGET} puntos`;
    $('selectionMsg').textContent = selected.length === 4 ? 'El primero será tu animal inicial.' : 'Selecciona exactamente cuatro especies.';
    $('start').disabled = selected.length !== 4 || cost > BUDGET || !renderer;
}

function hpBarColor(s) {
    return s.poison > time ? '#b56cff' : '#79d684';
}

function hud() {
    if (!players.length) return;
    let p = players[0], s = st(p), a = animal(p), isActive = active(p);
    $('scores').innerHTML = teams.map((t, i) => `<div class="score" style="border-top:3px solid ${colors[i]}"><strong style="color:${colors[i]}">${teamNames[i]} ${t.kills}/${WIN_KILLS}</strong><small>${t.out ? 'ELIMINADO' : `${t.lost}/${MAX_LOSSES} pérdidas`}</small></div>`).join('') + `<div class="clock">${fmt(time)}</div>`;
    let boosts = `${s.frenzyUntil > time ? '🔥 Frenesí · ' + Math.ceil(s.frenzyUntil - time) + ' s ' : ''}${s.poison > time ? '☠️ Envenenado · ' : ''}${Object.keys(s.boosts).filter(k => buff(s, k)).map(k => boostNames[k] + ' ' + Math.ceil(s.boosts[k] - time) + ' s').join(' · ')}`;
    $('vitals').innerHTML = `<b>${a.icon} ${a.n}</b> <span class="small">${Math.ceil(s.hp)}/${a.hp} HP</span><div class="bar"><i style="width:${100 * s.hp / a.hp}%;background:${hpBarColor(s)}"></i></div><div class="bar energy"><i style="width:${s.energy}%"></i></div><div class="small">${boosts || 'Sin boost'}</div>`;
    $('team').innerHTML = '<b>Tu equipo</b>' + players.filter(q => q.team === 0).map(q => `<div class="teamline">${q === p ? 'Tú' : `Aliado ${q.index}`} · ${q.out ? '<span style="color:#ff8b76">ELIMINADO</span>' : `<span style="color:${aliveCount(q) === 1 ? '#ff8b76' : '#9ddb9a'}">${'♥ '.repeat(aliveCount(q))}</span><span class="small">${'· '.repeat(4 - aliveCount(q))}</span>${aliveCount(q) === 1 ? ' ¡CRÍTICO!' : ''}`}</div>`).join('');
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
        let b = slots.children[i], sa = A[v.id];
        b.className = 'slot' + (i === p.active ? ' active' : '') + (v.dead ? ' dead' : '');
        b.disabled = v.dead || p.out || teams[0].out || finished;
        b.innerHTML = `<b>${sa.icon}</b>${i + 1} · ${sa.n}<br>${v.dead ? 'Perdido' : p.respawn && p.respawnChoice === i ? 'Reaparecer' : Math.ceil(v.hp / sa.hp * 100) + '%'}`;
    });
    let here = caveAt(p.x, p.y)?.n || zones.slice().sort((a, b) => dist(p, a) - dist(p, b))[0].n;
    $('hint').textContent = teams[0].out ? 'Equipo eliminado' : p.out ? 'Sin animales · observando a tu equipo' : p.respawn ? `Respawn en ${Math.max(0, Math.ceil(p.respawn - time))} s · elige animal` : p.change ? `Cambio: ${Math.max(0, Math.ceil(p.change.end - time))} s` : p.feed ? 'Comiendo…' : `DELTA DE LOS COLOSOS · ${here}`;
    $('feed').innerHTML = events.filter(e => time - e.t < 13).slice(0, 3).map(e => e.s).join('<br>');
    $('status').textContent = noticeUntil > time ? notice : p.respawn ? 'Elige otro animal en tu cadena.' : ' ';
    const keysTxt = ['Q', 'E'];
    for (let i = 0; i < 2; i++) {
        let id = a.skills[i], b = $('a' + (i + 1));
        let html = `<b>${skillLabel(id)}</b>${s.cd[i] > time ? Math.ceil(s.cd[i] - time) + ' s' : keysTxt[i] + ' · ' + KINDS[SK[id].kind].n}`;
        if (b.dataset.h !== html) {
            b.innerHTML = html;
            b.dataset.h = html;
            b.title = SK[id].d;
        }
        b.disabled = !isActive || finished || paused || s.cd[i] > time;
    }
    for (let id of ['atk', 'sprint']) $(id).disabled = !isActive || finished || paused;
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
    aim.active = false;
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
    aim.active = false;
    $('pause').textContent = paused ? 'Continuar' : 'Pausa';
    if (paused) {
        $('overlayContent').innerHTML = '<h2>Pausa</h2><p>La partida está detenida.</p><button class="primary" id="resume">Continuar</button> <button id="quitMenu">Salir al menú</button>';
        $('overlay').classList.remove('hidden');
        $('resume').onclick = pause;
        $('quitMenu').onclick = toMenu;
    } else {
        $('overlay').classList.add('hidden');
        canvas.focus({ preventScroll: true });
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
// Al entrar en partida se pasa a pantalla completa (el clic permite pedirla al navegador)
$('start').onclick = () => {
    init();
    setFull(true);
};
$('pause').onclick = pause;
$('menu').onclick = toMenu;
$('atk').onclick = () => command(p => attack(p));
$('a1').onclick = () => command(p => ability(p, 0));
$('a2').onclick = () => command(p => ability(p, 1));
$('sprint').onclick = () => {
    sprintToggle = !sprintToggle;
    hud();
};

// ---------- Puntero ----------
// Ratón: clic izquierdo mueve / fija objetivo; botón derecho arrastrando gira la cámara; rueda = zoom; el ratón apunta los ataques.
// Táctil: toque corto mueve / fija objetivo; deslizar un dedo gira la cámara; pellizcar = zoom.
let drag = null, mouseGround = null;
const touches = new Map();
let pinch = null;

function tapAt(e) {
    if (!actionable()) return;
    let candidates = players.filter(q => q.team !== 0 && active(q) && seesFrom(players[0], q)).concat(prey.filter(q => !q.dead && P[q.type].speed > 0));
    locked = pickEntity(e, candidates);
    let pt = locked ? null : rayGround(e);
    target = locked || pt;
}

function mouseAimDir() {
    let p = players[0];
    if (!mouseGround || !p) return null;
    return Math.hypot(mouseGround.x - p.x, mouseGround.y - p.y) < 6 ? null : Math.atan2(mouseGround.y - p.y, mouseGround.x - p.x);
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
            cam.dist = clamp(pinch.dist * pinch.d / (Math.hypot(t1.x - t2.x, t1.y - t2.y) || 1), 180, 950);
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
    if (e.pointerType === 'mouse' && aim.active && !aim.touch) {
        mouseGround = rayGround(e);
        aim.dir = mouseAimDir();
    }
    if (pointer === e.pointerId && actionable() && !locked) {
        let pt = rayGround(e);
        if (pt) target = pt;
    }
});
canvas.addEventListener('mousemove', e => {
    canvas._lastMouse = e;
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
    cam.dist = clamp(cam.dist * (e.deltaY > 0 ? 1.1 : .9), 180, 950);
}, { passive: false });
$('camL').onclick = () => cam.yaw -= Math.PI / 4;
$('camR').onclick = () => cam.yaw += Math.PI / 4;
$('camIn').onclick = () => cam.dist = clamp(cam.dist * .82, 180, 950);
$('camOut').onclick = () => cam.dist = clamp(cam.dist * 1.2, 180, 950);
$('camReset').onclick = () => {
    resetCamera();
    cam.ready = true;
};

// ---------- Mandos táctiles: joystick de movimiento y botones-joystick para apuntar ----------
let joy = { on: false, id: null, x: 0, y: 0 };
const stick = $('stick'), knob = stick.querySelector('.knob');

function joyMove(e) {
    let r = stick.getBoundingClientRect(), R = r.width / 2,
        dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R),
        d = Math.hypot(dx, dy), k = d > R ? R / d : 1;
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

// Arrastrar un botón de acción apunta (se ve el rango); al soltar se ejecuta. Un toque sin arrastrar apunta solo.
function screenToWorldDir(dx, dy) {
    let c = Math.cos(cam.yaw), s = Math.sin(cam.yaw);
    return Math.atan2(dx * s + dy * c, dx * c - dy * s);
}

// Habilidades sin dirección (escudos, invisibilidad, auras): botón estático, se lanzan al pulsar
function staticSkill(kind) {
    if (kind === 'atk' || !players.length) return false;
    let sk = SK[animal(players[0]).skills[kind]];
    return sk.kind === 'shield' || sk.shape === 'self' || sk.shape === 'circle';
}

function aimButton(id, kind) {
    let b = $(id), st0 = null;
    b.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (!actionable() || b.disabled || st0) return;
        if (staticSkill(kind)) {
            command(p => ability(p, kind));
            b.classList.add('fired');
            setTimeout(() => b.classList.remove('fired'), 180);
            return;
        }
        st0 = { id: e.pointerId, x: e.clientX, y: e.clientY };
        b.setPointerCapture?.(e.pointerId);
        b.classList.add('aiming');
        Object.assign(aim, { kind, dir: null, active: true, touch: true, hold: kind === 'atk' });
        if (kind === 'atk') command(p => attack(p));
    });
    b.addEventListener('pointermove', e => {
        if (!st0 || e.pointerId !== st0.id) return;
        let dx = e.clientX - st0.x, dy = e.clientY - st0.y, d = Math.hypot(dx, dy);
        aim.dir = d > 16 ? screenToWorldDir(dx, dy) : null;
        b.style.setProperty('--ax', clamp(dx, -40, 40) + 'px');
        b.style.setProperty('--ay', clamp(dy, -40, 40) + 'px');
    });
    const end = fire => e => {
        if (!st0 || e.pointerId !== st0.id) return;
        st0 = null;
        b.classList.remove('aiming');
        b.style.removeProperty('--ax');
        b.style.removeProperty('--ay');
        let dir = aim.dir;
        aim.active = false;
        aim.hold = false;
        aim.touch = false;
        if (!fire) return;
        if (kind === 'atk') command(p => attack(p, dir));
        else command(p => ability(p, kind, dir));
    };
    b.addEventListener('pointerup', end(true));
    b.addEventListener('pointercancel', end(false));
}
aimButton('tAtk', 'atk');
aimButton('tQ', 0);
aimButton('tF', 1);

function press(id, fn) {
    $(id).addEventListener('pointerdown', e => {
        e.preventDefault();
        fn();
    });
}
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

const touchCache = {};

function setHTML(id, html) {
    if (touchCache[id] !== html) {
        $(id).innerHTML = html;
        touchCache[id] = html;
    }
}

function touchHud() {
    let cl = document.body.classList;
    if (!(cl.contains('touch') || cl.contains('fs')) || !players.length) return;
    let p = players[0], s = st(p), a = animal(p), ok = active(p) && !finished && !paused;
    ['tQ', 'tF'].forEach((id, i) => {
        let cd = s.cd[i] > time, sk = SK[a.skills[i]];
        setHTML(id, `<span class="ki">${KINDS[sk.kind].icon}</span><b>${sk.n}</b>${cd ? `<i>${Math.ceil(s.cd[i] - time)} s</i>` : ''}`);
        $(id).disabled = !ok || cd;
        $(id).dataset.kind = sk.kind;
        $(id).classList.toggle('static', staticSkill(i));
    });
    $('tAtk').disabled = !ok;
    $('tSpr').classList.toggle('on', sprintToggle);
    for (let i = 0; i < 4; i++) {
        let v = p.slots[i], b = $('ts' + i), sa = A[v.id];
        setHTML('ts' + i, `${sa.icon}<small>${v.dead ? '✖' : p.respawn && p.respawnChoice === i ? 'Elegido' : Math.ceil(v.hp / sa.hp * 100) + '%'}</small>`);
        b.classList.toggle('active', i === p.active);
        b.classList.toggle('dead', v.dead);
        b.disabled = v.dead || p.out || teams[0].out || finished;
    }
    let boosts = (s.frenzyUntil > time ? '🔥 Frenesí ' + Math.ceil(s.frenzyUntil - time) + ' s · ' : '') + (s.poison > time ? '☠️ Envenenado · ' : '') + (Object.keys(s.boosts).filter(k => buff(s, k)).map(k => boostNames[k] + ' ' + Math.ceil(s.boosts[k] - time) + ' s').join(' · ') || '');
    setHTML('tVit', `<b>${a.icon} ${a.n}</b> <span>${Math.ceil(s.hp)}/${a.hp}</span><div class="bar"><i style="width:${100 * s.hp / a.hp}%;background:${hpBarColor(s)}"></i></div><div class="bar energy"><i style="width:${s.energy}%"></i></div>${boosts ? `<div class="bst">${boosts}</div>` : ''}`);
    setHTML('tScore', teams.map((t, i) => `<span style="color:${colors[i]}">${teamNames[i].split(' ')[0]} ${t.kills}/${WIN_KILLS}${t.out ? ' ✖' : ''}</span>`).join('') + `<b>${fmt(time)}</b>`);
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
$('pauseBtn').onclick = pause;
for (let ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => {
    if (!(document.fullscreenElement || document.webkitFullscreenElement) && document.body.classList.contains('fs')) {
        document.body.classList.remove('fs');
        $('fsBtn').textContent = '⛶';
        setTimeout(resize, 120);
    }
});

// ---------- Teclado ----------
// Espacio: atacar (mantener = ataque continuo hacia el ratón). Q / E: mantener para ver el rango y apuntar con el ratón, soltar para lanzar.
function startKeyAim(kind) {
    if (canvas._lastMouse) mouseGround = rayGround(canvas._lastMouse);
    Object.assign(aim, { kind, dir: mouseAimDir(), active: true, touch: false, hold: false });
}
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
    if (k === 'z') cam.yaw -= Math.PI / 4;
    if (k === 'x') cam.yaw += Math.PI / 4;
    if (k === 'c') cam.dist = cam.dist > 420 ? 300 : cam.dist > 250 ? 640 : 460;
    if (['1', '2', '3', '4'].includes(k)) change(players[0], Number(k) - 1);
    if (!actionable()) return;
    if (k === ' ') {
        startKeyAim('atk');
        attack(players[0], aim.dir);
    }
    for (let [key, i] of [['q', 0], ['e', 1]]) {
        if (k !== key) continue;
        if (staticSkill(i)) command(p => ability(p, i));
        else startKeyAim(i);
    }
});
window.addEventListener('keyup', e => {
    let k = e.key.toLowerCase();
    keys[k] = false;
    if (!aim.active || aim.touch) return;
    if (k === ' ' && aim.kind === 'atk') aim.active = false;
    if ((k === 'q' && aim.kind === 0) || (k === 'e' && aim.kind === 1)) {
        let dir = aim.dir;
        aim.active = false;
        command(p => ability(p, k === 'q' ? 0 : 1, dir));
    }
});
window.addEventListener('blur', () => {
    keys = {};
    joyEnd();
    aim.active = false;
});
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        joyEnd();
        aim.active = false;
        if (running && !paused && !finished) pause();
    }
});

setup3D();
if (!renderer) $('selectionMsg').textContent = 'Tu navegador no soporta WebGL: el modo 3D no puede iniciarse.';
selection();
requestAnimationFrame(loop);

// Acceso para pruebas automáticas (solo con #debug en la URL)
if (location.hash === '#debug') window.PC = { get players() { return players; }, get teams() { return teams; }, get prey() { return prey; }, get corpses() { return corpses; }, get time() { return time; }, set time(v) { time = v; }, get finished() { return finished; }, zones, caves, bases, solids, valid, depth, solidAt, caveAt, ability, attack, update, st, animal, active, loseAnimal, A, SK, cam };
