// La boca de la web: dientes y encía modelados por código, sin archivos 3D ni fotos.
// Una escena para la portada y otra que enseña cada tratamiento.
import {
  BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, IcosahedronGeometry,
  InstancedMesh, Matrix4, Mesh, MeshPhysicalMaterial, NeutralToneMapping, Object3D, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Raycaster, Scene, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const suave = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Azar fijo: la boca sale igual en cada visita. */
const azar = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

// Del centro hacia atrás: [clase, ancho, alto, fondo]
const PIEZAS = [['incisivo', 1.3, 1.95, 0.95], ['incisivo', 1.05, 1.68, 0.9], ['canino', 1.08, 1.9, 1.05], ['premolar', 1.08, 1.55, 1.2], ['premolar', 1.1, 1.45, 1.25], ['muela', 1.5, 1.4, 1.5], ['muela', 1.45, 1.3, 1.5]];
const base = (() => {
  const g = new IcosahedronGeometry(1, 22);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  return mergeVertices(g, 1e-4);
})();

/** Una esfera que se vuelve diente: caja blanda, cuello angosto y corona según la pieza. */
export function hacerDiente(clase, w, h, d, semilla, partido) {
  const g = base.clone();
  const p = g.attributes.position;
  const color = new Float32Array(p.count * 3);
  const n = clase === 'muela' ? 3.1 : 2.9;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i); let y = p.getY(i); let z = p.getZ(i);
    const k = (Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n) ** (-1 / n);
    x *= k; y *= k; z *= k;
    const alto = suave(-0.9, 0.55, y);
    const punta = suave(-0.1, 1, y);
    x *= 0.7 + 0.3 * alto;
    z *= (0.8 + 0.2 * alto) * (clase === 'incisivo' ? 1 - 0.5 * punta : clase === 'canino' ? 1 - 0.34 * punta : 1);
    if (clase === 'canino') y -= punta * Math.abs(x) ** 1.5 * 0.42;
    if (clase === 'muela' || clase === 'premolar') y -= punta * 0.3 * (Math.exp(-(x * x) / 0.05) * (clase === 'muela' ? 0.8 : 0.35) + Math.exp(-(z * z) / 0.05));
    // Nada hecho a mano es perfectamente liso.
    const m = 1 + 0.018 * Math.sin(x * 4 + semilla * 9) + 0.014 * Math.sin(y * 5 + semilla * 5 + z * 3);
    x *= m; z *= m;
    if (partido) { // un borde roto: se aplana contra un plano inclinado
      const f = x * 0.72 + y * 0.69 - 0.74 + 0.05 * Math.sin(z * 9) + 0.04 * Math.sin(x * 13);
      if (f > 0) { x -= f * 0.72; y -= f * 0.69; }
    }
    p.setXYZ(i, x * w / 2, y * h / 2, z * d / 2);
    // El cuello es más cálido, el filo más frío.
    const c = suave(-0.75, 0.15, y);
    color.set([0.84 + 0.16 * c, 0.82 + 0.18 * c, 0.8 + 0.2 * c], i * 3);
  }
  g.setAttribute('color', new BufferAttribute(color, 3));
  g.computeVertexNormals();
  return g;
}

/** Curva de la sonrisa: ancha, hacia atrás en los lados y con las puntas arriba. */
function punto(t, a, b, sube, y = 0) {
  const s = Math.sin(t); const c = Math.cos(t);
  return new Vector3(a * s, sube * (1 - c) * 1.6 + y, b * (c - 1));
}

export function crearBoca(lienzo, { modo = 'portada' } = {}) {
  const portada = modo === 'portada';
  const render = new WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true, powerPreference: 'high-performance' });
  render.toneMapping = NeutralToneMapping;
  render.toneMappingExposure = 1.02;
  render.shadowMap.enabled = true;
  render.shadowMap.type = PCFShadowMap;
  const escena = new Scene();
  const pm = new PMREMGenerator(render);
  escena.environment = pm.fromScene(new RoomEnvironment(), 0.05).texture;
  escena.environmentIntensity = 0.55;
  const camara = new PerspectiveCamera(26, 1, 1, 100);
  const sol = new DirectionalLight('#fff3e4', 2.5);
  sol.position.set(-7, 13, 10);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -12, right: 12, top: 9, bottom: -9, near: 1, far: 40 });
  sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.05; sol.shadow.radius = 7;
  escena.add(sol, new HemisphereLight('#ffffff', portada ? '#a9e2ec' : '#ffb7ae', 0.75));
  const boca = new Group();
  escena.add(boca);

  // --- Dientes, repartidos por la curva según su ancho ---
  const [a, b, sube] = portada ? [9.2, 6.2, 1.5] : [6.1, 6.6, 0.55];
  const tope = 1.42;
  const largo = [0]; const PASOS = 500;
  for (let i = 1; i <= PASOS; i++) largo.push(largo[i - 1] + punto(i / PASOS * tope, a, b, sube).distanceTo(punto((i - 1) / PASOS * tope, a, b, sube)));
  const angulo = (s) => { const i = largo.findIndex((l) => l >= s); return (i < 0 ? 1 : i / PASOS) * tope; };
  const total = PIEZAS.reduce((s, q) => s + q[1], 0);
  const ajuste = (largo[PASOS] * 0.97) / total;
  const dientes = [];
  for (const lado of [-1, 1]) {
    let s = 0;
    PIEZAS.forEach(([clase, w0, h0, d0], i) => {
      const seed = i * 2 + (lado > 0 ? 1 : 0);
      const esc = ajuste;
      const w = w0 * esc * 0.985; const h = h0 * esc * (0.97 + azar(seed) * 0.07); const d = d0 * esc;
      const t = angulo(s + w0 * esc / 2) * lado;
      s += w0 * esc;
      const geo = hacerDiente(clase, w, h, d, seed + 1);
      const roto = !portada && i === 0 && lado > 0;
      if (roto) geo.morphAttributes.position = [hacerDiente(clase, w, h, d, seed + 1, true).attributes.position];
      const mat = new MeshPhysicalMaterial({ color: '#fffdf8', vertexColors: true, roughness: 0.24, clearcoat: 0.55, clearcoatRoughness: 0.18, sheen: 0.25, sheenColor: new Color('#e6f6ff') });
      const malla = new Mesh(geo, mat);
      malla.castShadow = malla.receiveShadow = true;
      const eje = new Group();
      eje.position.copy(punto(t, a, b, sube, -0.1));
      // Mira hacia afuera de la curva.
      const tan = punto(t + 0.01, a, b, sube).sub(punto(t - 0.01, a, b, sube));
      eje.rotation.set(0, -Math.atan2(tan.z, tan.x), 0);
      eje.rotation.z = Math.atan2(tan.y, Math.hypot(tan.x, tan.z)) * 0.6;
      malla.position.y = h * 0.34;
      eje.add(malla);
      boca.add(eje);
      dientes.push({ eje, malla, mat, w, h, d, t, lado, i, orden: lado * (i + 0.5), y0: h * 0.34, torcido: [(azar(seed + 20) - 0.5) * 0.95, (azar(seed + 30) - 0.5) * 0.42, (azar(seed + 40) - 0.5) * 0.55], est: { y: 0, vy: 0, inc: 0, vi: 0, lad: 0, vl: 0, esc: 1, tor: 0, brillo: 1 }, roto });
    });
  }
  dientes.sort((x, y) => x.orden - y.orden);

  // --- Encía: un tubo blando que sube entre diente y diente ---
  {
    const U = portada ? 620 : 520; const V = 56;
    const pos = []; const col = []; const idx = [];
    const papila = (t) => { let m = 0; let cerca = 9; for (const q of dientes) { const r = Math.abs(t - q.t) / (q.ancho ??= Math.abs(angulo(Math.min(largo[PASOS], largo[Math.round(Math.abs(q.t) / tope * PASOS)] + q.w / 2)) - Math.abs(q.t)) || 0.09); if (r < cerca) { cerca = r; m = r; } } return lim(m, 0, 1.25); };
    for (let i = 0; i <= U; i++) {
      const t = (i / U * 2 - 1) * (tope + 0.07);
      const c = punto(t, a, b, sube, 0);
      const tan = punto(t + 0.004, a, b, sube).sub(punto(t - 0.004, a, b, sube)); tan.y = 0; tan.normalize();
      const fuera = new Vector3(-tan.z, 0, tan.x);
      const q = papila(t); const entre = suave(0.35, 1, q);
      const fin = Math.sqrt(lim(1 - (Math.abs(t) / (tope + 0.07)) ** 14));
      const grueso = 1.08 * ajuste * fin;
      for (let j = 0; j <= V; j++) {
        const f = j / V * Math.PI * 2;
        const cs = Math.cos(f); const sn = Math.sin(f);
        const arriba = sn > 0;
        const rz = Math.sign(cs) * Math.abs(cs) ** 0.8 * grueso * (arriba ? 1 + 0.07 * (1 - entre) * sn : 1 + 0.55 * suave(0, 1, -sn));
        let y = arriba ? sn ** 0.85 * (0.38 + 0.42 * entre) * ajuste - 0.1 : -((-sn) ** 0.6) * 5.5;
        y += 0.03 * Math.sin(t * 31) * Math.abs(cs);
        pos.push(c.x + fuera.x * rz * -1, c.y + y * fin, c.z + fuera.z * rz * -1);
        const o = arriba ? 0.8 + 0.2 * suave(0.1, 0.75, Math.abs(cs)) : 1;
        col.push(o, o * o, o * o);
        if (i < U && j < V) { const k = i * (V + 1) + j; idx.push(k, k + V + 1, k + 1, k + 1, k + V + 1, k + V + 2); }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
    g.setIndex(idx); g.computeVertexNormals();
    const encia = new Mesh(g, new MeshPhysicalMaterial({ color: portada ? '#4fbfd3' : '#f59a94', vertexColors: true, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35, side: 2, sheen: 0.5, sheenColor: new Color(portada ? '#c9f4fa' : '#ffc9c0') }));
    encia.receiveShadow = encia.castShadow = true;
    boca.add(encia);
  }

  const mundo = (q, y = 0, z = 0) => q.eje.localToWorld(new Vector3(0, y, z));
  boca.updateMatrixWorld(true);
  const plastico = (color, extra) => new MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.2, ...extra });
  const metal = new MeshPhysicalMaterial({ color: '#dfe6ea', metalness: 0.9, roughness: 0.2 });
  const con = (m, padre) => { m.castShadow = true; padre.add(m); return m; };

  // --- Lo que cada tratamiento trae a la boca ---
  const util = {};
  if (!portada) {
    const frente = (y, z) => new CatmullRomCurve3(dientes.map((q) => mundo(q, q.h * y, q.d * z)));
    const riel = frente(0.72, 0.6);
    // Ortodoncia: brackets y alambre
    util.brackets = dientes.map((q) => {
      const g = new Group();
      const caja = con(new Mesh(new CapsuleGeometry(0.13, 0.16, 6, 12), metal), g); caja.rotation.z = Math.PI / 2; caja.scale.set(1.25, 1, 0.8);
      const liga = con(new Mesh(new TorusGeometry(0.17, 0.045, 10, 24), plastico('#1f74e8')), g); liga.position.z = 0.09;
      g.position.set(0, q.h * 0.2, q.d * 0.47); g.scale.setScalar(0); q.malla.add(g); return g;
    });
    util.alambre = new Mesh(new TubeGeometry(frente(0.54, 0.6), 220, 0.035, 8), metal);
    util.alambre.geometry.setDrawRange(0, 0); boca.add(util.alambre);
    // Limpieza: cepillo y espuma
    const cepillo = util.cepillo = new Group();
    const mango = con(new Mesh(new CapsuleGeometry(0.2, 5.4, 10, 20), plastico('#1f74e8')), cepillo); mango.position.set(3.55, 0.45, 0.9); mango.rotation.z = Math.PI / 2 + 0.05; mango.scale.set(1, 1, 0.75);
    const cabeza = con(new Mesh(new CapsuleGeometry(0.33, 1, 10, 20), mango.material), cepillo); cabeza.rotation.z = Math.PI / 2; cabeza.position.set(0, 0.35, 0.9); cabeza.scale.set(1, 1, 0.5);
    const cerda = new InstancedMesh(new CylinderGeometry(0.075, 0.062, 0.62, 8), plastico('#fff', { clearcoat: 0 }), 27);
    const m4 = new Matrix4(); const giro = new Matrix4().makeRotationX(Math.PI / 2);
    for (let i = 0; i < 27; i++) { m4.makeTranslation((i % 9 - 4) * 0.15, 0.18 + Math.floor(i / 9) * 0.17, 0.48).multiply(giro); cerda.setMatrixAt(i, m4); cerda.setColorAt(i, new Color(i % 9 < 2 || i % 9 > 6 ? '#ffd54a' : '#ffffff')); }
    cerda.castShadow = true; cepillo.add(cerda); boca.add(cepillo);
    util.espuma = new InstancedMesh(new SphereGeometry(1, 20, 14), new MeshPhysicalMaterial({ color: '#fff', roughness: 0.12, clearcoat: 1, iridescence: 0.7, transparent: true, opacity: 0.86 }), 190);
    util.espuma.frustumCulled = false; boca.add(util.espuma);
    util.burbujas = Array.from({ length: 190 }, (_, i) => ({ u: azar(i + 100), alto: azar(i + 300) * 1.5 + 0.1, z: 0.62 + azar(i + 500) * 0.3, r: 0.07 + azar(i + 700) ** 2 * 0.25, fase: azar(i + 900) * 9, v: 0 }));
    // Valoración: espejo de dentista
    const espejo = util.espejo = new Group();
    const aro = con(new Mesh(new TorusGeometry(0.72, 0.08, 16, 48), metal), espejo);
    const luna = new Mesh(new CylinderGeometry(0.7, 0.7, 0.05, 48), new MeshPhysicalMaterial({ color: '#cfe6f6', metalness: 1, roughness: 0.04 })); luna.rotation.x = Math.PI / 2; espejo.add(luna);
    const palo = con(new Mesh(new CapsuleGeometry(0.085, 5, 8, 16), metal), espejo); palo.position.set(2.1, 2.55, 0.35); palo.rotation.set(0.12, 0, -0.69); aro.renderOrder = 1;
    boca.add(espejo);
    // Resina: la gota que completa el diente
    util.gota = new Mesh(new SphereGeometry(0.3, 32, 24), plastico('#ffe9c9', { clearcoat: 1, roughness: 0.1 })); util.gota.castShadow = true; boca.add(util.gota);
    util.riel = riel;
  }

  // --- Encuadre ---
  const mira = new Vector3();
  function medir() {
    const { clientWidth: w, clientHeight: h } = lienzo;
    if (!w || !h) return;
    render.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 2 : 1.6));
    render.setSize(w, h, false);
    camara.aspect = w / h;
    const ancho = portada ? (w < 700 ? 8.6 : 15.5) : 5.5; // lo que debe caber a lo ancho
    const tan = Math.tan(camara.fov * Math.PI / 360);
    let dist = ancho / 2 / (tan * camara.aspect);
    if (!portada) dist = Math.max(dist, 9);
    const altoV = dist * tan * 2;
    camara.position.set(0, portada ? dist * 0.17 + 1.2 : dist * 0.27, dist);
    mira.set(0, portada ? altoV * 0.5 - (w < 700 ? 1.5 : 1.7) : altoV * 0.5 - (h < 420 ? 1 : 2.1), portada ? 0 : -0.6);
    camara.lookAt(mira);
    camara.updateProjectionMatrix();
  }

  // --- Vida ---
  const raton = new Vector2(9, 9); const rayo = new Raycaster(); let toque = null; let miraX = 0; let miraY = 0; let mx = 0; let my = 0;
  const zona = lienzo.parentElement;
  const leerRaton = (e) => { const c = lienzo.getBoundingClientRect(); raton.set((e.clientX - c.left) / c.width * 2 - 1, 1 - (e.clientY - c.top) / c.height * 2); mx = lim(raton.x, -1, 1); my = lim(raton.y, -1, 1); };
  const buscar = () => { rayo.setFromCamera(raton, camara); const [v] = rayo.intersectObjects(dientes.map((q) => q.malla), false); return v && dientes.find((q) => q.malla === v.object); };
  zona.addEventListener('pointermove', (e) => { leerRaton(e); toque = e.pointerType === 'touch' ? null : buscar(); zona.classList.toggle('tocable', !!toque); });
  zona.addEventListener('pointerleave', () => { toque = null; raton.set(9, 9); mx = my = 0; });
  zona.addEventListener('pointerdown', (e) => { leerRaton(e); const q = buscar(); if (!q) return; const n = dientes.indexOf(q); dientes.forEach((o, i) => { const l = Math.abs(i - n); setTimeout(() => { o.est.vy += 7.5 * 0.62 ** l; o.est.vl += (i - n) * 0.9 * 0.5 ** l; despertar(); }, l * 55); }); despertar(); });

  let actual = portada ? '' : 'valoracion'; let desde = 0; let reloj = 0;
  const cuanto = { cepillo: 0, espejo: 0, espuma: 0, brackets: 0, alambre: 0, torcido: 0, nino: 0, partido: 0, gota: 0 };
  const blanco = new Color('#fffdf9'); const manchado = new Color('#e8bd6a'); const v = new Vector3(); const o3 = new Object3D();

  function cuadro(dt) {
    reloj += dt;
    const ya = reloj - desde; // tiempo del tratamiento en curso
    const ir = (k, meta, vel = 5) => { cuanto[k] += (meta - cuanto[k]) * (1 - Math.exp(-vel * dt)); };
    miraX += (mx - miraX) * (1 - Math.exp(-3 * dt)); miraY += (my - miraY) * (1 - Math.exp(-3 * dt));
    boca.rotation.y = miraX * (portada ? 0.05 : 0.2) + Math.sin(reloj * 0.45) * (portada ? 0.012 : 0.05);
    boca.rotation.x = -miraY * 0.045;

    ir('nino', actual === 'ninos' ? 1 : 0, 4);
    ir('torcido', actual === 'ortodoncia' ? 1 - suave(1.1, 3.6, ya) : 0, actual === 'ortodoncia' ? 9 : 5);
    dientes.forEach((q, n) => {
      const e = q.est;
      // Nacen de la encía, del centro hacia los lados.
      const nace = quieto ? 1 : suave(0, 0.01, reloj - 0.15 - Math.abs(q.orden) * 0.085);
      let meta = nace ? 0 : -q.h * 0.95; let inc = 0; let lad = 0;
      if (portada && nace && reloj > 2.2) meta += 0.045 * Math.sin(reloj * 1.3 - n * 0.55);
      if (toque) { const l = n - dientes.indexOf(toque); meta += 0.36 * Math.exp(-l * l / 1.6); lad += Math.sign(l) * -0.1 * Math.exp(-l * l / 3); inc += 0.1 * Math.exp(-l * l / 2); }
      if (actual === 'ninos') { // se cuentan de uno en uno
        const c = (ya * 3.2) % (dientes.length + 3); meta += 0.6 * Math.exp(-((c - n) ** 2) / 0.35);
      }
      e.vy += ((meta - e.y) * 150 - e.vy * 11) * dt; e.y += e.vy * dt;
      e.vi += ((inc - e.inc) * 120 - e.vi * 10) * dt; e.inc += e.vi * dt;
      e.vl += ((lad - e.lad) * 120 - e.vl * 10) * dt; e.lad += e.vl * dt;
      const k = 1 - 0.27 * cuanto.nino; const estira = lim(1 + e.vy * 0.022, 0.8, 1.25);
      q.malla.scale.set(k / Math.sqrt(estira), k * estira * (1 - 0.06 * cuanto.nino), k / Math.sqrt(estira));
      const c = cuanto.torcido;
      q.malla.position.set(c * q.torcido[2] * 0.25, q.y0 + e.y - 0.1 * cuanto.nino + c * q.torcido[2] * 0.35, c * q.torcido[1] * 0.8);
      q.malla.rotation.set(e.inc, c * q.torcido[0], e.lad + c * q.torcido[1]);
      // Blanqueamiento: una franja de luz que pasa de lado a lado.
      let m = 1;
      if (actual === 'blanqueamiento') { const c2 = ya % 7; m = c2 < 0.9 ? 1 - suave(0, 0.5, c2) : suave(0, 0.7, (c2 - 1.3) * 5.2 - n); }
      e.brillo += (m - e.brillo) * (1 - Math.exp(-9 * dt));
      q.mat.color.copy(manchado).lerp(blanco, e.brillo);
      const pasa = actual === 'blanqueamiento' ? Math.exp(-(((ya % 7 - 1.3) * 5.2 - n) ** 2) / 1.6) : 0;
      q.mat.emissive.set('#dff1ff').multiplyScalar(0.5 * pasa);
    });

    if (!portada) {
      const r = ya % 5.2; const conResina = actual === 'resina';
      const hueco = dientes.find((q) => q.roto);
      ir('partido', conResina ? (r < 2.1 ? 1 : 1 - suave(2.1, 3, r)) : 0, 12);
      hueco.malla.morphTargetInfluences[0] = cuanto.partido;
      ir('gota', conResina && r > 0.7 && r < 2.6 ? 1 : 0, 9);
      hueco.malla.localToWorld(v.set(hueco.w * 0.36, hueco.h * 0.4, 0)); boca.worldToLocal(v);
      const cae = suave(0.9, 2, r);
      util.gota.position.copy(v).add(o3.position.set(0.1 * (1 - cae), 2.4 * (1 - cae * cae), 0));
      const absorbe = 1 - suave(2, 2.55, r);
      util.gota.scale.set(1, 1 + 0.35 * cae * (1 - cae) * 4, 1).multiplyScalar(Math.max(0.0001, cuanto.gota * absorbe * 1.15));

      ir('brackets', actual === 'ortodoncia' ? 1 : 0, 12);
      util.brackets.forEach((g, n) => { const s = actual === 'ortodoncia' ? suave(0, 0.4, ya - 0.35 - n * 0.045) : cuanto.brackets; g.scale.setScalar(Math.max(0.0001, s)); });
      ir('alambre', actual === 'ortodoncia' ? suave(2.6, 4, ya) : 0, 10);
      const caras = util.alambre.geometry.index.count; util.alambre.geometry.setDrawRange(0, Math.floor(caras * cuanto.alambre / 48) * 48); util.alambre.visible = cuanto.alambre > 0.02;

      ir('cepillo', actual === 'limpieza' ? 1 : 0, 4);
      const vaiven = 0.5 + 0.2 * Math.sin(ya * 1.15 - 1.2);
      util.riel.getPointAt(vaiven, v); const mas = util.riel.getTangentAt(vaiven, o3.position);
      util.cepillo.position.set(v.x + Math.sin(ya * 21) * 0.1 + (1 - cuanto.cepillo) * 14, v.y - 0.35 + Math.cos(ya * 21) * 0.1, v.z - 0.12);
      util.cepillo.rotation.x = 0.6; util.cepillo.rotation.y = -Math.atan2(mas.z, mas.x) * 0.9; util.cepillo.visible = cuanto.cepillo > 0.01;
      ir('espuma', actual === 'limpieza' ? 1 : 0, actual === 'limpieza' ? 1.2 : 5);
      util.espuma.visible = cuanto.espuma > 0.01;
      if (util.espuma.visible) {
        util.burbujas.forEach((q, i) => {
          const u = 0.24 + q.u * 0.52; if (Math.abs(u - vaiven) < 0.07 && actual === 'limpieza') q.v = 1;
          q.v = Math.max(0, q.v - dt * 0.13);
          util.riel.getPointAt(u, o3.position); 
          const f = Math.sin(reloj * 1.4 + q.fase);
          o3.position.y += q.alto - 1.15 + f * 0.05; o3.position.z += (q.z - 0.62) * 0.7;
          o3.scale.setScalar(Math.max(0.0001, q.r * suave(0, 0.35, q.v) * cuanto.espuma * (1 + f * 0.06))); o3.updateMatrix();
          util.espuma.setMatrixAt(i, o3.matrix);
        });
        util.espuma.instanceMatrix.needsUpdate = true;
      }

      ir('espejo', actual === 'valoracion' ? 1 : 0, 4);
      const paseo = 0.5 + 0.15 * Math.sin(ya * 0.62);
      util.riel.getPointAt(paseo, v);
      util.espejo.position.set(v.x + 0.2, v.y + 0.35 + (1 - cuanto.espejo) * 9, v.z + 1.15);
      util.espejo.rotation.set(-0.18, 0.25 * Math.cos(ya * 0.62), 0.1 * Math.sin(ya * 1.1)); util.espejo.visible = cuanto.espejo > 0.01;
    }
  }
  const dibujar = () => render.render(escena, camara);
  function adelantar(s) { for (let i = 0; i < s * 60; i++) cuadro(1 / 60); dibujar(); }

  // Solo se dibuja mientras se ve.
  let visible = false; let antes = 0; let pedido = 0;
  const vuelta = (t) => {
    pedido = 0;
    // Pasos cortos: los resortes no se disparan si un cuadro tarda.
    const dt = Math.min(0.05, (t - antes) / 1000 || 0.016); antes = t;
    cuadro(dt); dibujar();
    if (visible && !document.hidden) pedido = requestAnimationFrame(vuelta);
  };
  function despertar() { if (!pedido && visible && !quieto) { antes = performance.now(); pedido = requestAnimationFrame(vuelta); } }
  /** Sin movimiento: se adelanta la escena hasta su resultado y se dibuja una sola vez. */
  const fija = () => { const s = { valoracion: 2, limpieza: 6, resina: 1.6, blanqueamiento: 6, ortodoncia: 5, ninos: 2 }[actual] ?? 3; adelantar(s); };
  new ResizeObserver(() => { medir(); if (quieto) dibujar(); }).observe(lienzo);
  medir();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; despertar(); }, { rootMargin: '60px' }).observe(lienzo);
  document.addEventListener('visibilitychange', despertar);
  if (quieto) fija();
  else cuadro(0.001);

  return {
    /** Cambia el tratamiento que se enseña. */
    mostrar(id) { if (id === actual) return; actual = id; desde = reloj; if (quieto) fija(); else despertar(); },
    /** Adelanta la escena sin esperar: para probarla y tomar imágenes. */
    adelantar,
  };
}
