// The Clever Part, video 01 (click pen). Full timeline driven by narration timing (window.TIMING).
// window.renderFrame(t) draws time t (seconds). window.SFX lists sound events for the audio mix.
const W = window.PW || 1920, H = window.PH || 1080;
const ORANGE = 0xff7a1a, NAVY = 0x0d1524;
const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const clamp01 = x => Math.max(0, Math.min(1, x));

// ---------- narration timing helpers ----------
const TM = window.TIMING;
function S(prefix) { const s = TM.find(x => x.text.startsWith(prefix)); if (!s) throw new Error('no sentence ' + prefix); return s; }
const st = p => S(p).start, en = p => S(p).end;
function words(s) { // proportional word timing inside a sentence
  if (s._w) return s._w; const ws = s.text.split(' ');
  const wt = ws.map(w => w.length + 1 + (/[,:;]$/.test(w) ? 4 : 0) + (/[.!?]$/.test(w) ? 2 : 0));
  const tot = wt.reduce((a, b) => a + b, 0); let acc = 0; const d = s.end - s.start;
  s._w = ws.map((w, i) => { const a = s.start + acc / tot * d; acc += wt[i]; return { w, a, b: s.start + acc / tot * d }; }); return s._w; }
function wt(prefix, word, nth = 0) { const ws = words(S(prefix)); let c = 0;
  for (const x of ws) if (x.w.toLowerCase().replace(/[^a-z0-9-]/g, '').startsWith(word.toLowerCase())) { if (c++ === nth) return x.a; }
  throw new Error('no word ' + word + ' in ' + prefix); }

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.setClearColor(NAVY);
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(NAVY, 14, 40);
const camera = new THREE.PerspectiveCamera(32, W / H, 0.05, 200);
if (window.PZOOM) { camera.zoom = window.PZOOM; camera.updateProjectionMatrix(); }
scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x0b1220, 0.55));
const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(4, 8, 6); scene.add(key);
const rim = new THREE.DirectionalLight(0x7fb2ff, 1.6); rim.position.set(-6, 3, -6); scene.add(rim);
const fill = new THREE.PointLight(0xff9a50, 6, 18); fill.position.set(3, -2, 4); scene.add(fill);
const grid = new THREE.GridHelper(80, 80, 0x22385a, 0x172840); grid.position.y = -2.2; scene.add(grid);

// dust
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

const M = {
  plasticBody: new THREE.MeshPhysicalMaterial({ color: 0x2c4a78, roughness: 0.35, metalness: 0.0, clearcoat: 0.8, transparent: true }),
  steel: new THREE.MeshStandardMaterial({ color: 0xc9d3e0, roughness: 0.35, metalness: 0.35 }),
  refill: new THREE.MeshStandardMaterial({ color: 0xcfd6e0, roughness: 0.5, metalness: 0.2 }),
  ink: new THREE.MeshStandardMaterial({ color: 0x3a63ff, roughness: 0.4 }),
  cam: new THREE.MeshStandardMaterial({ color: ORANGE, roughness: 0.35, metalness: 0.1, emissive: 0xff5a00, emissiveIntensity: 0.35 }),
  spring: new THREE.MeshStandardMaterial({ color: 0xe6ebf2, roughness: 0.2, metalness: 1.0, emissive: 0xff6a00, emissiveIntensity: 0 }),
  button: new THREE.MeshStandardMaterial({ color: 0xe6ebf2, roughness: 0.35, metalness: 0.3 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0x9cc3ff, roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
  lug: new THREE.MeshStandardMaterial({ color: ORANGE, emissive: 0xff6a00, emissiveIntensity: 1.2, roughness: 0.3 }),
  arrow: new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true }),
  paper: new THREE.MeshStandardMaterial({ color: 0xe9edf3, roughness: 0.9 }),
  wood: new THREE.MeshStandardMaterial({ color: 0xd9dde4, roughness: 0.6 }),
  door: new THREE.MeshStandardMaterial({ color: 0x3d5f92, roughness: 0.4, metalness: 0.05 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x1c2740, roughness: 0.4, metalness: 0.3 }),
  card: new THREE.MeshStandardMaterial({ color: 0x232a36, roughness: 0.5 }),
  ped: new THREE.MeshStandardMaterial({ color: 0x182338, roughness: 0.3, metalness: 0.5 }),
};
const SFX = []; window.SFX = SFX; const sfx = (t, k, g = 1) => SFX.push([+t.toFixed(3), k, g]);

// arrow mesh (points +Y, length 1, scale to resize)
function makeArrow() { const g = new THREE.Group();
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 16), M.arrow); sh.position.y = 0.35; g.add(sh);
  const hd = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 20), M.arrow); hd.position.y = 0.85; g.add(hd); g.visible = false; return g; }

// =====================================================================
// PEN (axis = X, button at +X)
// =====================================================================
const pen = new THREE.Group(); scene.add(pen);
const cylX = (r0, r1, len, mat, seg = 48) => { const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, false); g.rotateZ(-Math.PI / 2); return new THREE.Mesh(g, mat); };
const barrel = cylX(0.55, 0.55, 12.4, M.plasticBody); barrel.position.x = 0.2; pen.add(barrel);
const nose = cylX(0.55, 0.16, 1.4, M.plasticBody); nose.position.x = -6.7; pen.add(nose);
const clip = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 0.32), M.steel); clip.position.set(4.3, 0.66, 0); pen.add(clip);
const topRing = cylX(0.58, 0.58, 0.35, M.steel); topRing.position.x = 6.25; pen.add(topRing);
const refill = new THREE.Group(); pen.add(refill);
const tube = cylX(0.16, 0.16, 10.6, M.refill); tube.position.x = -0.2; refill.add(tube);
const inkM = cylX(0.1, 0.1, 6, M.ink); inkM.position.x = 1.5; refill.add(inkM);
const point = cylX(0.16, 0.05, 0.9, M.steel); point.position.x = -5.95; refill.add(point);
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), M.steel); ball.position.x = -6.42; refill.add(ball);
class Helix extends THREE.Curve { constructor(len, r, turns) { super(); this.len = len; this.r = r; this.turns = turns; }
  getPoint(t, o = new THREE.Vector3()) { const a = t * this.turns * Math.PI * 2; return o.set(t * this.len, this.r * Math.cos(a), this.r * Math.sin(a)); } }
let springMesh = null, springKey = ''; const springGroup = new THREE.Group(); pen.add(springGroup);
const springMid = new THREE.Object3D(); springGroup.add(springMid);
function setSpring(x0, x1) { const k = (x1 - x0).toFixed(4); springMid.position.set((x0 + x1) / 2, 0.3, 0);
  if (k === springKey) return; springKey = k;
  if (springMesh) { springGroup.remove(springMesh); springMesh.geometry.dispose(); }
  springMesh = new THREE.Mesh(new THREE.TubeGeometry(new Helix(x1 - x0, 0.3, 11), 300, 0.035, 8, false), M.spring);
  springMesh.position.x = x0; springGroup.add(springMesh); }
const camPart = new THREE.Group(); pen.add(camPart);
const camBody = cylX(0.36, 0.36, 0.6, M.cam); camPart.add(camBody);
for (let k = 0; k < 6; k++) { const lug = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.14), M.cam);
  const a = k * Math.PI / 3; lug.position.set(0, 0.4 * Math.cos(a), 0.4 * Math.sin(a)); lug.rotation.x = -a; camPart.add(lug); }
for (let k = 0; k < 8; k++) { const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 4), M.cam);
  const a = k * Math.PI / 4; tooth.rotation.z = -Math.PI / 2; tooth.position.set(0.4, 0.24 * Math.cos(a), 0.24 * Math.sin(a)); camPart.add(tooth); }
const button = new THREE.Group(); pen.add(button);
const btnBody = cylX(0.36, 0.36, 2.0, M.button); button.add(btnBody);
const btnCap = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.button); btnCap.rotation.z = -Math.PI / 2; btnCap.position.x = 1.0; button.add(btnCap);
const btnTop = new THREE.Object3D(); btnTop.position.x = 1.4; button.add(btnTop);
const tipAnchor = new THREE.Object3D(); tipAnchor.position.x = -6.45; refill.add(tipAnchor);
// arrows inside the pen (spring push, along +X)
const penArrow = makeArrow(); penArrow.rotation.z = -Math.PI / 2; pen.add(penArrow);
// paper (for the writing shot)
const paper = new THREE.Mesh(new THREE.BoxGeometry(16, 0.05, 11), M.paper); scene.add(paper); paper.visible = false;
const paperLines = new THREE.Group(); paper.add(paperLines);
for (let i = -4; i <= 4; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.06, 0.03), new THREE.MeshBasicMaterial({ color: 0x9db6dd })); l.position.z = i * 1.1; paperLines.add(l); }
const upArrow = makeArrow(); scene.add(upArrow);

function poseP(refillOut, press, explode, camSpin, xray) {
  const out = -0.85 * refillOut - 0.2 * press;
  refill.position.x = out;
  camPart.position.x = 5.65 + out + explode * 1.2; camPart.rotation.x = camSpin;
  button.position.x = 7.0 - 0.35 * press + explode * 2.6;
  setSpring(-5.55, -4.05 + out);
  springGroup.position.y = -explode * 1.2;
  const op = lerp(1, 0.24, xray); M.plasticBody.emissive = new THREE.Color(0x10264a); M.plasticBody.emissiveIntensity = xray;
  M.plasticBody.opacity = op; M.plasticBody.depthWrite = xray < 0.5;
  clip.visible = xray < 0.95;
}

// =====================================================================
// MECHANISM (enlarged; axis = Y, button at +Y)
// =====================================================================
const mech = new THREE.Group(); scene.add(mech);
const RIN = 1.6, P = 240, NPER = 6, S_ = (2 * Math.PI * RIN) / (NPER * P);
const RT = 300, B = 600;
const ang = u => (u - 120) * S_ / RIN;
const hY = y => (B - y) * S_;
function densify(pts, step) { const out = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length];
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < n; k++) out.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); } return out; }
function bentExtrude(poly2d, thick, rOuter) {
  const shape = new THREE.Shape(densify(poly2d, 8).map(([u, y]) => new THREE.Vector2(u * S_, hY(y))));
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 1 });
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = (x / S_ - 120) * S_ / RIN, r = rOuter - z;
    p.setXYZ(i, r * Math.sin(a), y, r * Math.cos(a)); }
  g.computeVertexNormals(); return g; }
const ribPoly = c => [[c + 20, RT], [c + 220, RT], [c + 220, B - 90], [c + 135, B], [c + 135, B - 60], [c + 120, B - 60], [c + 20, B]].reverse();
const ribs = [];
for (let k = -2; k <= 3; k++) { const m = new THREE.MeshStandardMaterial({ color: 0x6f95cc, roughness: 0.45, metalness: 0.2, emissive: ORANGE, emissiveIntensity: 0, transparent: true });
  const r = new THREE.Mesh(bentExtrude(ribPoly(k * P), 0.32, RIN), m); r.userData.c = k * P + 120; mech.add(r); ribs.push(r); }
const shell = new THREE.Mesh(new THREE.CylinderGeometry(RIN + 0.06, RIN + 0.06, 5.2, 96, 1, true), M.glass); shell.position.y = 1.0; mech.add(shell);
const shellEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(RIN + 0.06, RIN + 0.06, 5.2, 48, 1, true), 30), new THREE.LineBasicMaterial({ color: 0x5b7fb5, transparent: true, opacity: 0.35 })); shellEdge.position.y = 1.0; mech.add(shellEdge);
const mcam = new THREE.Group(); mech.add(mcam);
const mcBody = new THREE.Mesh(new THREE.CylinderGeometry(RIN - 0.36, RIN - 0.36, 1.3, 64), M.steel); mcBody.position.y = -0.55; mcam.add(mcBody);
const lugs = [];
for (const k of [0, -1, 1, -2, 2, 3]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.42), k === 0 ? M.lug : M.cam); l.userData.j = k; mcam.add(l); lugs.push(l); }
function crown(r0, r1, n, h, y0, up, mat) { const grp = new THREE.Group();
  for (let k = 0; k < n; k++) { const a0 = k * 2 * Math.PI / n, a1 = (k + 1) * 2 * Math.PI / n; const shape = []; const steps = 8;
    for (let s = 0; s <= steps; s++) { const a = lerp(a0, a1, s / steps); shape.push([a, (up ? 1 : -1) * h * (s / steps)]); }
    const geo = new THREE.BufferGeometry(); const v = [];
    for (let s = 0; s < steps; s++) { const [aa, ha] = shape[s], [ab, hb] = shape[s + 1];
      for (const r of [r0, r1]) { v.push(r * Math.sin(aa), y0, r * Math.cos(aa), r * Math.sin(ab), y0, r * Math.cos(ab), r * Math.sin(ab), y0 + hb, r * Math.cos(ab));
        v.push(r * Math.sin(aa), y0, r * Math.cos(aa), r * Math.sin(ab), y0 + hb, r * Math.cos(ab), r * Math.sin(aa), y0 + ha, r * Math.cos(aa)); } }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals();
    grp.add(new THREE.Mesh(geo, mat)); }
  return grp; }
const camCrownMat = new THREE.MeshStandardMaterial({ color: 0xc9d3e0, roughness: 0.35, metalness: 0.35, emissive: ORANGE, emissiveIntensity: 0, side: THREE.DoubleSide });
const plCrownMat = new THREE.MeshStandardMaterial({ color: 0xe6ebf2, roughness: 0.35, metalness: 0.3, emissive: ORANGE, emissiveIntensity: 0, side: THREE.DoubleSide });
const camCrown = crown(RIN - 0.36, RIN - 0.62, 12, 0.32, 0.1, true, camCrownMat); mcam.add(camCrown);
const camToothA = new THREE.Object3D(); camToothA.position.set(0, 0.3, RIN - 0.45); mcam.add(camToothA);
const plunger = new THREE.Group(); mech.add(plunger);
const plBody = new THREE.Mesh(new THREE.CylinderGeometry(RIN - 0.62, RIN - 0.62, 3.0, 64), M.button); plBody.position.y = 1.9; plunger.add(plBody);
const plCrown = crown(RIN - 0.62, 0.0001, 12, 0.32, 0.4, false, plCrownMat); plunger.add(plCrown);
const plToothA = new THREE.Object3D(); plToothA.position.set(0.3, 0.25, RIN - 0.75); plunger.add(plToothA);
const plTopA = new THREE.Object3D(); plTopA.position.set(0, 1.5, RIN - 0.62); plunger.add(plTopA);
const refillM = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 4, 32), M.refill); refillM.position.y = -3.2; mcam.add(refillM);
const anchor = (u, y, r) => { const o = new THREE.Object3D(); const a = ang(u); o.position.set(r * Math.sin(a), hY(y), r * Math.cos(a)); mech.add(o); return o; };
const aNotch = anchor(127, B - 52, RIN - 0.05), aChan = anchor(240, RT + 120, RIN - 0.05), aRib = anchor(60, RT + 90, RIN - 0.05), aSlope = anchor(180, B - 45, RIN - 0.05);
const aNotch2 = anchor(367, B - 52, RIN - 0.05);
// notch / channel markers around the ring
const markers = [];
for (let k = 0; k < 6; k++) {
  const n = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true }));
  let a = ang(127 + k * P); n.position.set((RIN - 0.05) * Math.sin(a), hY(B - 52), (RIN - 0.05) * Math.cos(a)); n.userData.kind = 'n'; n.userData.i = k; mech.add(n); markers.push(n);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 10), new THREE.MeshBasicMaterial({ color: 0x6fa8ff, transparent: true }));
  a = ang(240 + k * P); c.position.set((RIN - 0.05) * Math.sin(a), hY(RT + 150), (RIN - 0.05) * Math.cos(a)); c.userData.kind = 'c'; c.userData.i = k; mech.add(c); markers.push(c);
}
const mechArrow = makeArrow(); mech.add(mechArrow);
const pointer = makeArrow(); mech.add(pointer);
const pedestal = new THREE.Group(); mech.add(pedestal);
{ const p1 = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.5, 96), M.ped); p1.position.y = -1.55; pedestal.add(p1);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.32, 0.03, 8, 120), new THREE.MeshBasicMaterial({ color: ORANGE })); ring.rotation.x = Math.PI / 2; ring.position.y = -1.3; pedestal.add(ring); }
const trailMat = new THREE.MeshBasicMaterial({ color: 0xffa060 }); let trailMesh = null;
const LUG_R = RIN - 0.16;

// time keyframes for the mechanism: [t, u, y, plungerTouch]
function cycleKF(u0, t0, d) { const base = [[0, 0, RT + 40, 0], [0.2, 0, RT + 40, 1], [0.8, 0, B + 40, 1], [1.3, 55, B + 70, 1], [1.8, 55, B - 5, 1], [2.4, 119, B - 43, 0.3], [3.7, 119, B - 43, 0],
  [3.9, 119, B - 43, 1], [4.5, 119, B + 40, 1], [5.0, 175, B + 70, 1], [5.5, 175, B - 26, 1], [5.9, 210, B - 61, 0.6], [6.3, 240, B - 100, 0.3], [6.9, 240, RT + 40, 0]];
  return base.map(([t, u, y, p]) => [t0 + t * d / 6.9, u + u0, y, p]); }
function sample(KF, t) { if (t <= KF[0][0]) return { u: KF[0][1], y: KF[0][2], p: KF[0][3] };
  for (let i = 0; i < KF.length - 1; i++) { const a = KF[i], b = KF[i + 1]; if (t <= b[0]) { const f = ease((t - a[0]) / (b[0] - a[0]));
    return { u: lerp(a[1], b[1], f), y: lerp(a[2], b[2], f), p: lerp(a[3], b[3], f) }; } }
  const l = KF[KF.length - 1]; return { u: l[1], y: l[2], p: l[3] }; }
const tipOutAt = (y) => y > RT + 150; // cam low = locked/pressed = tip out

function setMech(u, y, pTouch, opt = {}) {
  const camY = hY(y) + (opt.camDy || 0);
  mcam.position.y = camY;
  lugs.forEach(l => { const a = ang(u + l.userData.j * P); l.position.set(LUG_R * Math.sin(a), 0, LUG_R * Math.cos(a)); l.rotation.y = a;
    l.visible = opt.allLugs ? true : Math.abs(l.userData.j) <= 1; });
  camCrown.rotation.y = ang(u) - ang(0); camToothA.position.set(0, 0.3, 0); camToothA.position.x = (RIN - 0.45) * Math.sin(ang(u) - ang(0) + 0.15); camToothA.position.z = (RIN - 0.45) * Math.cos(ang(u) - ang(0) + 0.15);
  const touch = camY + 0.34, rest = hY(RT + 40) + 0.34;
  plunger.position.y = Math.max(lerp(rest, touch, pTouch), touch) + (opt.plDy || 0);
  ribs.forEach(r => { let d = ((r.userData.c - u) % 1440 + 1440 + 720) % 1440 - 720;
    const o = opt.allRibs ? 1 : clamp01(1 - Math.max(0, d - 300, -170 - d) / 80); r.material.opacity = o * (opt.ribOp ?? 1); r.visible = r.material.opacity > 0.01;
    r.material.depthWrite = r.material.opacity > 0.9; });
}
function setTrail(KF, t0, t) {
  if (trailMesh) { mech.remove(trailMesh); trailMesh.geometry.dispose(); trailMesh = null; }
  if (t - t0 < 0.15) return; const pts = []; const N = Math.min(260, Math.ceil((t - t0) * 6) + 2);
  for (let j = 0; j <= N; j++) { const q = sample(KF, lerp(t0, t, j / N)); const a = ang(q.u); const v = new THREE.Vector3((LUG_R + 0.21) * Math.sin(a), hY(q.y), (LUG_R + 0.21) * Math.cos(a)); if (!pts.length || pts[pts.length - 1].distanceTo(v) > 0.004) pts.push(v); }
  if (pts.length < 2) return; trailMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.min(500, N * 2), 0.028, 6, false), trailMat); mech.add(trailMesh); }

// =====================================================================
// CABINET + CARD SLOT (payoff)
// =====================================================================
const cab = new THREE.Group(); scene.add(cab);
{ const back = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.8, 0.1), M.wood); back.position.z = -0.8; cab.add(back);
  for (const sx of [-1, 1]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.8, 1.7), M.wood); s.position.x = sx * 1.55; cab.add(s); }
  for (const sy of [-1, 1]) { const s = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 1.7), M.wood); s.position.y = sy * 1.85; cab.add(s); }
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.06, 1.5), M.wood); cab.add(shelf);
  for (let i = 0; i < 3; i++) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.6, 24), M.cam); cup.position.set(-0.9 + i * 0.9, 0.33, -0.1); cab.add(cup); }
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.5), M.dark); latch.position.set(1.3, 1.5, 0.5); cab.add(latch); }
const doorPivot = new THREE.Group(); doorPivot.position.set(-1.6, 0, 0.9); cab.add(doorPivot);
const door = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.8, 0.12), M.door); door.position.x = 1.6; doorPivot.add(door);
const cabLabelA = new THREE.Object3D(); cabLabelA.position.set(2.6, 1.0, 0.08); doorPivot.add(cabLabelA);
cab.visible = false;
const dev = new THREE.Group(); scene.add(dev);
{ const body = new THREE.Mesh(new THREE.BoxGeometry(5, 0.6, 3.4), M.dark); body.position.set(0, 0, -1.7); dev.add(body);
  const slotLip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.04), new THREE.MeshBasicMaterial({ color: 0x05080f })); slotLip.position.set(0, 0.02, 0.01); dev.add(slotLip); }
const sd = new THREE.Group(); dev.add(sd);
{ const c = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 1.6), M.card); sd.add(c);
  const lab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.065, 0.9), M.cam); lab.position.z = 0.25; sd.add(lab); }
const sdA = new THREE.Object3D(); sdA.position.set(0.55, 0.05, 0.6); sd.add(sdA);
dev.visible = false;

// =====================================================================
// OVERLAY
// =====================================================================
const ov = document.getElementById('ov');
function label(obj, txt, dx, dy, a) { if (a <= 0.01) return ''; const v = new THREE.Vector3(); obj.getWorldPosition(v); v.project(camera);
  const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H; let lx = x + dx, ly = y + dy;
  if (window.PW) { lx = Math.max(24, Math.min(W - 24 - (txt.length * 21 + 50), x + dx * 0.5)); ly = Math.max(580, Math.min(H - 800, ly)); }
  return `<svg class=lead style="opacity:${a}"><line x1="${x}" y1="${y}" x2="${lx}" y2="${ly + 26}"/><circle cx="${x}" cy="${y}" r="6"/></svg>` +
    `<div class=lab style="left:${lx}px;top:${ly}px;opacity:${a}">${txt}</div>`; }
const tag = txt => `<div class=tag>${txt}</div>`;
const hud = (tip, a) => a <= 0 ? '' : `<div class=hud style="opacity:${a}"><div class=h1>TIP</div><div class="h2 ${tip ? 'o' : ''}">${tip ? 'OUT' : 'IN'}</div></div>`;
const fadeDiv = o => o <= 0.001 ? '' : `<div class=fade style="opacity:${Math.min(1, o)}"></div>`;
function chips(t, items) { const vis = items.filter(c => t >= c[0]); if (!vis.length) return '';
  return `<div class=chips>${vis.map(([a, txt, cls]) => `<div class="chip ${cls || ''}" style="opacity:${seg(t, a, a + 0.25)};transform:translateY(${(1 - seg(t, a, a + 0.25)) * 14}px)">${txt}</div>`).join('')}</div>`; }
function big(html, a) { return a <= 0 ? '' : `<div class=big style="opacity:${a}">${html}</div>`; }
// captions: chunks of the current sentence with karaoke highlight
const CHUNKS = []; TM.forEach(s => { const ws = words(s); let cur = [];
  ws.forEach((w, i) => { cur.push(w); const brk = (cur.length >= Math.min(4, (window.CAPW || 8) - 1) && /[,:;]$/.test(w.w)) || cur.length >= (window.CAPW || 8) || i === ws.length - 1;
    if (brk) { CHUNKS.push({ a: cur[0].a, b: cur[cur.length - 1].b, ws: cur }); cur = []; } }); });
CHUNKS.forEach((c, i) => { const n = CHUNKS[i + 1]; c.hold = n && n.a - c.b < 0.5 ? n.a : c.b + 0.25; });
function captionAt(t) { const c = CHUNKS.find(c => t >= c.a - 0.05 && t < c.hold); if (!c) return '';
  return `<div class=cap>${c.ws.map(w => `<span class="${t >= w.a ? 'on' : ''}">${w.w}</span>`).join(' ')}</div>`; }

// =====================================================================
// PEN EVENTS (tip state + presses)
// =====================================================================
const PE = []; // [time, state, kind, dur]
const click = (t, s, slow = 1) => { PE.push([t, s, 'click', slow]); sfx(t + 0.17 * slow, 'click', 1); sfx(t + 0.45 * slow, 'click', 0.7); };
const slide = (t, s, d = 0.8) => PE.push([t, s, 'slide', d]);
const setS = (t, s) => PE.push([t, s, 'set', 0]);
function penState(t) { let st0 = 0, press = 0;
  for (const [a, s, k, d] of PE) {
    if (k === 'click') { press = Math.max(press, seg(t, a, a + 0.18 * d) - seg(t, a + 0.28 * d, a + 0.5 * d)); if (t >= a + 0.15 * d) st0 = s; }
    else if (k === 'slide') { if (t >= a) st0 = lerp(1 - s, s, seg(t, a, a + d)); }
    else if (t >= a) st0 = s; }
  return { out: st0, press }; }

// =====================================================================
// TIMELINE (all times from the narration)
// =====================================================================
function mechSfx(KF) { for (let i = 1; i < KF.length; i++) { const [t, u, y] = KF[i], pv = KF[i - 1];
  if (y === B + 40 && pv[2] !== B + 40) sfx(t, 'click', 0.6);
  if (y === B + 70 && pv[2] !== B + 70) sfx(t, 'click', 0.45);
  if (y === B - 43 && pv[2] !== B - 43) { sfx(t, 'click', 1.2); sfx(t, 'thump', 0.5); }
  if (y === RT + 40 && pv[2] === B - 100) { sfx(t, 'thump', 0.9); sfx(t, 'click', 0.8); } } }
// TIMELINE v3 (story rewrite). All times come from the narration.
// worn rib (for "why pens die"): the notch is worn into one smooth slope
const wornPoly = c => [[c + 20, RT], [c + 220, RT], [c + 220, B - 90], [c + 20, B]].reverse();
const wornRib = new THREE.Mesh(bentExtrude(wornPoly(720), 0.32, RIN), new THREE.MeshStandardMaterial({ color: 0x9a5a6a, roughness: 0.5, metalness: 0.1, emissive: 0xff2a3a, emissiveIntensity: 0 }));
mech.add(wornRib); wornRib.visible = false;
const aWorn = anchor(840, B - 40, RIN - 0.05);

const T = {};
const SEC = i => TM.find(x => x.sec === i).start;
T.open = 0; T.chal = SEC(1); T.trick = SEC(2); T.c1 = SEC(3); T.c2s = SEC(4); T.test = SEC(5); T.die = SEC(6); T.every = SEC(7); T.out = SEC(8);
T.end = TM[TM.length - 1].end + 3.2;
window.DURATION = Math.ceil(T.end * 10) / 10;

// ---------- pen events ----------
click(st('Click, the tip') - 0.05, 1); click(st('Click, it goes') - 0.05, 0);
click(wt('Every click is', 'push') - 0.1, 1); click(wt('Same thumb', 'thumb') - 0.1, 0); click(wt('Same thumb', 'direction') - 0.1, 1); click(wt('Same thumb', 'distance') - 0.1, 0);
click(wt('And yet the pen', 'opposite') - 0.1, 1); click(wt('And yet the pen', 'each') - 0.05, 0);
setS(T.chal - 0.6, 0); slide(wt('So when you click', 'hold') - 0.2, 1, 0.8);
setS(st('So these are the rules') - 0.5, 0); click(st('One button') - 0.1, 1); click(st('One direction') - 0.1, 0); click(st('The same push every') - 0.1, 1);
setS(st('Engineers solved') - 0.5, 0);
setS(st('One of the most famous') - 0.5, 0); click(st('So yes') + 0.6, 1, 2.2);

// ---------- mechanism keyframes ----------
const L = (p, w, n = 0) => wt(p, w, n);
const MK = [
  [T.c1, 0, RT + 40, 0],
  [L('The ribs act like', 'slide'), 0, RT + 40, 0], [L('The ribs act like', 'down') + 0.3, 0, RT + 100, 0], [L('The ribs act like', 'turn') - 0.4, 0, RT + 40, 0],
  [st('Now press.') + 0.1, 0, RT + 40, 0], [st('Now press.') + 0.9, 0, RT + 40, 1],
  [L('The button pushes the cam', 'until'), 0, RT + 40, 1], [L('The button pushes the cam', 'channel') + 0.4, 0, B + 40, 1],
  [L('And because the slanted', 'slides'), 0, B + 40, 1], [st('It turns.') + 0.9, 55, B + 70, 1],
  [st('The spring pushes everything') + 0.1, 55, B + 70, 1], [en('The spring pushes everything'), 55, B - 5, 1],
  [st('It hits the slanted'), 55, B - 5, 1], [L('It hits the slanted', 'stops') + 0.4, 119, B - 43, 0.4], [en('A dead end'), 119, B - 43, 0],
  [st('Press again') + 0.1, 119, B - 43, 0], [st('Press again') + 0.9, 119, B - 43, 1], [en('Same push as') + 0.2, 119, B + 40, 1],
  [L('The cam drops', 'teeth'), 119, B + 40, 1], [en('The cam drops'), 175, B + 70, 1],
  [st('Let go, and the bump'), 175, B + 70, 1], [en('Let go, and the bump'), 175, B - 26, 1],
  [st('But this time'), 175, B - 26, 1], [en('But this time'), 210, B - 61, 0.6], [en('It leads into'), 240, B - 100, 0.3],
  [st('The spring shoves'), 240, B - 100, 0.2], [st('The spring shoves') + 1.3, 240, RT + 40, 0],
];
const tEvery = st('Every click turns'), tMem = st("So that's the memory"), tAround = st('All the way around');
const RP = cycleKF(240, tEvery + 0.1, 3.6);
// the half-press test (starts where the replay ended: u=480, tip in)
const tHalf = st('Take any click pen'), tFull = st('Now press all'), tClick = st('Click.');
const TK = [
  [T.test - 0.5, 480, RT + 40, 0],
  [L('Take any click pen', 'slowly') - 0.2, 480, RT + 40, 0], [L('Take any click pen', 'slowly') + 0.5, 480, RT + 40, 1],
  [L('Take any click pen', 'little') + 0.4, 480, B - 150, 1], [L('Take any click pen', 'let') , 480, B - 150, 1],
  [en('Take any click pen') + 0.6, 480, RT + 40, 0],
  [tFull + 0.1, 480, RT + 40, 0], [tFull + 0.8, 480, RT + 40, 1], [tClick - 0.1, 480, B + 40, 1], [tClick + 0.5, 535, B + 70, 1],
  [tClick + 1.4, 535, B - 5, 1], [tClick + 2.4, 599, B - 43, 0.3], [tClick + 3.5, 599, B - 43, 0],
];
// a worn notch: the bump slides straight past it
const tWear = st('If a notch');
const WK = [
  [T.die - 0.5, 720, RT + 40, 0], [tWear - 0.2, 720, RT + 40, 0], [tWear + 0.5, 720, RT + 40, 1], [tWear + 1.5, 720, B + 40, 1], [tWear + 2.3, 775, B + 70, 1],
  [tWear + 3.0, 775, B + 1, 1], [L('If a notch', 'past') + 0.6, 935, B - 70, 0.4], [L('If a notch', 'next') + 0.3, 960, B - 100, 0.2], [L('If a notch', 'channel') + 0.9, 960, RT + 40, 0],
];
const QK = cycleKF(480, st('The shapes are different') - 0.2, 3.8);
mechSfx(MK); mechSfx(RP); mechSfx(TK); mechSfx(WK); mechSfx(QK);

// ---------- other sound events ----------
const hookPush1 = st('Push, and the hook'), hookPush2 = st('Pushing again');
sfx(hookPush1 + 0.9, 'click', 0.9); sfx(hookPush2 + 0.9, 'click', 0.9);
const cabPush = wt('Push-to-open', 'push') + 0.2, cardIn = st('Spring-loaded') + 0.2, cardRel = wt('Push once', 'again');
sfx(cabPush + 0.25, 'click', 0.8); sfx(cabPush + 0.6, 'whoosh', 0.5); sfx(cardIn + 0.7, 'click', 1); sfx(cardRel + 0.2, 'click', 0.9);
sfx(st('Here it is') + 0.1, 'whoosh', 0.7);
[T.chal, T.trick, T.c1, T.test, T.die, T.every, T.out].forEach(x => sfx(x - 0.9, 'whoosh', 0.8));
[st('To do that'), st('By the end'), st('Easy, right'), st('So these are the rules'), st('When you push something'), tAround, tMem, st('So how do you unlock'), st('One of the most famous'), st('So yes')].forEach(x => sfx(x - 0.3, 'whoosh', 0.45));

function look(px, py, pz, lx, ly, lz) { camera.position.set(px, py, pz); camera.lookAt(lx, ly, lz); }
function smoothAng(KF, t, win = 8) { let s = 0; for (let k = -8; k <= 8; k++) s += ang(sample(KF, t + k * win / 8).u); return s / 17; }
const ON = (t, a, d = 0.3) => seg(t, a, a + d);
const lst = (t, items) => `<div class=list>${items.filter(x => t >= x[0]).map(([a0, s]) => `<div style="opacity:${ON(t, a0)}"><i>✓</i>${s}</div>`).join('')}</div>`;

// the hook-latch drawing for the challenge
function hookDiagram(t) {
  const a = ON(t, st('Easy, right') - 0.2, 0.4);
  const p1 = hookPush1, p2 = hookPush2;
  let dy = 0;
  if (t >= p1) dy = lerp(0, 230, seg(t, p1 + 0.2, p1 + 0.8)) - lerp(0, 85, seg(t, p1 + 0.9, p1 + 1.3));
  if (t >= p2) dy = 145 + lerp(0, 90, seg(t, p2 + 0.2, p2 + 0.8)) - lerp(0, 90, seg(t, p2 + 0.9, p2 + 1.3));
  const hy = 330 + dy, top = 130 + dy;
  const locked = t >= st('Locked.'), stuck = t >= hookPush2 + 1.3;
  let s = `<div class=dim style="opacity:${0.85 * a}"></div><svg class=diag style="opacity:${a}">`;
  s += `<rect x="1100" y="120" width="40" height="800" fill="#2c4a78" stroke="#6f95cc" stroke-width="4"/>`;
  s += `<polygon points="1100,420 1030,500 1100,500" fill="#6f95cc"/>`; // catch: slanted top, flat bottom
  s += `<text x="1160" y="480" font-family="JetBrains Mono" font-weight="700" font-size="34" fill="#afc0d6">CATCH</text>`;
  // spring under the refill
  let zz = ''; const sy0 = top + 640, sy1 = 960; for (let i = 0; i <= 10; i++) zz += `${i % 2 ? 880 : 960},${lerp(sy0, sy1, i / 10)} `;
  s += `<polyline points="${zz}" fill="none" stroke="#e6ebf2" stroke-width="6"/>`;
  s += `<rect x="860" y="${top}" width="120" height="640" rx="14" fill="#cfd6e0"/>`;
  s += `<polygon points="980,${hy} 1060,${hy} 980,${hy + 70}" fill="#ff7a1a"/>`; // hook: flat top, slanted bottom
  s += `<text x="560" y="${hy + 40}" font-family="JetBrains Mono" font-weight="700" font-size="34" fill="#ff7a1a" opacity="${ON(t, wt('Put a little hook', 'hook'))}">HOOK →</text>`;
  if (t >= p1 && t < p1 + 1.3 || t >= p2 && t < p2 + 1.3) s += `<g><line x1="920" y1="${top - 150}" x2="920" y2="${top - 40}" stroke="#e6ebf2" stroke-width="10"/><polygon points="895,${top - 45} 945,${top - 45} 920,${top - 5}" fill="#e6ebf2"/><text x="960" y="${top - 90}" font-family="JetBrains Mono" font-weight="700" font-size="36" fill="#e6ebf2">PUSH</text></g>`;
  s += `</svg>`;
  if (locked && !stuck) s += `<div class=chips style="top:120px"><div class=chip>✓ LOCKED</div></div>`;
  if (stuck && t < st('To let go')) s += `<div class=chips style="top:120px"><div class="chip x">✗ STILL LOCKED</div></div>`;
  if (t >= st('To let go')) { const nx = t >= st('And a click pen has neither');
    s += `<div class=chips style="top:120px"><div class="chip ${nx ? 'x' : 'b'}">${nx ? '<s>SECOND BUTTON</s>' : 'SECOND BUTTON?'}</div><div class="chip ${nx ? 'x' : 'b'}" style="opacity:${ON(t, wt('To let go', 'twist'))}">${nx ? '<s>TWIST</s>' : 'TWIST?'}</div></div>`; }
  return s;
}

// generic enlarged-mechanism view
function mechView(KF, t, o = {}) {
  mech.visible = true; const q = sample(KF, t);
  setMech(q.u, q.y, q.p, { allRibs: o.all, allLugs: o.all });
  if (o.trail0 !== undefined) { setTrail(KF, o.trail0, t); if (trailMesh) trailMesh.visible = true; }
  const a = smoothAng(KF, t, o.win || 8) + 0.1, d = o.d || 7.6;
  look(Math.sin(a) * d, o.h || 1.2, Math.cos(a) * d, 0, 0.62, 0);
  return q;
}

window.renderFrame = function (t) {
  let html = '';
  for (let i = 0; i < dustN; i++) { const [x, y, z] = dustSeed[i]; dustPos[i * 3] = x + Math.sin(t * 0.2 + i) * 0.3; dustPos[i * 3 + 1] = y + ((t * 0.08 + i * 0.37) % 1) * 0.6; dustPos[i * 3 + 2] = z; }
  dustGeo.attributes.position.needsUpdate = true;
  pen.visible = mech.visible = cab.visible = dev.visible = paper.visible = false; grid.visible = true;
  pen.rotation.set(0, 0, 0); penArrow.visible = upArrow.visible = mechArrow.visible = pointer.visible = false;
  M.spring.emissiveIntensity = 0; plCrownMat.emissiveIntensity = 0; camCrownMat.emissiveIntensity = 0; ribs.forEach(r => r.material.emissiveIntensity = 0);
  markers.forEach(m => m.visible = false); pedestal.visible = false; shell.visible = shellEdge.visible = true; plunger.visible = true; refillM.visible = true;
  wornRib.visible = false; if (trailMesh) trailMesh.visible = false;
  let fade = 0; const fin = (a, d = 0.6) => fade = Math.max(fade, 1 - seg(t, a, a + d)), fout = (b, d = 0.6) => fade = Math.max(fade, seg(t, b - d, b));
  const ps = penState(t);
  const penShot = (xray, explode = 0, spin = 0) => { pen.visible = true; poseP(ps.out, ps.press, explode, spin, xray); };
  const upd = () => { scene.updateMatrixWorld(); camera.updateMatrixWorld(); };

  if (t < T.chal - 0.5) {
    // ================= 1. COLD OPEN =================
    const tB = st("Here's what's strange"), tC = st('To do that'), tD = st('So where is'), tE = st('By the end');
    fin(0, 0.8);
    if (t < tB) { penShot(0); const k = seg(t, 0, tB); look(lerp(-2.5, 1.5, k), lerp(5.0, 2.6, k), lerp(21, 15.5, k), lerp(-0.5, 0, k), lerp(0.4, 0, k), 0);
      html += hud(ps.out > 0.5, ON(t, st('Click, the tip'))); }
    else if (t < tC) { penShot(0); const k = seg(t, tB, tC); look(lerp(9.5, 8.4, k), lerp(2.4, 1.6, k), lerp(7.5, 5.8, k), lerp(5.6, 6.0, k), 0, 0); upd();
      html += hud(ps.out > 0.5, 1);
      html += label(btnTop, 'SAME PUSH', -420, -230, ON(t, wt('Every click is', 'same')));
      if (t < st('And yet the pen')) html += chips(t, [[wt('Same thumb', 'thumb'), 'SAME THUMB'], [wt('Same thumb', 'direction'), 'SAME DIRECTION'], [wt('Same thumb', 'distance'), 'SAME DISTANCE']]);
      else html += chips(t, [[wt('And yet the pen', 'opposite'), 'CLICK → TIP OUT'], [wt('And yet the pen', 'each'), 'SAME CLICK → TIP IN', 'b']]);
      fin(tB, 0.35); }
    else if (t < tD) { penShot(0); look(0.5, 1.5, 18, 0.5, 0, 0); html += '<div class=dim></div>' + big('IT HAS TO <b>REMEMBER</b>', ON(t, tC)) ;
      html += big('<div style="margin-top:250px;font-size:48px;color:#afc0d6;font-family:JetBrains Mono;letter-spacing:4px">WHAT IT DID LAST TIME</div>', ON(t, wt('To do that', 'last'))); fin(tC, 0.3); }
    else if (t < tE) { penShot(seg(t, tD, tD + 1.4)); const k = seg(t, tD, tE); const a = lerp(-0.5, 0.45, k);
      look(Math.sin(a) * 16 + 0.5, lerp(3.2, 2.2, k), Math.cos(a) * 13, 0.5, 0, 0); html += tag('X-RAY VIEW');
      M.spring.emissiveIntensity = 0.8 * ON(t, wt('Just a few pieces', 'spring'));
      html += chips(t, [[st("There's no battery"), '<s>BATTERY</s>', 'x'], [st('No chip'), '<s>CHIP</s>', 'x'], [st('No electronics'), '<s>ELECTRONICS</s>', 'x']]);
      if (t >= st('Just a few pieces')) html = html.replace(/<div class=chips>.*?<\/div><\/div>/s, '') + chips(t, [[st('Just a few pieces'), 'JUST PLASTIC + A SPRING']]);
      fin(tD, 0.35); }
    else { penShot(1); const a = 0.3 + (t - tE) * 0.03; look(Math.sin(a) * 15 + 1, 2.2, Math.cos(a) * 15, 1, 0, 0);
      html += `<div class=dim style="opacity:${0.8 * ON(t, tE)}"></div>`;
      html += `<div class=big style="opacity:${ON(t, tE)};justify-content:flex-start;padding-top:250px"><small style="margin:0 0 40px">BY THE END OF THIS VIDEO</small>
        <div style="font-size:76px;opacity:${ON(t, wt('By the end', 'test'))}">① <b>THE LIGHT-PRESS TEST</b></div>
        <div style="font-size:76px;margin-top:26px;opacity:${ON(t, wt("And you'll know why", 'stop'))}">② WHY CLICK PENS <b>DIE</b></div></div>`;
      fin(tE, 0.3); }
    fout(T.chal - 0.5, 0.5);
  } else if (t < T.trick - 0.5) {
    // ================= 2. THE CHALLENGE =================
    fin(T.chal - 0.5, 0.6);
    const tEasy = st('Easy, right'), tRules = st('So these are the rules'), tEng = st('Engineers solved');
    if (t < tEasy) { penShot(1); const k = seg(t, T.chal - 0.5, tEasy); look(lerp(-1.5, -2.6, k), lerp(1.6, 1.1, k), lerp(16, 13, k), lerp(-0.5, -1.6, k), 0, 0); upd();
      html += chips(t, [[T.chal + 0.3, 'PAUSE. HOW WOULD YOU DO IT?']]).replace('<div class=chips>', t > st('Inside the pen') ? '<div class=chips style="display:none">' : '<div class=chips>');
      M.spring.emissiveIntensity = 0.9 * ON(t, wt('Inside the pen', 'spring'));
      penArrow.visible = t > wt('Inside the pen', 'always') - 0.2; penArrow.position.set(-3.6 - 0.85 * ps.out, 0.9, 0); penArrow.scale.setScalar(1.2 + 0.15 * Math.sin(t * 6)); M.arrow.opacity = ON(t, wt('Inside the pen', 'always') - 0.2, 0.4);
      html += tag('X-RAY VIEW') + hud(ps.out > 0.5, 1);
      html += label(springMid, 'SPRING', -120, 170, ON(t, wt('Inside the pen', 'spring')));
      html += label(penArrow, 'ALWAYS PUSHING THE TIP IN', 60, -200, M.arrow.opacity);
      html += label(tipAnchor, 'HOLD IT OUT HERE', -80, 160, ON(t, wt('So when you click', 'hold'))); }
    else if (t < tRules) { penShot(1); look(0.5, 1.5, 18, 0.5, 0, 0); html += hookDiagram(t); }
    else if (t < tEng) { penShot(0); const k = seg(t, tRules, tEng); look(lerp(10.5, 9.8, k), lerp(3.4, 3.0, k), lerp(6, 5.2, k), 6.2, 0, 0); upd();
      html += `<div class=dim style="opacity:${0.55 * ON(t, tRules)}"></div>` + `<div class=big style="justify-content:flex-start;align-items:flex-end;padding:90px 120px 0 0;font-size:40px;opacity:${ON(t, tRules)}"><small>THE RULES</small></div>`;
      html += lst(t, [[st('One button'), 'One button'], [st('One direction'), 'One direction'], [st('The same push every'), 'The same push, every time'], [st('It has to grab'), 'Grab, let go, grab… forever'],
        [wt('And it has to survive', 'survive'), 'Thousands of clicks'], [wt('And it has to survive', 'cheap'), 'Almost free to make']]);
      fin(tRules, 0.35); }
    else { const hi = st('Here it is'); penShot(1, 0, seg(t, hi, hi + 1.4) * Math.PI * 0.66);
      const k = seg(t, tEng, hi + 0.6); look(lerp(9, 7.2, k), lerp(2.6, 1.3, k), lerp(9, 4.4, k), lerp(4.6, 5.7, k), 0, 0); upd(); html += tag('X-RAY VIEW');
      html += label(camBody, 'THE CAM', -380, -200, ON(t, hi + 0.2)); fin(tEng, 0.35); }
    fout(T.trick - 0.5, 0.5);
  } else if (t < T.c1 - 0.5) {
    // ================= 3. THE TRICK =================
    fin(T.trick - 0.5, 0.6);
    const tBtn = st('The button, with a row'), tCam = st('A small part right under'), tBar = st('And inside the barrel'), tSl = st('Slopes, everywhere'), tDiag = st('When you push something');
    if (t < tBtn) { const k = seg(t, T.trick, tBtn); penShot(1, seg(t, T.trick + 0.8, T.trick + 2.6), seg(t, T.trick + 1, tBtn) * 1.2);
      look(lerp(3, 8.2, k), lerp(2.6, 2.0, k), lerp(12, 6.5, k), lerp(3, 7.2, k), lerp(0, -0.3, k), 0); html += tag('X-RAY VIEW'); upd();
      html += chips(t, [[wt('Take the top', 'three'), '3 PIECES']]); fout(tBtn, 0.35); }
    else {
      mech.visible = true; fin(tBtn, 0.35);
      setMech((t - tBtn) * 8, B + 260, 0, { plDy: 2.2 - 1.0 * seg(t, tSl, tSl + 1.0), ribOp: lerp(0.18, 1, seg(t, tBar, tBar + 0.8)), allLugs: true });
      refillM.visible = false; shell.visible = shellEdge.visible = t > tBar; html += tag('ENLARGED');
      let cp, cl; const plY = plunger.position.y;
      if (t < tCam) { const k = seg(t, tBtn, tCam); cp = [Math.sin(0.5) * lerp(10, 8.8, k), plY + 0.6, Math.cos(0.5) * lerp(10, 8.8, k)]; cl = [0, plY + 0.9, 0];
        plCrownMat.emissiveIntensity = 0.8 * ON(t, wt('The button, with a row', 'slanted'), 0.5); }
      else if (t < tBar) { const k = seg(t, tCam, tCam + 1.5); const a = lerp(0.5, -0.2, seg(t, tCam, tBar)); const cy = mcam.position.y;
        cp = [Math.sin(a) * 7.5, lerp(plY - 0.3, cy + 1.6, k), Math.cos(a) * 7.5]; cl = [0, lerp(plY + 0.6, cy - 0.2, k), 0];
        camCrownMat.emissiveIntensity = 0.8 * ON(t, wt('A small part right under', 'slanted'), 0.5); }
      else { const k = seg(t, tBar, tBar + 2.0); const a = lerp(-0.2, 0.35, seg(t, tBar, tDiag));
        const d = lerp(7.5, 11, k); cp = [Math.sin(a) * d, lerp(mcam.position.y + 1.6, 2.2, k), Math.cos(a) * d]; cl = [0, lerp(mcam.position.y - 0.2, 0.6, k), 0];
        const pulse = t > tSl ? 0.6 + 0.4 * Math.sin((t - tSl) * 6) : 0;
        if (t > tSl) { plCrownMat.emissiveIntensity = pulse; camCrownMat.emissiveIntensity = pulse; }
        ribs.forEach(r => r.material.emissiveIntensity = t > tSl ? pulse * 0.7 : 0.18 * ON(t, wt('And inside the barrel', 'ribs'), 0.5)); }
      look(...cp, ...cl); upd();
      if (t < tCam) { html += label(plTopA, 'THE BUTTON', 120, -120, ON(t, tBtn + 0.3));
        html += label(plToothA, 'SLANTED TEETH', 180, 90, ON(t, wt('The button, with a row', 'slanted'))); }
      else if (t < tBar) { html += label(mcBody, 'THE CAM', -520, -60, ON(t, wt('A small part right under', 'cam')));
        html += label(camToothA, 'SLANTED TEETH', 160, -170, ON(t, wt('A small part right under', 'slanted')));
        html += label(lugs[0], 'BUMPS', 200, 80, ON(t, wt('A small part right under', 'bumps'))); }
      else if (t < tSl) { html += label(aRib, 'RIBS', -420, -120, ON(t, wt('And inside the barrel', 'ribs')));
        html += label(aSlope, 'ANGLED ENDS', 220, 90, ON(t, wt('And inside the barrel', 'angle'))); }
      else if (t < tDiag) html += chips(t, [[tSl, 'SLOPES, EVERYWHERE'], [st("And that's the secret"), 'THE SECRET']]);
      if (t >= tDiag - 0.3) { const tSide = st('It slides sideways'), tRound = st('And in a round pen'), tSpin = st('Your straight push');
        const p = seg(t, tSide - 0.2, tSide + 1.6), a = ON(t, tDiag - 0.3);
        const bx = 760 + p * 300, by = 520 + (bx - 600) * 0.5 - 4;
        html += `<div class=dim style="opacity:${a}"></div><svg class=diag style="opacity:${a * (1 - ON(t, tRound - 0.2, 0.4))}">
          <polygon points="600,520 1320,880 600,880" fill="#2c4a78" stroke="#6f95cc" stroke-width="4"/>
          <g transform="translate(${bx},${by}) rotate(26.6)"><rect x="-90" y="-150" width="180" height="150" rx="10" fill="#ff7a1a"/></g>
          <g opacity="${ON(t, wt('When you push something', 'straight'), 0.4)}"><line x1="${bx + 20}" y1="${by - 330}" x2="${bx + 20}" y2="${by - 200}" stroke="#e6ebf2" stroke-width="10"/><polygon points="${bx - 8},${by - 205} ${bx + 48},${by - 205} ${bx + 20},${by - 165}" fill="#e6ebf2"/>
          <text x="${bx + 70}" y="${by - 270}" font-family="JetBrains Mono" font-weight="700" font-size="40" fill="#e6ebf2">STRAIGHT PUSH</text></g>
          <g opacity="${ON(t, tSide + 0.6, 0.4)}"><line x1="1150" y1="560" x2="1400" y2="560" stroke="#ff7a1a" stroke-width="10"/><polygon points="1395,535 1395,585 1440,560" fill="#ff7a1a"/>
          <text x="1150" y="530" font-family="JetBrains Mono" font-weight="700" font-size="40" fill="#ff7a1a">SIDEWAYS</text></g></svg>`;
        if (t >= tRound - 0.2) { const k = ON(t, tRound - 0.2, 0.4), r = (t - tRound) * 1.6;
          html += `<svg class=diag style="opacity:${k}"><ellipse cx="960" cy="560" rx="330" ry="120" fill="none" stroke="#2c4a78" stroke-width="40"/>
            <ellipse cx="960" cy="560" rx="330" ry="120" fill="none" stroke="#ff7a1a" stroke-width="12" stroke-dasharray="380 1400" stroke-dashoffset="${-r * 300}"/>
            <rect x="${960 + 330 * Math.cos(r) - 40}" y="${560 + 120 * Math.sin(r) - 40}" width="80" height="80" rx="8" fill="#ff7a1a"/></svg>`;
          html += big(`<div style="margin-top:560px;font-size:90px">PUSH → <b>SPIN</b></div>`, ON(t, tSpin)); }
      }
    }
    fout(T.c1 - 0.5, 0.5);
  } else if (t < T.test - 0.5) {
    // ================= 4 + 5. CLICK ONE / CLICK TWO =================
    fin(T.c1 - 0.5, 0.6);
    const inPattern = t >= tAround - 0.2 && t < tEvery, inReplay = t >= tEvery && t < tMem, inPos = t >= tMem;
    let KF = MK; if (inReplay || inPos) KF = RP;
    mech.visible = true; const q = sample(KF, t);
    setMech(q.u, q.y, q.p, { allRibs: inPattern || inPos, allLugs: inPattern || inPos });
    const tip = tipOutAt(q.y) || (KF === MK && t > L('It hits the slanted', 'stops') && t < st('Press again') + 1);
    if (!inPattern && !inPos) { setTrail(KF, KF === MK ? L('The ribs act like', 'turn') : tEvery, t); if (trailMesh) trailMesh.visible = true; }
    html += tag('INSIDE THE BARREL · ENLARGED');
    if (inPos) { plunger.visible = false; shell.visible = shellEdge.visible = false; }
    if (inPattern) { const k = seg(t, tAround - 0.2, tAround + 1.5); const a = smoothAng(MK, tAround) + 0.1 + seg(t, tAround, tEvery) * Math.PI * 0.9;
      const d = lerp(7.6, 9.5, k); look(Math.sin(a) * d, lerp(1.2, 5.8, k), Math.cos(a) * d, 0, lerp(0.62, 0.3, k), 0);
      const ws = words(S('All the way around')).filter(w => /^(notch|channel)/i.test(w.w));
      markers.forEach(m => { const ta = ws.length ? ws[m.userData.kind === 'n' ? 0 : 1].a : tAround; m.visible = t > ta; m.material.opacity = ON(t, ta); });
      html += chips(t, ws.map(w => [w.a, w.w.replace(/[,.:]/g, '').toUpperCase(), /^channel/i.test(w.w) ? 'b' : '']));
    } else if (inPos) { const k = seg(t, tMem, tMem + 1.6); const a = smoothAng(RP, t) + 0.1;
      look(lerp(Math.sin(a) * 7.6, 0.01, k), lerp(1.2, 8.5, k), lerp(Math.cos(a) * 7.6, 0.6, k), 0, 0.3, 0);
      pointer.visible = t > tMem + 1.0; const la = ang(q.u); pointer.position.set(0, mcam.position.y + 0.5, 0);
      pointer.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.sin(la), 0, Math.cos(la))); pointer.scale.setScalar(1.4); M.arrow.opacity = ON(t, tMem + 1.0, 0.4);
      html += chips(t, [[st('Not a chip'), '<s>CHIP</s>', 'x'], [st('A position'), 'A POSITION']]);
      html += big('<div style="margin-top:620px;font-size:88px">POSITION = <b>MEMORY</b></div>', ON(t, st('Where the cam is pointing')));
      html += hud(tipOutAt(q.y), 1);
    } else {
      const a = smoothAng(KF, t, inReplay ? 3 : 8) + 0.1, d = inReplay ? 8.4 : 7.6;
      look(Math.sin(a) * d, inReplay ? 1.6 : 1.2, Math.cos(a) * d, 0, 0.62, 0);
      html += hud(tip, 1);
      if (inReplay) html += chips(t, [[tEvery + 0.2, 'CLICK: LOCK'], [tEvery + 0.2 + 3.8 * 3.6 / 6.9, 'CLICK: RELEASE', 'b']]);
    }
    upd();
    if (!inPattern && !inPos && !inReplay) {
      const lb = (o, txt, dx, dy, a0, a1) => { if (t > a0 && t < a1) html += label(o, txt, dx, dy, seg(t, a0, a0 + 0.3) - seg(t, a1 - 0.3, a1)); };
      lb(lugs[0], 'CAM BUMP', -440, 90, L("Let's follow", 'bumps'), st('Now press.') + 0.6);
      lb(aChan, 'CHANNEL', 230, -170, L('At rest', 'channel'), st('Now press.') + 0.6);
      lb(aRib, 'RIB', -360, -150, L('At rest', 'ribs'), st('Now press.') + 0.6);
      lb(aNotch, 'NOTCH', 240, -60, L('It hits the slanted', 'notch'), st('A dead end'));
      lb(aNotch, 'DEAD END', 240, -60, st('A dead end'), st("That's the lock"));
      lb(lugs[0], 'TURNS A FEW DEGREES', -560, 110, st('It turns.'), en('Just a few degrees') + 0.4);
      if (t > st("That's the lock") && t < st('So how do you unlock')) html += chips(t, [[st("That's the lock"), 'LOCKED']]);
      const sp = st("And here's the clever part"), sp1 = en('The harder it pushes');
      if (t > sp && t < sp1 + 0.6) { mechArrow.visible = true; const la = ang(q.u); mechArrow.position.set(LUG_R * Math.sin(la), mcam.position.y - 1.25, LUG_R * Math.cos(la));
        mechArrow.rotation.set(0, 0, 0); mechArrow.scale.setScalar(1.1 + 0.12 * Math.sin(t * 7)); M.arrow.opacity = ON(t, sp, 0.4) * (1 - ON(t, sp1, 0.5));
        html += label(mechArrow, 'SPRING PUSHES IT INTO THE NOTCH', -820, -260, M.arrow.opacity); }
      const un = st('So how do you unlock'), ex = st("You'd expect"), no = st("There isn't one");
      if (t >= un && t < st('Press again')) { html += `<div class=dim style="opacity:${0.6 * ON(t, un)}"></div>`;
        html += big('SO HOW DO YOU <b>UNLOCK</b> IT?', ON(t, un) * (1 - ON(t, ex - 0.2)));
        if (t >= ex - 0.2) html += big(t < no ? 'A SECOND MECHANISM?' : '<s style="text-decoration-color:#ff4d5e;text-decoration-thickness:8px">A SECOND MECHANISM</s>', ON(t, ex - 0.2)); }
      lb(aChan, 'OPEN CHANNEL', 230, -170, st('It leads into'), en('The spring shoves') + 0.3);
    }
    if (t >= tAround - 0.6 && t < tAround + 0.2) fade = Math.max(fade, t < tAround - 0.2 ? seg(t, tAround - 0.6, tAround - 0.2) : 1 - seg(t, tAround - 0.2, tAround + 0.2));
    if (t >= tEvery - 0.4 && t < tEvery + 0.4) fade = Math.max(fade, t < tEvery ? seg(t, tEvery - 0.4, tEvery) : 1 - seg(t, tEvery, tEvery + 0.4));
    fout(T.test - 0.5, 0.5);
  } else if (t < T.die - 0.5) {
    // ================= 6. THE LIGHT-PRESS TEST =================
    fin(T.test - 0.5, 0.6);
    const q = mechView(TK, t, { trail0: tFull, win: 3, d: 8.0, h: 1.4 }); upd();
    html += tag('THE LIGHT-PRESS TEST') + hud(tipOutAt(q.y), 1);
    // the bottom edge of the ribs as a dashed guide
    if (t > L('Take any click pen', 'little') - 0.5 && t < tFull) html += label(lugs[0], 'LIGHT PRESS', -440, 100, ON(t, L('Take any click pen', 'little') - 0.5));
    html += chips(t, [[st('Nothing happens'), 'NOTHING HAPPENS']].filter(x => t < tFull));
    if (t >= st("That's because the bump") && t < tFull) html += label(lugs[0], 'STILL INSIDE ITS CHANNEL', 240, -230, ON(t, st("That's because the bump")));
    if (t >= tFull) html += chips(t, [[tFull, 'FULL PRESS'], [tClick, 'CLICK!']]);
    if (t >= st('That click is')) html += label(lugs[0], 'ESCAPES · TURNS · LOCKS', -600, -160, ON(t, st('That click is')));
    fout(T.die - 0.5, 0.5);
  } else if (t < T.every - 0.5) {
    // ================= 7. WHY PENS DIE =================
    fin(T.die - 0.5, 0.6);
    const q = mechView(WK, t, { trail0: tWear - 0.2, win: 3, d: 8.0, h: 1.4 });
    ribs.forEach(r => { if (r.userData.c === 840) r.visible = false; }); wornRib.visible = true;
    wornRib.material.emissiveIntensity = 0.5 * ON(t, st('Everything depends'), 0.5) * (0.75 + 0.25 * Math.sin(t * 5)); upd();
    html += tag('INSIDE THE BARREL · ENLARGED') + hud(tipOutAt(q.y), 1);
    html += label(aWorn, 'WORN NOTCH', 260, -40, ON(t, wt('If a notch', 'wears')));
    html += chips(t, [[st('Everything depends'), 'TINY SLOPES, EXACT SHAPES'], [st("The pen can't lock"), "✗ CAN'T LOCK", 'x']]);
    fout(T.every - 0.5, 0.5);
  } else if (t < T.out - 0.5) {
    // ================= 8. EVERYWHERE + CALLBACK =================
    fin(T.every - 0.5, 0.6);
    const tCard = st('Spring-loaded'), tSame = st('The shapes are different'), tJot = st('One of the most famous'), tYes = st('So yes');
    if (t < tCard - 0.3) { cab.visible = true; cab.position.set(0, -0.3, 0);
      const push = seg(t, cabPush, cabPush + 0.25) - seg(t, cabPush + 0.3, cabPush + 0.45);
      door.position.z = -0.07 * push; doorPivot.rotation.y = -1.45 * seg(t, cabPush + 0.5, cabPush + 1.3);
      const k = seg(t, T.every - 0.5, tCard); look(lerp(3.5, 5.2, k), lerp(1.6, 1.0, k), lerp(12, 8.6, k), 0.4, -0.2, 0); upd();
      html += label(cabLabelA, 'PUSH-TO-OPEN', 120, -200, ON(t, st('Push-to-open')));
      fout(tCard - 0.3, 0.3); }
    else if (t < tSame - 0.3) { dev.visible = true; dev.position.set(0, -0.5, 0);
      const inn = seg(t, cardIn, cardIn + 0.6);
      sd.position.set(0, 0, t < cardRel - 0.1 ? lerp(1.6, 0.25, inn) - 0.12 * (seg(t, cardIn + 0.6, cardIn + 0.7) - seg(t, cardIn + 0.75, cardIn + 0.9))
        : lerp(0.25 - 0.2 * seg(t, cardRel - 0.1, cardRel + 0.15), 1.15, seg(t, cardRel + 0.25, cardRel + 0.55)));
      const k = seg(t, tCard - 0.3, tSame); look(lerp(2.5, 3.6, k), lerp(4.2, 3.4, k), lerp(7.5, 6.6, k), 0, -0.4, -0.3); upd();
      html += label(sdA, 'MEMORY CARD', 140, -200, ON(t, tCard));
      html += chips(t, [[wt('Push once', 'lock') - 0.3, 'PUSH → LOCK'], [cardRel, 'PUSH → RELEASE', 'b']]);
      fin(tCard - 0.3, 0.3); fout(tSame - 0.3, 0.3); }
    else if (t < tJot - 0.4) { const q = mechView(QK, t, { trail0: tSame - 0.2, win: 3, d: 8.4, h: 1.6 }); upd(); html += hud(tipOutAt(q.y), 1);
      html += chips(t, [[wt('The shapes are different', 'idea'), 'SAME IDEA']]); fin(tSame - 0.3, 0.3); fout(tJot - 0.4, 0.4); }
    else if (t < tYes - 0.3) { penShot(0); const k = seg(t, tJot - 0.4, tYes); const a = lerp(-0.35, 0.3, k); look(Math.sin(a) * 15 + 3, lerp(3.4, 2.2, k), Math.cos(a) * 15, 3.2, -0.6, 0);
      fin(tJot - 0.4, 0.4);
      const a1 = wt('One of the most famous', 'Jotter'), a2 = wt('One of the most famous', 'reportedly');
      html += `<div class=stat style="opacity:${seg(t, a1 - 0.6, a1 - 0.2)}"><div class=y>1954</div><div class=n>PARKER JOTTER</div>
        <div style="opacity:${ON(t, a2)}"><div class=s>750,000,000+</div><div class=r>PENS SOLD (REPORTED)</div></div></div>`;
      fout(tYes - 0.3, 0.3); }
    else { const sp = st('So yes') + 0.6; penShot(seg(t, tYes, tYes + 1.5), 0, seg(t, sp, sp + 2.2) * Math.PI / 6);
      const k = seg(t, tYes - 0.3, T.out - 0.5); look(lerp(1, 7.6, k), lerp(2.6, 1.4, k), lerp(16, 4.8, k), lerp(0, 5.6, k), 0, 0); upd();
      const tm = st("It's made of slopes");
      html += `<div class=dim style="opacity:${0.5 * ON(t, tm)}"></div>` + big('MADE OF <b>SLOPES</b>', ON(t, tm));
      fin(tYes - 0.3, 0.3); }
    fout(T.out - 0.5, 0.6);
  } else {
    // ================= 9. OUTRO =================
    mech.visible = true; pedestal.visible = true; shell.visible = shellEdge.visible = false; plunger.visible = false; refillM.visible = false;
    setMech((t - T.out) * 30, B + 120, 0, { allLugs: true, ribOp: 0 }); ribs.forEach(r => r.visible = false); mcam.position.y = 0.05;
    const a = 0.6 + (t - T.out) * 0.06; look(Math.sin(a) * 9, 3.4, Math.cos(a) * 9, 0, -0.2, 0);
    html += `<div class=endc style="opacity:${seg(t, T.out - 0.3, T.out + 0.4)}"><img src="icon.png"><div class=t>THE CLEVER <b>PART</b></div><div class=nx>NEXT WEEK</div><div class=q>Why your seatbelt locks the instant you brake</div><div class=sub>SUBSCRIBE</div></div>`;
    fin(T.out - 0.5, 0.6); fout(T.end, 1.2);
  }
  if (t < T.out - 0.5 && !window.NOCAP) html += captionAt(t);
  if (window.NOCAP) html = html.replace(/<div class=tag>.*?<\/div>/, "").replace(/<svg class=lead.*?<\/svg>/gs, "").replace(/<div class=lab[^>]*>[^<]*<\/div>/g, "");
  html += fadeDiv(fade);
  ov.innerHTML = html;
  renderer.render(scene, camera);
};
