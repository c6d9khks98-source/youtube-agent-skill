// Deterministic 3D scene for the click-pen test clip. window.renderFrame(t) draws time t (seconds).
const W = 1920, H = 1080;
const ORANGE = 0xff7a1a, NAVY = 0x0d1524;
const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(NAVY);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(NAVY, 14, 40);
const camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 200);

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x0b1220, 0.55));
const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(4, 8, 6); scene.add(key);
const rim = new THREE.DirectionalLight(0x7fb2ff, 1.6); rim.position.set(-6, 3, -6); scene.add(rim);
const fill = new THREE.PointLight(0xff9a50, 6, 18); fill.position.set(3, -2, 4); scene.add(fill);

// ---------- floor grid ----------
const grid = new THREE.GridHelper(80, 80, 0x22385a, 0x172840); grid.position.y = -2.2; scene.add(grid);

// ---------- dust particles ----------
const dustN = 500, dustPos = new Float32Array(dustN * 3), dustSeed = [];
for (let i = 0; i < dustN; i++) { const r = Math.sin(i * 12.9898) * 43758.5453; const f = r - Math.floor(r);
  const g = (Math.sin(i * 78.233) * 12345.678) % 1, h = (Math.sin(i * 39.425) * 5432.1) % 1;
  dustSeed.push([f * 30 - 15, Math.abs(g) * 10 - 2, Math.abs(h) * 16 - 10]); }
const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.05, map: dot, transparent: true, opacity: 0.55, depthWrite: false, color: 0xaec6ff }));
scene.add(dust);

// ---------- materials ----------
const M = {
  plasticBody: new THREE.MeshPhysicalMaterial({ color: 0x2c4a78, roughness: 0.35, metalness: 0.0, clearcoat: 0.8, transparent: true }),
  steel: new THREE.MeshStandardMaterial({ color: 0xc9d3e0, roughness: 0.35, metalness: 0.35 }),
  refill: new THREE.MeshStandardMaterial({ color: 0xcfd6e0, roughness: 0.5, metalness: 0.2 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x3a63ff, roughness: 0.4 }),
  cam: new THREE.MeshStandardMaterial({ color: ORANGE, roughness: 0.35, metalness: 0.1, emissive: 0xff5a00, emissiveIntensity: 0.35 }),
  spring: new THREE.MeshStandardMaterial({ color: 0xe6ebf2, roughness: 0.2, metalness: 1.0 }),
  button: new THREE.MeshStandardMaterial({ color: 0xe6ebf2, roughness: 0.35, metalness: 0.3 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0x9cc3ff, roughness: 0.05, transmission: 0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
  rib: new THREE.MeshStandardMaterial({ color: 0x6f95cc, roughness: 0.45, metalness: 0.2 }),
  lug: new THREE.MeshStandardMaterial({ color: ORANGE, emissive: 0xff6a00, emissiveIntensity: 1.2, roughness: 0.3 }),
};

// =====================================================================
// PEN (axis = X, button at +X)
// =====================================================================
const pen = new THREE.Group(); scene.add(pen);
const cylX = (r0, r1, len, mat, seg = 48) => { const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, false); g.rotateZ(-Math.PI / 2); return new THREE.Mesh(g, mat); };
// barrel (opaque that later turns to glass)
const barrel = cylX(0.55, 0.55, 12.4, M.plasticBody); barrel.position.x = 0.2; pen.add(barrel);
const nose = cylX(0.55, 0.16, 1.4, M.plasticBody); nose.position.x = -6.7; pen.add(nose);
const clip = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 0.32), M.steel); clip.position.set(4.3, 0.66, 0); pen.add(clip);
const topRing = cylX(0.58, 0.58, 0.35, M.steel); topRing.position.x = 6.25; pen.add(topRing);
// inside parts
const refill = new THREE.Group(); pen.add(refill);
const tube = cylX(0.16, 0.16, 10.6, M.refill); tube.position.x = -0.2; refill.add(tube);
const inkM = cylX(0.1, 0.1, 6, M.ink); inkM.position.x = 1.5; refill.add(inkM);
const point = cylX(0.16, 0.05, 0.9, M.steel); point.position.x = -5.95; refill.add(point);
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), M.steel); ball.position.x = -6.42; refill.add(ball);
// spring (helix tube)
class Helix extends THREE.Curve { constructor(len, r, turns) { super(); this.len = len; this.r = r; this.turns = turns; }
  getPoint(t, o = new THREE.Vector3()) { const a = t * this.turns * Math.PI * 2; return o.set(t * this.len, this.r * Math.cos(a), this.r * Math.sin(a)); } }
let springMesh = null; const springGroup = new THREE.Group(); pen.add(springGroup);
function setSpring(x0, x1) { if (springMesh) { springGroup.remove(springMesh); springMesh.geometry.dispose(); }
  springMesh = new THREE.Mesh(new THREE.TubeGeometry(new Helix(x1 - x0, 0.3, 11), 300, 0.035, 8, false), M.spring);
  springMesh.position.x = x0; springGroup.add(springMesh); }
// cam + button
const camPart = new THREE.Group(); pen.add(camPart);
const camBody = cylX(0.36, 0.36, 0.6, M.cam); camPart.add(camBody);
for (let k = 0; k < 6; k++) { const lug = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.14), M.cam);
  const a = k * Math.PI / 3; lug.position.set(0, 0.4 * Math.cos(a), 0.4 * Math.sin(a)); lug.rotation.x = -a; camPart.add(lug); }
for (let k = 0; k < 8; k++) { const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 4), M.cam);
  const a = k * Math.PI / 4; tooth.rotation.z = -Math.PI / 2; tooth.position.set(0.4, 0.24 * Math.cos(a), 0.24 * Math.sin(a)); camPart.add(tooth); }
const button = new THREE.Group(); pen.add(button);
const btnBody = cylX(0.36, 0.36, 2.0, M.button); button.add(btnBody);
const btnCap = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.button); btnCap.rotation.z = -Math.PI / 2; btnCap.position.x = 1.0; button.add(btnCap);

// pen pose: refillOut (0..1), press (0..1), explode (0..1), camSpin (radians)
function poseP(refillOut, press, explode, camSpin, xray) {
  const out = -0.85 * refillOut - 0.2 * press;      // refill moves toward -X
  refill.position.x = out;
  const camX = 5.4 + out * 0 + (-0.2 * press) + (refillOut * -0.85) * 0.0;
  // cam sits on top of refill: moves with refill end
  camPart.position.x = 5.65 + out + explode * 1.2;
  camPart.rotation.x = camSpin;
  button.position.x = 7.0 - 0.35 * press + explode * 2.6;
  setSpring(-5.55 + out * 0.0, -4.05 + out);      // spring compresses as refill goes out
  springGroup.position.x = 0; springGroup.position.y = -explode * 1.2;
  const op = lerp(1, 0.24, xray); M.plasticBody.emissive = new THREE.Color(0x10264a); M.plasticBody.emissiveIntensity = xray;
  [M.plasticBody].forEach(m => { m.opacity = op; m.depthWrite = xray < 0.5; });
  clip.visible = xray < 0.95; topRing.material.opacity = 1;
}

// =====================================================================
// MECHANISM (enlarged; axis = Y, button at +Y)
// =====================================================================
const mech = new THREE.Group(); scene.add(mech);
const RIN = 1.6, P = 240, NPER = 6, S = (2 * Math.PI * RIN) / (NPER * P);
const RT = 300, B = 600;
const ang = u => (u - 120) * S / RIN;               // u in 2D units -> angle (0 = facing camera)
const hY = y => (B - y) * S;                        // 2D y -> world height
function densify(pts, step) { const out = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length];
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) out.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); } return out; }
function bentExtrude(poly2d, thick, rOuter) { // poly in (u, y) 2D units; extrude inward from rOuter
  const shape = new THREE.Shape(densify(poly2d, 8).map(([u, y]) => new THREE.Vector2(u * S, hY(y))));
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 1 });
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = (x / S - 120) * S / RIN, r = rOuter - z;
    p.setXYZ(i, r * Math.sin(a), y, r * Math.cos(a)); }
  g.computeVertexNormals(); return g; }
const ribPoly = c => [[c + 20, RT], [c + 220, RT], [c + 220, B - 90], [c + 135, B], [c + 135, B - 60], [c + 120, B - 60], [c + 20, B]].reverse();
const ribMeshes = []; for (let k = -1; k <= 1; k++) mech.add(new THREE.Mesh(bentExtrude(ribPoly(k * P), 0.32, RIN), M.rib));
const shell = new THREE.Mesh(new THREE.CylinderGeometry(RIN + 0.06, RIN + 0.06, 5.2, 96, 1, true), M.glass); shell.position.y = 1.0; mech.add(shell);
const shellEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(RIN + 0.06, RIN + 0.06, 5.2, 48, 1, true), 30), new THREE.LineBasicMaterial({ color: 0x5b7fb5, transparent: true, opacity: 0.35 })); shellEdge.position.y = 1.0; mech.add(shellEdge);
// cam: body + 6 lugs; lugs sit in the rib layer
const mcam = new THREE.Group(); mech.add(mcam);
const mcBody = new THREE.Mesh(new THREE.CylinderGeometry(RIN - 0.36, RIN - 0.36, 1.3, 64), M.steel); mcBody.position.y = -0.55; mcam.add(mcBody);
const lugs = [];
for (const k of [0, -1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.42), k === 0 ? M.lug : M.cam);
  l.userData.j = k; mcam.add(l); lugs.push(l); }
// cam teeth on top (crown) and plunger with matching sawtooth
function crown(r0, r1, n, h, y0, up, mat) { const grp = new THREE.Group();
  for (let k = 0; k < n; k++) { const a0 = k * 2 * Math.PI / n, a1 = (k + 1) * 2 * Math.PI / n;
    const shape = []; const steps = 8;
    for (let s = 0; s <= steps; s++) { const a = lerp(a0, a1, s / steps); shape.push([a, (up ? 1 : -1) * h * (s / steps)]); }
    const geo = new THREE.BufferGeometry(); const v = [];
    for (let s = 0; s < steps; s++) { const [aa, ha] = shape[s], [ab, hb] = shape[s + 1];
      for (const r of [r0, r1]) { v.push(r * Math.sin(aa), y0, r * Math.cos(aa), r * Math.sin(ab), y0, r * Math.cos(ab), r * Math.sin(ab), y0 + hb, r * Math.cos(ab));
        v.push(r * Math.sin(aa), y0, r * Math.cos(aa), r * Math.sin(ab), y0 + hb, r * Math.cos(ab), r * Math.sin(aa), y0 + ha, r * Math.cos(aa)); } }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.material.side = THREE.DoubleSide; grp.add(m); }
  return grp; }
const camCrown = crown(RIN - 0.36, RIN - 0.62, 12, 0.32, 0.1, true, M.steel); mcam.add(camCrown);
const plunger = new THREE.Group(); mech.add(plunger);
const plBody = new THREE.Mesh(new THREE.CylinderGeometry(RIN - 0.62, RIN - 0.62, 3.0, 64), M.button); plBody.position.y = 1.9; plunger.add(plBody);
const plCrown = crown(RIN - 0.62, 0.0001, 12, 0.32, 0.4, false, M.button); plunger.add(plCrown);
const refillM = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 4, 32), M.refill); refillM.position.y = -3.2; mcam.add(refillM);
const anchor = (u, y, r) => { const o = new THREE.Object3D(); const a = ang(u); o.position.set(r * Math.sin(a), hY(y), r * Math.cos(a)); mech.add(o); return o; };
const aNotch = anchor(127, B - 52, RIN - 0.05), aChan = anchor(240, RT + 120, RIN - 0.05), aRib = anchor(60, RT + 90, RIN - 0.05);
// glowing trail
const trailMax = 400, trailPos = new Float32Array(trailMax * 3); const trailGeo = new THREE.BufferGeometry();
trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3)); trailGeo.setDrawRange(0, 0);
let trailMesh = null; const trailMat = new THREE.MeshBasicMaterial({ color: 0xffa060 });

// keyframes from the verified 2D path: [u, y, caption, tipOut]
const KF = [
  [0, RT + 40, 'The cam bump starts high, in a long channel. Tip is IN.', false],
  [0, RT + 40, '', false],
  [0, B + 40, 'Click 1: the button pushes the cam down, out of the channel…', false],
  [55, B + 70, '…and the slanted teeth nudge it sideways. It turns.', false],
  [55, B - 5, 'Let go: the spring pushes it up into a slanted rib…', true],
  [119, B - 43, '…it slides along the slope into a NOTCH. Locked: tip OUT.', true],
  [119, B - 43, '', true],
  [119, B + 40, 'Click 2: pushed down again…', true],
  [175, B + 70, '…nudged one more step sideways.', true],
  [175, B - 26, 'Let go: it hits the next slope…', true],
  [210, B - 61, '…slides along it…', true],
  [240, B - 100, '…into a CHANNEL. Nothing stops it now…', false],
  [240, RT + 40, '…so the spring pushes it all the way up: tip IN.', false],
  [240, RT + 40, '', false],
];
const LUG_R = RIN - 0.16;
function mechAt(k) { // k: 0..1 through the cycle
  const n = KF.length - 1, u = k * n, i = Math.min(Math.floor(u), n - 1), f = ease(u - i);
  const [x0, y0, cap, tip] = KF[i], [x1, y1] = KF[i + 1];
  const x = lerp(x0, x1, f), y = lerp(y0, y1, f);
  return { x, y, cap, tip, i, f }; }
function poseM(k) {
  const s = mechAt(k);
  mcam.rotation.y = 0; mcam.position.y = hY(s.y);
  lugs.forEach((l) => { const a = ang(s.x + l.userData.j * P); l.position.set(LUG_R * Math.sin(a), 0, LUG_R * Math.cos(a)); l.rotation.y = a; });
  camCrown.rotation.y = ang(s.x) - ang(0);
  // plunger: rests high; follows the cam down on a push; lifts away on release
  const camY = hY(s.y), touch = camY + 0.34, rest = hY(RT + 40) + 0.34;
  if (s.i === 1 || s.i === 6) plunger.position.y = lerp(rest, touch, Math.min(1, s.f * 1.0)) , plunger.position.y = Math.max(plunger.position.y, touch);
  else if (s.i === 2 || s.i === 7) plunger.position.y = touch;
  else if (s.i === 3 || s.i === 8) { const lowT = hY(KF[s.i][1]) + 0.34; plunger.position.y = Math.max(lerp(lowT, rest, s.f), touch); }
  else plunger.position.y = Math.max(rest, touch);
  // trail: sample path up to k
  const N = 300; let c = 0; for (let j = 0; j <= N && c < trailMax; j++) { const kk = (j / N) * k; const q = mechAt(kk); const a = ang(q.x);
    trailPos[c * 3] = (LUG_R + 0.21) * Math.sin(a); trailPos[c * 3 + 1] = hY(q.y); trailPos[c * 3 + 2] = (LUG_R + 0.21) * Math.cos(a); c++; }
  if (trailMesh) { mech.remove(trailMesh); trailMesh.geometry.dispose(); trailMesh = null; }
  if (c > 3) { const pts = []; for (let j = 0; j < c; j++) pts.push(new THREE.Vector3(trailPos[j*3], trailPos[j*3+1], trailPos[j*3+2]));
    trailMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.min(400, c * 2), 0.028, 6, false), trailMat); mech.add(trailMesh); }
  return s; }

// =====================================================================
// OVERLAY (captions, labels, HUD)
// =====================================================================
const ov = document.getElementById('ov');
function caption(text, k) { // karaoke: words highlight as k goes 0..1
  if (!text) return ''; const w = text.split(' '); const n = Math.floor(k * w.length * 1.15);
  return `<div class=cap>${w.map((x, i) => `<span class="${i < n ? 'on' : ''}">${x}</span>`).join(' ')}</div>`; }
function label(obj, txt, dx, dy, a) { if (a <= 0) return ''; const v = new THREE.Vector3(); obj.getWorldPosition(v); v.project(camera);
  const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, lx = x + dx, ly = y + dy;
  return `<svg class=lead style="opacity:${a}"><line x1="${x}" y1="${y}" x2="${lx}" y2="${ly + 26}"/><circle cx="${x}" cy="${y}" r="6"/></svg>` +
    `<div class=lab style="left:${lx}px;top:${ly}px;opacity:${a}">${txt}</div>`; }
function tag(txt) { return `<div class=tag>${txt}</div>`; }
function hud(tip, a) { return `<div class=hud style="opacity:${a}"><div class=h1>TIP</div><div class="h2 ${tip ? 'o' : ''}">${tip ? 'OUT' : 'IN'}</div></div>`; }

// =====================================================================
// TIMELINE
// =====================================================================
const clickAt = (t, t0) => { const p = seg(t, t0, t0 + 0.18) - seg(t, t0 + 0.28, t0 + 0.5); return p; };
const CAPS = [
  [0.3, 3.0, "You've clicked a pen thousands of times."],
  [3.2, 5.9, 'But how does it know which click is which?'],
  [6.2, 9.5, 'The spring always pushes the refill back in.'],
  [9.7, 13.8, 'So something has to lock it, and then let go.'],
  [14.2, 17.0, 'Three parts do the clever work.'],
  [17.2, 20.8, 'And one of them spins.'],
  [48.3, 54.5, 'Notch: tip out. Channel: tip in. The pen remembers by where the cam is pointing.'],
];
const M_T0 = 22.2, M_T1 = 46.4;
window.DURATION = 55;
window.renderFrame = function (t) {
  let html = '';
  const inPen = t < 21 || t >= 47.6; pen.visible = inPen; mech.visible = !inPen;
  // dust drift
  for (let i = 0; i < dustN; i++) { const [x, y, z] = dustSeed[i]; dustPos[i * 3] = x + Math.sin(t * 0.2 + i) * 0.3; dustPos[i * 3 + 1] = y + ((t * 0.08 + i * 0.37) % 1) * 0.6; dustPos[i * 3 + 2] = z; }
  dustGeo.attributes.position.needsUpdate = true;
  if (inPen) {
    let refillOut = 0, press = 0, xray = 0, explode = 0, spin = 0;
    // clicks: 2.4 out, 4.4 in, 8.4 out, 11.4 in, final 50.0 out
    const clicks = [[2.4, 1], [4.4, 0], [8.4, 1], [11.4, 0], [50.0, 1]];
    let state = 0; for (const [c, s] of clicks) { press = Math.max(press, clickAt(t, c)); if (t >= c + 0.15) state = s; }
    refillOut = state;
    xray = t < 47 ? seg(t, 6.0, 7.6) : 0.0;
    explode = t < 47 ? seg(t, 15.0, 16.8) : 0;
    spin = t < 47 ? seg(t, 17.6, 20.4) * Math.PI * 0.66 : 0;
    poseP(refillOut, press, explode, spin, xray);
    // camera
    if (t < 6) { const k = seg(t, 0, 6); camera.position.set(lerp(-2.5, 1.5, k), lerp(5.0, 2.6, k), lerp(21, 15.5, k)); camera.lookAt(lerp(-0.5, 0.0, k), lerp(0.4,0,k), 0); }
    else if (t < 14) { const k = seg(t, 6, 14); const a = lerp(-0.5, 0.55, k); camera.position.set(Math.sin(a) * 16 + 0.5, lerp(3.2, 2.2, k), Math.cos(a) * 13); camera.lookAt(0.5, 0, 0); }
    else if (t < 21) { const k = seg(t, 14, 21); camera.position.set(lerp(6, 7.8, k), lerp(2.4, 1.6, k), lerp(7.5, 4.6, k)); camera.lookAt(lerp(5.2, 7.0, k), 0, 0); }
    else { const k = seg(t, 47.6, 54); camera.position.set(lerp(-3, -1, k), lerp(-1.2, -0.8, k), lerp(19, 15, k)); camera.lookAt(lerp(-1, -1.5, k), lerp(1.6,1.4,k), 0); }
    scene.updateMatrixWorld(); camera.updateMatrixWorld();
    if (t >= 7.8 && t < 14) { const a = seg(t, 8.8, 9.4); html += label(springMesh, 'SPRING', -260, -190, a); html += label(camBody, 'CAM', 60, -200, seg(t, 9.6, 10.2)); }
    if (t >= 15.6 && t < 21) { html += label(btnCap, 'BUTTON', 40, -190, seg(t, 16.4, 16.9)); html += label(camBody, 'CAM', -40, 150, seg(t, 16.7, 17.2)); html += label(topRing, 'RIBS INSIDE THE BARREL', -560, -170, seg(t, 17.0, 17.5)); }
    if (t < 14 && t >= 6.3) html += tag('X-RAY VIEW');
    if (t >= 49) html += `<div class=end style="opacity:${seg(t, 49, 49.8)}"><div><b>NOTCH</b> = TIP OUT</div><div><b class=w>CHANNEL</b> = TIP IN</div></div>`;
  } else {
    const k = seg(t, M_T0, M_T1) * 0 + Math.max(0, Math.min(1, (t - M_T0) / (M_T1 - M_T0)));
    const s = poseM(k);
    const o = seg(t, 21, 22.6); const a = lerp(-0.42, 0.28, seg(t, 21, 46.5));
    const d = lerp(8.6, 7.4, seg(t, 21, 46.5));
    camera.position.set(Math.sin(a) * d, lerp(1.7, 1.05, seg(t, 21, 46.5)), Math.cos(a) * d); camera.lookAt(0, 0.62, 0); scene.updateMatrixWorld(); camera.updateMatrixWorld();
    html += tag('INSIDE THE BARREL · ENLARGED');
    html += hud(s.tip, o);
    const lab = seg(t, 22.4, 22.9) - seg(t, 27.6, 28.1);
    if (t > 22.2 && t < 28.2) { html += label(lugs[0], 'CAM BUMP', -420, 90, lab); html += label(aRib, 'RIB', -360, -150, lab); html += label(aNotch, 'NOTCH', 220, -40, lab); html += label(aChan, 'CHANNEL', 230, -170, lab); }
    if (s.cap) html += caption(s.cap, 1);
    if (t < 22.2) html += `<div class=fade style="opacity:${1 - o}"></div>`;
  }
  for (const [a, b, txt] of CAPS) if (t >= a && t < b) html += caption(txt, (t - a) / (b - a) * 1.6);
  if (t >= 20.4 && t < 21) html += `<div class=fade style="opacity:${seg(t, 20.4, 21)}"></div>`;
  if (t >= 46.6 && t < 47.6) html += `<div class=fade style="opacity:${seg(t, 46.6, 47.4)}"></div>`;
  if (t >= 47.6 && t < 48.4) html += `<div class=fade style="opacity:${1 - seg(t, 47.6, 48.4)}"></div>`;
  if (t < 0.6) html += `<div class=fade style="opacity:${1 - seg(t, 0, 0.6)}"></div>`;
  if (t > 54.2) html += `<div class=fade style="opacity:${seg(t, 54.2, 55)}"></div>`;
  ov.innerHTML = html;
  renderer.render(scene, camera);
};
