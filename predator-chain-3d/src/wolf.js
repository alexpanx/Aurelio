// ---------- Lobo con modelo 3D importado ----------
// El modelo no trae esqueleto: se "riggea" en el shader. Cada vértice pertenece a un hueso
// (patas, cabeza, mandíbula, cola) con un peso, y gira alrededor de su pivote.
// Huesos: 0 cuerpo · 1-4 patas (delantera +z, delantera −z, trasera +z, trasera −z) · 5 cabeza · 6 mandíbula · 7 cola
const WOLF_SCALE = .92;
const WOLF_PIV = [[0, 0, 0], [7, 10.5, 6], [8.5, 10.5, -2.5], [-10, 10.5, .3], [-10, 10.5, -7], [11, 17, 2], [16, 15, 1.5], [-14, 12, -4]];
// Patas: centro del pie y centro de la parte alta (x, z)
const WOLF_LEGS = [[[8.5, 8.1], [7.5, 5.8]], [[10.8, -4], [8.5, -1.8]], [[-9.8, 1.8], [-10, .3]], [[-8.9, -8.5], [-10, -7]]];
let wolfGeo = null, wolfTex = null;

function wolfGeometry() {
    if (wolfGeo) return wolfGeo;
    let bin = atob(WOLF_MESH_B64), buf = new ArrayBuffer(bin.length), b8 = new Uint8Array(buf);
    for (let i = 0; i < bin.length; i++) b8[i] = bin.charCodeAt(i);
    let dv = new DataView(buf), n = dv.getUint32(0, true), m = dv.getUint32(4, true);
    let mn = [0, 1, 2].map(k => dv.getFloat32(8 + k * 4, true)), rg = [0, 1, 2].map(k => dv.getFloat32(20 + k * 4, true));
    let q = new Uint16Array(buf, 32, n * 3), uq = new Uint16Array(buf, 32 + n * 6, n * 2), iq = new Uint16Array(buf, 32 + n * 10, m), nq = new Int8Array(buf, 32 + n * 10 + m * 2, n * 3);
    let P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), bone = new Float32Array(n), wt = new Float32Array(n);
    for (let i = 0; i < n * 3; i++) {
        P[i] = mn[i % 3] + q[i] / 65535 * rg[i % 3];
        N[i] = nq[i] / 127;
    }
    for (let i = 0; i < n * 2; i++) U[i] = uq[i] / 65535;
    const sm = (a, b, x) => clamp((x - a) / (b - a), 0, 1);
    for (let i = 0; i < n; i++) {
        let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
        if (y < 10.5) {
            let best = -1, bd = 1e9;
            WOLF_LEGS.forEach(([f, t], j) => {
                let k = clamp(y / 10, 0, 1), cx = f[0] + (t[0] - f[0]) * k, cz = f[1] + (t[1] - f[1]) * k, d = Math.hypot(x - cx, z - cz);
                if (d < bd) [bd, best] = [d, j];
            });
            if (bd < 4.6) {
                bone[i] = best + 1;
                wt[i] = sm(10.5, 7, y);
                continue;
            }
        }
        if (x > 15.5 && y < 14.8 && y > 10) {
            bone[i] = 6;
            wt[i] = sm(15.5, 17, x);
        } else if (x > 9 && y > 10) {
            bone[i] = 5;
            wt[i] = sm(9, 13.5, x);
        } else if (x < -13 && y > 6) {
            bone[i] = 7;
            wt[i] = sm(-13, -17, x);
        }
    }
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    g.setAttribute('aBone', new THREE.BufferAttribute(bone, 1));
    g.setAttribute('aW', new THREE.BufferAttribute(wt, 1));
    g.setIndex(new THREE.BufferAttribute(iq, 1));
    g.computeBoundingSphere();
    wolfGeo = g;
    return g;
}

const WOLF_GLSL = `
attribute float aBone;
attribute float aW;
uniform vec3 uPiv[8];
uniform vec2 uRot[8];
mat3 wolfRot(vec2 r) {
    float cz = cos(r.x), sz = sin(r.x), cy = cos(r.y), sy = sin(r.y);
    return mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy) * mat3(cz, sz, 0., -sz, cz, 0., 0., 0., 1.);
}
vec3 wolfSkin(vec3 p, inout vec3 n) {
    int b = int(aBone + .5);
    if (b == 0) return p;
    if (b == 6) {
        mat3 R = wolfRot(uRot[6] * aW);
        p = R * (p - uPiv[6]) + uPiv[6];
        n = R * n;
    }
    if (b == 5 || b == 6) {
        mat3 R = wolfRot(uRot[5] * (b == 6 ? 1. : aW));
        return R * (p - uPiv[5]) + uPiv[5];
    }
    mat3 R = wolfRot(uRot[b] * aW);
    n = R * n;
    return R * (p - uPiv[b]) + uPiv[b];
}
`;

function wolfMaterials(uni) {
    if (!wolfTex) {
        let img = new Image();
        wolfTex = new THREE.Texture(img);
        wolfTex.colorSpace = THREE.SRGBColorSpace;
        wolfTex.anisotropy = 4;
        img.onload = () => wolfTex.needsUpdate = true;
        img.src = WOLF_TEX_JPG;
    }
    let m = new THREE.MeshStandardMaterial({ map: wolfTex, roughness: .82, metalness: 0 });
    m.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, uni);
        sh.vertexShader = WOLF_GLSL + sh.vertexShader
            .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal);\nvec3 skP = wolfSkin(position, objectNormal);')
            .replace('#include <begin_vertex>', 'vec3 transformed = skP;');
    };
    m.customProgramCacheKey = () => 'wolfrig';
    let d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    d.onBeforeCompile = sh => {
        Object.assign(sh.uniforms, uni);
        sh.vertexShader = WOLF_GLSL + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 skN = vec3(0., 1., 0.);\nvec3 transformed = wolfSkin(position, skN);');
    };
    d.customProgramCacheKey = () => 'wolfrigdepth';
    return [m, d];
}

// Construye el lobo dentro de `inner` y devuelve un rig compatible con animate()
function buildWolfMesh(inner) {
    let uni = { uPiv: { value: WOLF_PIV.map(p => new THREE.Vector3(...p)) }, uRot: { value: WOLF_PIV.map(() => new THREE.Vector2()) } };
    let [m, d] = wolfMaterials(uni);
    let mesh = new THREE.Mesh(wolfGeometry(), m);
    mesh.customDepthMaterial = d;
    mesh.castShadow = true;
    mesh.scale.setScalar(WOLF_SCALE);
    mesh.frustumCulled = false;
    inner.add(mesh);
    let bones = WOLF_PIV.map(() => new THREE.Object3D());
    let rig = { kind: 'quad', legs: bones.slice(1, 5), head: bones[5], jaw: bones[6], tail: bones[7] };
    mesh.onBeforeRender = () => {
        for (let i = 1; i < 8; i++) uni.uRot.value[i].set(bones[i].rotation.z, bones[i].rotation.y);
    };
    return rig;
}
