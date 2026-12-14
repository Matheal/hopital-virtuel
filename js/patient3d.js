// Patient 3D : visage réaliste animé (Three.js + modèle « Face Cap » à 52 expressions).
// Expose window.Patient3D.mount(container, look) → { update(state), talk(on), talkFor(ms), dispose() }
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from '../vendor/three/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from '../vendor/three/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from '../vendor/three/jsm/environments/RoomEnvironment.js';

const MODEL = 'models/facecap.glb';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;

let sharedKtx = null;
function supported() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

function mount(container, look = {}) {
  if (!supported()) return null;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xfff4e8, 1.1); key.position.set(1.5, 2, 3); scene.add(key);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);

  let head = null, eyes = [], dict = null, infl = null, mat = null, baseColor = null, baseRough = 0.6, root = null, rootRot = null;
  let alive = true, raf = 0;

  // État reçu du jeu
  const st = { sev: 'ok', spo2: 98, pas: 120, fr: 16, fc: 80, temp: 37, gcs: 15, arrest: false, pain: look.pain || 0, relieved: false, stabilized: false };
  // Valeurs lissées
  const sm = { pain: 0, fear: 0, drowsy: 0, cyan: 0, pale: 0, flush: 0, sweat: 0, dysp: 0, dead: 0 };
  let talking = false, talkUntil = 0, nextBlink = 1.5, blinkT = -1, gaze = { x: 0, y: 0, tx: 0, ty: 0, next: 2 };

  if (!sharedKtx) {
    sharedKtx = new KTX2Loader().setTranscoderPath('vendor/three/jsm/libs/basis/');
  }
  sharedKtx.detectSupport(renderer);
  new GLTFLoader().setKTX2Loader(sharedKtx).setMeshoptDecoder(MeshoptDecoder).load(MODEL, gltf => {
    if (!alive) return;
    root = gltf.scene;
    root.traverse(o => {
      if (!o.isMesh) return;
      if (o.morphTargetDictionary && Object.keys(o.morphTargetDictionary).length > 40) {
        head = o; dict = o.morphTargetDictionary; infl = o.morphTargetInfluences;
        // Matériau propre à la peau, pour pouvoir la teinter sans teinter les yeux ni les dents
        o.material = o.material.clone(); mat = o.material;
        baseColor = new THREE.Color(look.skin || '#f0c2a6'); baseRough = mat.roughness ?? 0.6;
      }
    });
    eyes = ['grp_eyeLeft', 'grp_eyeRight'].map(n => root.getObjectByName(n)).filter(Boolean);
    scene.add(root);
    // Cadrage du visage
    const box = new THREE.Box3().setFromObject(head || root);
    const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    const dist = (size.y * 0.5) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.set(center.x + size.x * 0.12, center.y + size.y * 0.04, center.z + dist);
    camera.lookAt(center.x, center.y - size.y * 0.02, center.z);
    camera.near = dist / 20; camera.far = dist * 10; camera.updateProjectionMatrix();
    const tr = root.getObjectByName('grp_transform') || root;
    rootRot = { obj: tr, base: tr.rotation.clone() };
    container.classList.add('ready');
  }, undefined, err => { console.warn('Patient 3D indisponible', err); container.classList.add('failed'); });

  function set(name, v) { const i = dict?.[name]; if (i != null) infl[i] = clamp(v); }

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();

  let last = performance.now(), elapsed = 0;
  let breath = 0, speakPhase = 0;
  function frame() {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    const now = performance.now(), dt = Math.min((now - last) / 1000, 0.1), t = (elapsed += dt); last = now;
    if (!head) { renderer.render(scene, camera); return; }

    // ── Cibles à partir des constantes ──
    const k = 1 - Math.exp(-dt * 1.2);
    const painT = st.arrest ? 0 : st.pain * (st.relieved ? 0.3 : 1) * (st.stabilized ? 0.7 : 1);
    sm.pain = lerp(sm.pain, painT, k);
    sm.fear = lerp(sm.fear, st.arrest ? 0 : st.sev === 'critical' ? 0.8 : st.sev === 'warn' ? 0.3 : 0, k);
    sm.drowsy = lerp(sm.drowsy, st.arrest ? 0 : clamp((14 - st.gcs) / 5) * 0.8 + clamp((75 - st.pas) / 25) * 0.5, k);
    sm.cyan = lerp(sm.cyan, clamp((93 - st.spo2) / 13), k);
    sm.pale = lerp(sm.pale, st.arrest ? 1 : clamp((105 - st.pas) / 35), k);
    sm.flush = lerp(sm.flush, (look.flush || 0) * (st.stabilized ? 0.15 : 1) + clamp((st.temp - 38) / 2) * 0.45, k);
    sm.sweat = lerp(sm.sweat, clamp((100 - st.pas) / 25) + (look.sweat || 0) * (st.stabilized ? 0.2 : 1) + clamp((st.temp - 38.5) / 1.5) * 0.5, k);
    sm.dysp = lerp(sm.dysp, st.arrest ? 0 : clamp((st.fr - 20) / 14), k);
    sm.dead = lerp(sm.dead, st.arrest ? 1 : 0, 1 - Math.exp(-dt * 2));

    // ── Respiration ──
    const fr = st.arrest ? 0 : Math.max(10, st.fr);
    breath += dt * fr / 60 * Math.PI * 2;
    const b = (Math.sin(breath) + 1) / 2; // 0 → 1 inspiration

    // ── Clignements ──
    nextBlink -= dt;
    if (nextBlink <= 0 && blinkT < 0) { blinkT = 0; nextBlink = 2 + Math.random() * 4; }
    let blink = 0;
    if (blinkT >= 0) { blinkT += dt; blink = Math.sin(clamp(blinkT / 0.16) * Math.PI); if (blinkT > 0.16) blinkT = -1; }

    // ── Regard ──
    gaze.next -= dt;
    if (gaze.next <= 0) { gaze.tx = (Math.random() - 0.5) * 0.5; gaze.ty = (Math.random() - 0.5) * 0.3; if (Math.random() < 0.5) { gaze.tx = 0; gaze.ty = 0; } gaze.next = 1 + Math.random() * 3; }
    gaze.x = lerp(gaze.x, gaze.tx, 1 - Math.exp(-dt * 12)); gaze.y = lerp(gaze.y, gaze.ty, 1 - Math.exp(-dt * 12));

    // ── Parole ──
    const isTalking = !st.arrest && (talking || performance.now() < talkUntil);
    let mouth = 0, funnel = 0;
    if (isTalking) {
      speakPhase += dt;
      const syl = Math.abs(Math.sin(speakPhase * 11)) * (0.55 + 0.45 * Math.sin(speakPhase * 3.1));
      mouth = 0.08 + syl * 0.32 * (1 - sm.drowsy * 0.5);
      funnel = Math.max(0, Math.sin(speakPhase * 4.3)) * 0.25;
    }

    // ── Douleur paroxystique (vagues) ──
    const wave = sm.pain * (0.7 + 0.3 * Math.sin(t * 0.9));

    // ── Application des expressions ──
    const eyeClose = Math.max(blink, sm.drowsy * 0.65, sm.dead * 0.82);
    set('eyeBlink_L', eyeClose); set('eyeBlink_R', eyeClose);
    set('eyeSquint_L', wave * 0.7); set('eyeSquint_R', wave * 0.7);
    set('eyeWide_L', sm.fear * 0.6 * (1 - sm.drowsy)); set('eyeWide_R', sm.fear * 0.6 * (1 - sm.drowsy));
    set('browDown_L', wave * 0.8); set('browDown_R', wave * 0.8);
    set('browInnerUp', Math.max(sm.fear * 0.8, wave * 0.5));
    set('noseSneer_L', wave * 0.45 + sm.dysp * b * 0.35); set('noseSneer_R', wave * 0.45 + sm.dysp * b * 0.35);
    set('cheekSquint_L', wave * 0.5); set('cheekSquint_R', wave * 0.5);
    set('mouthStretch_L', wave * 0.45 + sm.fear * 0.2); set('mouthStretch_R', wave * 0.45 + sm.fear * 0.2);
    set('mouthFrown_L', wave * 0.3); set('mouthFrown_R', wave * 0.3 + (look.palsy === 'R' ? 0.7 : 0));
    if (look.palsy === 'R') { set('mouthLowerDown_R', 0.35); set('mouthLeft', 0.25); set('cheekPuff', 0); set('browDown_R', 0); }
    set('jawOpen', Math.max(mouth, sm.dysp * (0.08 + b * 0.14), sm.dead * 0.22, sm.drowsy * 0.08));
    set('mouthFunnel', funnel);
    set('mouthPress_L', wave * 0.35 * (isTalking ? 0 : 1)); set('mouthPress_R', wave * 0.35 * (isTalking ? 0 : 1));
    set('mouthSmile_L', st.relieved && st.sev === 'ok' && !isTalking ? 0.12 : 0); set('mouthSmile_R', st.relieved && st.sev === 'ok' && !isTalking ? 0.12 : 0);
    // Regard : yeux vers le haut/bas avec les blendshapes
    set('eyeLookUp_L', Math.max(0, gaze.y)); set('eyeLookUp_R', Math.max(0, gaze.y));
    set('eyeLookDown_L', Math.max(0, -gaze.y) + sm.drowsy * 0.3); set('eyeLookDown_R', Math.max(0, -gaze.y) + sm.drowsy * 0.3);
    set('eyeLookOut_L', Math.max(0, -gaze.x)); set('eyeLookIn_R', Math.max(0, -gaze.x));
    set('eyeLookIn_L', Math.max(0, gaze.x)); set('eyeLookOut_R', Math.max(0, gaze.x));
    for (const e of eyes) { e.rotation.y = gaze.x * 0.35; e.rotation.x = -gaze.y * 0.25 + sm.drowsy * 0.15; }

    // ── Mouvement de tête : respiration, agitation, somnolence ──
    if (rootRot) {
      const r = rootRot.obj.rotation, base = rootRot.base;
      const sway = Math.sin(t * 0.37) * 0.04 + Math.sin(t * 0.21) * 0.03;
      r.x = base.x + (b - 0.5) * (0.015 + sm.dysp * 0.05) + sm.drowsy * 0.12 + sm.dead * 0.18 - (isTalking ? Math.sin(t * 2.3) * 0.015 : 0);
      r.y = base.y + sway * (1 - sm.dead) + (isTalking ? Math.sin(t * 1.7) * 0.03 : 0);
      r.z = base.z + Math.sin(t * 0.29) * 0.02 * (1 - sm.dead) + sm.dead * 0.25 + (sm.pain > 0.4 ? Math.sin(t * 0.9) * 0.02 : 0);
      rootRot.obj.position.y = (rootRot.y0 ??= rootRot.obj.position.y) + (b - 0.5) * 0.004 * (1 + sm.dysp * 3);
    }

    // ── Peau : cyanose, pâleur, rougeur, sueurs ──
    if (mat && baseColor) {
      const c = baseColor.clone();
      c.r *= 1 - sm.cyan * 0.32 - sm.pale * 0.06; c.g *= 1 - sm.cyan * 0.18 - sm.flush * 0.22 - sm.pale * 0.04; c.b *= 1 + sm.cyan * 0.05 - sm.flush * 0.25;
      mat.color.copy(c);
      if (mat.emissive) mat.emissive.setRGB(sm.pale * 0.07 + sm.flush * 0.06, sm.pale * 0.07, sm.pale * 0.075 + sm.cyan * 0.03);
      mat.roughness = clamp(baseRough - clamp(sm.sweat) * 0.38, 0.18, 1);
    }

    renderer.render(scene, camera);
  }
  frame();

  return {
    update(s) { Object.assign(st, s); },
    talk(on) { talking = !!on; if (on) speakPhase = 0; },
    talkFor(ms) { talkUntil = performance.now() + ms; speakPhase = 0; },
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect();
      scene.traverse(o => { o.geometry?.dispose?.(); if (o.material) [].concat(o.material).forEach(m => { m.map?.dispose?.(); m.dispose?.(); }); });
      scene.environment?.dispose?.(); pmrem.dispose(); renderer.dispose(); renderer.domElement.remove();
    },
  };
}

window.Patient3D = { mount, supported };
window.dispatchEvent(new Event('patient3d-ready'));
