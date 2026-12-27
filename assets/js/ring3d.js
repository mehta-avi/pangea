/* Craft · the 3D ring. One real object, four states: pencil sketch → CAD wireframe → solid gold
   rising through the wire behind a scan line → finished, with studio reflections.
   Drag to turn it at any stage. Stages follow the page's scroll story (the active caption, set by
   site-motion.js). Three.js is self-hosted and only loaded when the section is near the screen.
   If WebGL or the module fails, nothing changes: the drawn SVG ring stays. */
const stageEl = document.querySelector('.ring-stage');
const captions = [...document.querySelectorAll('.caption')];
let THREE, RoomEnvironment;

if (stageEl && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(async (es) => {
    if (!es[0].isIntersecting) return;
    io.disconnect();
    try {
      THREE = await import('three');
      ({ RoomEnvironment } = await import('./vendor/RoomEnvironment.js'));
    } catch (e) { return; }
    start();
  }, { rootMargin: '800px 0px' });
  io.observe(stageEl);
}

function start() {
  const canvas = document.createElement('canvas');
  canvas.className = 'r3d';
  canvas.setAttribute('aria-hidden', 'true');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return; }
  if (!renderer.getContext()) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  // One camera distance for every stage: the ring keeps its size and its center as the story scrolls.
  // (Pulled back far enough to leave margins for the Sketch & CAD notes.)
  let CAM = 8.6;
  camera.position.set(0, 0, CAM);
  camera.lookAt(0, 0, 0);

  const key = new THREE.DirectionalLight(0xfff4e6, 0);
  key.position.set(2.5, 3, 4);
  scene.add(key);

  /* ---------- the ring ---------- */
  // The ring's visual middle (band bottom -1.085 to stone top 1.58) sits on the pivot, and the pivot sits on
  // the camera's axis, so the ring stays centered in its frame while it turns, tilts and the camera moves in.
  const pivot = new THREE.Group();
  scene.add(pivot);
  const ring = new THREE.Group();
  ring.position.y = -(1.58 - 1.085) / 2;
  pivot.add(ring);

  // Solids are revealed bottom-up by a clipping plane: keep where y <= clipY.
  const solidClip = new THREE.Plane(new THREE.Vector3(0, -1, 0), -3);
  const wireClip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 3);

  const gold = new THREE.MeshPhysicalMaterial({
    color: 0xe2b96e, metalness: 1, roughness: 0.17, clearcoat: 0.35, clearcoatRoughness: 0.12,
    clippingPlanes: [solidClip],
  });
  const diamondMat = new THREE.MeshPhysicalMaterial({
    // Tinted and partly absorbing, so the facets read as light and dark rather than a white block.
    color: 0xf4f4f2, metalness: 0, roughness: 0, transmission: 0.94, ior: 2.42, thickness: 0.8,
    attenuationColor: 0xc8c6c2, attenuationDistance: 1.4,
    dispersion: 2.5, specularIntensity: 0.6, envMapIntensity: 0.95, flatShading: true,
    clippingPlanes: [solidClip],
  });

  // Each part: a solid geometry + a low-poly version for the drawn states.
  const parts = [];
  function part(solidGeo, lineGeo, mat, transform) {
    const mesh = new THREE.Mesh(solidGeo, mat);
    transform(mesh);
    ring.add(mesh);
    parts.push({ mesh, lineGeo, transform });
  }
  const bandT = (o) => { o.scale.set(1, 1, 1.7); };
  part(new THREE.TorusGeometry(1, 0.085, 48, 180), new THREE.TorusGeometry(1, 0.085, 5, 44), gold, bandT);

  const PRONG_ANGLES = [45, 135, 225, 315].map((d) => (d * Math.PI) / 180);
  const DIAMOND_Y = 1.43;
  PRONG_ANGLES.forEach((a) => {
    const c = Math.cos(a), s = Math.sin(a);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.12 * c, 1.02, 0.12 * s),
      new THREE.Vector3(0.3 * c, 1.22, 0.3 * s),
      new THREE.Vector3(0.38 * c, DIAMOND_Y + 0.02, 0.38 * s),
      new THREE.Vector3(0.31 * c, DIAMOND_Y + 0.1, 0.31 * s),
    ]);
    part(new THREE.TubeGeometry(curve, 40, 0.032, 12), new THREE.TubeGeometry(curve, 10, 0.032, 5), gold, () => {});
  });
  const basketT = (o) => { o.rotation.x = Math.PI / 2; o.position.y = 1.2; };
  part(new THREE.TorusGeometry(0.27, 0.022, 12, 64), new THREE.TorusGeometry(0.27, 0.022, 4, 24), gold, basketT);

  // Round brilliant, faceted: crown, girdle, pavilion as a 16-sided lathe.
  const profile = [
    new THREE.Vector2(0.0001, -0.37), new THREE.Vector2(0.36, -0.02), new THREE.Vector2(0.37, 0.0),
    new THREE.Vector2(0.37, 0.025), new THREE.Vector2(0.22, 0.15), new THREE.Vector2(0.0001, 0.15),
  ];
  const diamondT = (o) => { o.position.y = DIAMOND_Y; o.rotation.y = Math.PI / 16; };
  const dGeo = new THREE.LatheGeometry(profile, 16).toNonIndexed();
  dGeo.computeVertexNormals();
  part(dGeo, new THREE.LatheGeometry(profile, 16), diamondMat, diamondT);

  /* ---------- drawn layers: sketch (jittered pencil) and CAD (clean wire, draws itself in) ---------- */
  const sketchMat = new THREE.LineBasicMaterial({ color: 0x382f29, transparent: true, opacity: 0, depthWrite: false });
  const cadMat = new THREE.LineBasicMaterial({ color: 0x82715d, transparent: true, opacity: 0, depthWrite: false, clippingPlanes: [wireClip] });
  const sketchLines = [], cadLines = [];
  parts.forEach(({ lineGeo, transform }) => {
    const wire = new THREE.WireframeGeometry(lineGeo);
    for (let k = 0; k < 2; k++) {              // two slightly offset passes read as a hand-drawn line
      const l = new THREE.LineSegments(wire, sketchMat);
      transform(l);
      l.position.x += (k ? 1 : -1) * 0.012;
      l.position.y += (k ? -1 : 1) * 0.01;
      l.rotation.z += (k ? 1 : -1) * 0.006;
      ring.add(l); sketchLines.push(l);
    }
    const c = new THREE.LineSegments(wire, cadMat);
    transform(c);
    ring.add(c); cadLines.push(c);
  });

  const grid = new THREE.GridHelper(4.4, 22, 0x82715d, 0x82715d);
  grid.material.transparent = true; grid.material.opacity = 0; grid.material.depthWrite = false;
  grid.rotation.x = Math.PI / 2; grid.position.z = -0.9;
  scene.add(grid);

  // The scan line: a thin bright ring that travels with the clipping plane.
  const scan = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.006, 6, 160),
    new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  scan.rotation.x = Math.PI / 2; scan.scale.z = 0.5;
  scene.add(scan);

  /* ---------- stage targets ---------- */
  const TARGETS = [
    // Sketch & CAD: pencil lines draw first, then the clean CAD wire draws over them and the pencil settles to an underlay.
    { sketch: 0.15, cad: 0.85, grid: 0.12, clip: -1.7, env: 0, key: 0, cam: CAM, notes: 1 },
    { sketch: 0,   cad: 0.85, grid: 0.08, clip: 2.0,  env: 0.75, key: 1.2, cam: CAM, notes: 0 },
    { sketch: 0,   cad: 0,   grid: 0,    clip: 2.0,  env: 1.25, key: 2.0, cam: CAM, notes: 0 },
  ];
  const now = { ...TARGETS[0], draw: 0 };
  let stage = 0, drawTarget = 1;
  function setStage(i) {
    if (i === stage || i < 0) return;
    if (i === 0) { now.draw = 0; }   // Sketch & CAD re-draws itself on entry
    notes.classList.toggle('is-on', i === 0);
    stage = i;
    wake();
  }

  /* ---------- drag to turn, with inertia ---------- */
  let yaw = -0.5, pitch = 0.12, vYaw = 0, vPitch = 0, dragging = false, lastX = 0, lastY = 0, touched = false;
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture(e.pointerId);
    stageEl.classList.add('is-grabbing'); hint.classList.add('is-gone'); touched = true; wake();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    vYaw = dx * 0.009; vPitch = dy * 0.006;
    yaw += vYaw; pitch = Math.max(-0.6, Math.min(0.7, pitch + vPitch));
    wake();
  });
  const endDrag = () => { dragging = false; stageEl.classList.remove('is-grabbing'); };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  /* ---------- overlays: the drag hint ---------- */
  const hint = document.createElement('p');
  hint.className = 'r3d-hint'; hint.setAttribute('aria-hidden', 'true');
  hint.textContent = 'Drag to turn the ring';

  /* ---------- sketch-stage annotations: a designer's pencil notes, pinned to the 3D ring ----------
     Leader lines, dimensions and a center line are recomputed every frame from points on the ring, so
     the notes stay attached as it sways or is turned. Drawn with a slight wobble and a draw-in. */
  const NS = 'http://www.w3.org/2000/svg';
  const notes = document.createElementNS(NS, 'svg');
  notes.setAttribute('class', 'r3d-sketch');
  notes.setAttribute('aria-hidden', 'true');
  notes.innerHTML = `
    <defs>
      <filter id="r3d-pencil" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="0.9" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </defs>
    <g class="sk-lines" filter="url(#r3d-pencil)">
      <path class="sk-axis" pathLength="1"/>
      <path class="sk-dim" data-k="w" pathLength="1"/>
      <path class="sk-dim" data-k="s" pathLength="1"/>
      <path class="sk-dim" data-k="h" pathLength="1"/>
      <path class="sk-lead" data-k="stone" pathLength="1"/>
      <path class="sk-lead" data-k="claw" pathLength="1"/>
      <path class="sk-lead" data-k="shoulder" pathLength="1"/>
      <path class="sk-lead" data-k="band" pathLength="1"/>
      <ellipse class="sk-ring" data-k="detail" pathLength="1"/>
    </g>
    <g class="sk-text">
      <text data-k="w" text-anchor="middle">Ø 17.3 <tspan class="sk-small">· US 7</tspan></text>
      <text data-k="s" text-anchor="middle">6.5</text>
      <text data-k="h" text-anchor="start">5.4</text>
      <text data-k="stone" text-anchor="end">1.00 ct round brilliant</text>
      <text data-k="claw" text-anchor="start">4 claws, tulip set</text>
      <text data-k="shoulder" text-anchor="end">cathedral shoulders?</text>
      <text data-k="band" text-anchor="start">comfort fit · 2.2 × 1.8</text>
      <text data-k="detail" text-anchor="start" class="sk-small">detail A</text>
      <text class="sk-title" data-k="t1" text-anchor="start">RING-0417 · SKETCH &amp; CAD</text>
      <text class="sk-title sk-small" data-k="t2" text-anchor="start">18K YELLOW · 1:1 · MM · REV C</text>
    </g>`;
  const q = (sel) => notes.querySelector(sel);
  const el = {
    axis: q('.sk-axis'), w: q('path[data-k="w"]'), s: q('path[data-k="s"]'), h: q('path[data-k="h"]'),
    stone: q('path[data-k="stone"]'), claw: q('path[data-k="claw"]'), shoulder: q('path[data-k="shoulder"]'), band: q('path[data-k="band"]'),
    detail: q('ellipse[data-k="detail"]'),
    tw: q('text[data-k="w"]'), ts: q('text[data-k="s"]'), th: q('text[data-k="h"]'),
    tstone: q('text[data-k="stone"]'), tclaw: q('text[data-k="claw"]'), tshoulder: q('text[data-k="shoulder"]'), tband: q('text[data-k="band"]'),
    tdetail: q('text[data-k="detail"]'), t1: q('text[data-k="t1"]'), t2: q('text[data-k="t2"]'),
  };

  // Anchor points in the ring's own coordinates.
  const A = {
    top: new THREE.Vector3(0, DIAMOND_Y + 0.15, 0),
    bottom: new THREE.Vector3(0, -1.085, 0),
    left: new THREE.Vector3(-1.085, 0, 0),
    right: new THREE.Vector3(1.085, 0, 0),
    girdleL: new THREE.Vector3(-0.37, DIAMOND_Y, 0),
    girdleR: new THREE.Vector3(0.37, DIAMOND_Y, 0),
    table: new THREE.Vector3(0.12, DIAMOND_Y + 0.15, 0.05),
    claw: new THREE.Vector3(-0.31 * Math.SQRT1_2, DIAMOND_Y + 0.1, 0.31 * Math.SQRT1_2),
    clawBase: new THREE.Vector3(-0.12 * Math.SQRT1_2, 1.02, 0.12 * Math.SQRT1_2),
    shoulder: new THREE.Vector3(Math.cos(1.15), Math.sin(1.15), 0),
    bandSide: new THREE.Vector3(Math.cos(3.75), Math.sin(3.75), 0),
  };
  const tmp = new THREE.Vector3();
  let W = 1, H = 1;
  function px(v) {
    tmp.copy(v); ring.localToWorld(tmp); tmp.project(camera);
    return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H];
  }
  const f = (n) => n.toFixed(1);
  const pos = (t, x, y) => { t.setAttribute('x', f(x)); t.setAttribute('y', f(y)); };
  function dimH(path, xa, xb, y, ya, yb) {     // horizontal dimension with extension lines and ticks
    path.setAttribute('d', `M${f(xa)} ${f(ya + 6)}V${f(y + 7)}M${f(xb)} ${f(yb + 6)}V${f(y + 7)}M${f(xa - 6)} ${f(y)}H${f(xb + 6)}` +
      `M${f(xa - 4)} ${f(y + 4)}l8 -8M${f(xb - 4)} ${f(y + 4)}l8 -8`);
  }
  function lead(path, ax, ay, ex, ey, tx) {  // a leader: dot at the anchor, a kinked line, a short shelf under the note
    path.setAttribute('d', `M${f(ax)} ${f(ay)}m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M${f(ax)} ${f(ay)}L${f(ex)} ${f(ey)}H${f(tx)}`);
  }
  function layoutNotes() {
    const top = px(A.top), bot = px(A.bottom), L = px(A.left), R = px(A.right);
    const gL = px(A.girdleL), gR = px(A.girdleR);
    const narrow = W < 460;
    const m = Math.max(14, W * 0.05), fs = narrow ? 12 : 15, shelf = Math.min(150, W * 0.3);
    [el.t1, el.t2, el.detail, el.tdetail, el.h, el.th].forEach((n) => { n.style.display = narrow ? 'none' : ''; });
    notes.style.setProperty('--sk-fs', fs + 'px');
    const cx = (top[0] + bot[0]) / 2;
    el.axis.setAttribute('d', `M${f(top[0])} ${f(top[1] - 26)}L${f(bot[0])} ${f(bot[1] + 18)}`);
    // Overall width below the band.
    const yW = bot[1] + 26;
    dimH(el.w, L[0], R[0], yW, L[1], R[1]); pos(el.tw, (L[0] + R[0]) / 2, narrow ? yW - 7 : yW + fs + 6);
    // Stone width above the stone.
    const yS = top[1] - 16;
    el.s.setAttribute('d', `M${f(gL[0])} ${f(gL[1] - 4)}V${f(yS - 6)}M${f(gR[0])} ${f(gR[1] - 4)}V${f(yS - 6)}M${f(gL[0] - 6)} ${f(yS)}H${f(gR[0] + 6)}M${f(gL[0] - 4)} ${f(yS + 4)}l8 -8M${f(gR[0] - 4)} ${f(yS + 4)}l8 -8`);
    pos(el.ts, (gL[0] + gR[0]) / 2, yS - 10);
    // Head height, to the right of the stone.
    const xH = gR[0] + 22, cb = px(A.clawBase);
    el.h.setAttribute('d', `M${f(gR[0] + 6)} ${f(top[1])}H${f(xH + 6)}M${f(gR[0] + 6)} ${f(cb[1])}H${f(xH + 6)}M${f(xH)} ${f(top[1] - 6)}V${f(cb[1] + 6)}` +
      `M${f(xH - 4)} ${f(top[1] + 4)}l8 -8M${f(xH - 4)} ${f(cb[1] + 4)}l8 -8`);
    pos(el.th, xH + 8, (top[1] + cb[1]) / 2 + fs * 0.35);
    // Notes in the margins, each led to its point on the ring.
    const tb = px(A.table), cl = px(A.claw), sh = px(A.shoulder), bs = px(A.bandSide);
    const rx = W - m, lx = m;
    const yStone = Math.max(fs + 10, tb[1] - 42);
    lead(el.stone, tb[0], tb[1], rx - shelf, yStone + 6, rx); pos(el.tstone, rx, yStone);
    const yClaw = cl[1] + 34;
    lead(el.claw, cl[0], cl[1], lx + shelf * 0.93, yClaw + 6, lx); pos(el.tclaw, lx, yClaw);
    const yShoulder = sh[1] + 10;
    lead(el.shoulder, sh[0], sh[1], rx - shelf * 0.87, yShoulder + 6, rx); pos(el.tshoulder, rx, yShoulder);
    const yBand = bs[1] + 40;
    lead(el.band, bs[0], bs[1], lx + shelf, yBand + 6, lx); pos(el.tband, lx, yBand);
    // Detail A: a loose circle round the claws.
    const dy = (top[1] + cb[1]) / 2, r = Math.abs(gR[0] - gL[0]) * 0.75;
    el.detail.setAttribute('cx', f(cx)); el.detail.setAttribute('cy', f(dy));
    el.detail.setAttribute('rx', f(r)); el.detail.setAttribute('ry', f(Math.abs(cb[1] - top[1]) * 0.78));
    pos(el.tdetail, cx - r - 8, dy - r * 0.55); el.tdetail.setAttribute('text-anchor', 'end');
    // Title block, top left.
    pos(el.t1, m, m + fs); pos(el.t2, m, m + fs * 2 + 2);
  }

  /* ---------- loop: runs only while visible and something is moving ---------- */
  let raf = 0, visible = false, last = performance.now();
  const lerp = (a, b, t) => a + (b - a) * t;
  function frame(t) {
    raf = 0;
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    const k = reduce ? 1 : 1 - Math.pow(0.0009, dt);     // ~ 350 ms settle
    const kc = reduce ? 1 : 1 - Math.pow(0.02, dt);      // clip sweep: a touch slower, so it reads as a scan
    // While the pencil is still being laid down it reads strong; once the CAD wire is over it, it settles back.
    const T = stage === 0 && now.draw < 0.8 ? { ...TARGETS[0], sketch: 0.42 } : TARGETS[stage];
    let moving = false;
    for (const p of ['sketch', 'cad', 'grid', 'env', 'key', 'cam', 'notes']) {
      const v = lerp(now[p], T[p], k);
      if (Math.abs(v - T[p]) > 0.001) moving = true;
      now[p] = Math.abs(v - T[p]) > 0.0005 ? v : T[p];
    }
    const prevClip = now.clip;
    now.clip = lerp(now.clip, T.clip, kc);
    if (Math.abs(now.clip - T.clip) > 0.002) moving = true; else now.clip = T.clip;
    now.draw = Math.min(drawTarget, now.draw + (reduce ? 1 : dt * 0.55));
    if (now.draw < 1) moving = true;

    sketchMat.opacity = now.sketch;
    cadMat.opacity = now.cad;
    grid.material.opacity = now.grid;
    scene.environmentIntensity = now.env;
    key.intensity = now.key;
    camera.position.z = now.cam;
    solidClip.constant = now.clip;          // keep y <= clip
    wireClip.constant = -now.clip;          // keep y >= clip
    const sweeping = Math.abs(now.clip - prevClip) > 0.0004 && now.clip > -1.45 && now.clip < 1.4;
    scan.position.y = now.clip;
    scan.material.opacity = stage === 2 ? 0 : lerp(scan.material.opacity, sweeping ? 0.9 : 0, sweeping ? 0.25 : 0.5);
    if (scan.material.opacity > 0.01) moving = true;

    // Drawn lines draw themselves in.
    const drawn = Math.max(0, Math.min(1, now.draw));
    // Pencil first, then the CAD wire traced over it.
    const pencil = Math.min(1, drawn * 1.8), wire = Math.max(0, Math.min(1, (drawn - 0.35) / 0.65));
    const setDraw = (l, fr) => { const n = l.geometry.attributes.position.count; l.geometry.setDrawRange(0, Math.floor(n * fr / 2) * 2); };
    sketchLines.forEach((l) => setDraw(l, pencil));
    cadLines.forEach((l) => setDraw(l, stage === 0 ? wire : 1));

    // Turning: inertia when released, a slow turntable when left alone.
    if (!dragging) {
      vYaw *= 0.94; vPitch *= 0.9;
      yaw += vYaw;
      pitch = lerp(pitch, 0.12, 0.03);
      if (stage === 0) {
        // Sketch: hold a front elevation, with a slow sway, so the notes read as a drawing.
        const front = Math.round(yaw / Math.PI) * Math.PI;
        yaw = lerp(yaw, front + (reduce ? 0 : 0.26 * Math.sin(t / 2400)), 0.05);
      } else if (!reduce) yaw += dt * (stage === 2 ? 0.35 : 0.16);
    }
    pivot.rotation.set(pitch, yaw, 0);

    const sk = now.notes;
    notes.style.opacity = sk.toFixed(3);
    if (sk > 0.01) { pivot.updateMatrixWorld(true); camera.updateMatrixWorld(); layoutNotes(); }
    renderer.render(scene, camera);
    if (visible && (moving || dragging || !reduce)) raf = requestAnimationFrame(frame);
  }
  function wake() { if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  function resize() {
    const w = stageEl.clientWidth, h = stageEl.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    W = w; H = h; notes.setAttribute('viewBox', `0 0 ${w} ${h}`);
    CAM = w < 460 ? 9.8 : 8.6;   // narrow frames need a little more margin for the notes
    TARGETS.forEach((t) => { t.cam = CAM; });
    now.cam = CAM; camera.position.z = CAM;
    camera.aspect = w / h;
    camera.fov = w / h < 1 ? 36 : 30;
    camera.updateProjectionMatrix();
    if (!raf) renderer.render(scene, camera);
  }
  new ResizeObserver(resize).observe(stageEl);
  new IntersectionObserver((es) => {
    visible = es[0].isIntersecting;
    if (visible) wake(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }, { rootMargin: '200px 0px' }).observe(stageEl);

  // Follow the page's scroll story: whichever caption is active is the stage.
  const sync = () => setStage(captions.findIndex((c) => c.classList.contains('is-active')));
  captions.forEach((c) => new MutationObserver(sync).observe(c, { attributes: true, attributeFilter: ['class'] }));

  stageEl.append(canvas, notes, hint);
  resize();
  sync();
  notes.classList.toggle('is-on', stage === 0);
  stageEl.classList.add('is-3d');
  wake();
}
