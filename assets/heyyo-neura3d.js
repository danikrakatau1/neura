(() => {
  'use strict';
  const canvas = document.getElementById('neura-cat');
  if (!canvas || typeof THREE === 'undefined') return;

  let renderer, scene, camera, cat, ring1, ring2, dust, eyes = [], pupils = [];
  const pointer = { x: 0, y: 0 };

  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    canvas.parentElement.classList.add('no-webgl');
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  camera.position.set(0, 0.05, 7.8);

  const mint = 0x9bf6c8, violet = 0xb794ff, gold = 0xffd166;

  scene.add(new THREE.AmbientLight(0xaabbdd, 1.0));
  const l1 = new THREE.PointLight(mint, 1.7, 30); l1.position.set(3, 3, 5); scene.add(l1);
  const l2 = new THREE.PointLight(violet, 1.0, 30); l2.position.set(-4, -1, 3); scene.add(l2);
  const l3 = new THREE.DirectionalLight(0xffffff, 0.6); l3.position.set(0, 4, 6); scene.add(l3);
  const rim = new THREE.PointLight(0x6fd0ff, 1.4, 20); rim.position.set(0, 1, -4); scene.add(rim);

  const matBody = new THREE.MeshStandardMaterial({ color: 0x233758, metalness: 0.22, roughness: 0.55, emissive: 0x0c1a2c, emissiveIntensity: 0.55 });
  const matMuzzle = new THREE.MeshStandardMaterial({ color: 0x2a4269, metalness: 0.12, roughness: 0.7 });
  const matInner = new THREE.MeshBasicMaterial({ color: mint, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
  const matEye = new THREE.MeshBasicMaterial({ color: 0xc9ffe8 });
  const matPupil = new THREE.MeshBasicMaterial({ color: 0x071310 });
  const matNose = new THREE.MeshBasicMaterial({ color: 0xff9aae });
  const matGlint = new THREE.MeshBasicMaterial({ color: 0xffffff });

  cat = new THREE.Group();
  scene.add(cat);

  // kepala: bola yang dideformasi jadi bentuk kucing (pipi lebar, dagu runcing)
  const headGeo = new THREE.SphereGeometry(1.38, 64, 64);
  const pos = headGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const cheek = 1 + 0.11 * Math.exp(-Math.pow((y + 0.25) / 0.5, 2));
    const chin = y < -0.75 ? 1 - 0.16 * (-y - 0.75) / 0.63 : 1;
    pos.setX(i, x * cheek * chin);
    pos.setY(i, y * 0.94);
    pos.setZ(i, z * 0.8);
  }
  headGeo.computeVertexNormals();
  cat.add(new THREE.Mesh(headGeo, matBody));

  // telinga segitiga, pangkalnya menempel di kepala
  function earGeometry() {
    const sh = new THREE.Shape();
    sh.moveTo(-0.44, -0.46);
    sh.lineTo(0.44, -0.46);
    sh.lineTo(0, 0.68);
    sh.closePath();
    return new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
  }
  const earGeo = earGeometry();
  [-1, 1].forEach(s => {
    const ear = new THREE.Mesh(earGeo, matBody);
    ear.position.set(s * 0.78, 1.02, -0.02);
    ear.rotation.z = -s * 0.18;
    cat.add(ear);
    const inner = new THREE.Mesh(earGeo, matInner);
    inner.scale.set(0.52, 0.52, 0.45);
    inner.position.set(s * 0.78, 1.1, 0.2);
    inner.rotation.z = -s * 0.18;
    cat.add(inner);
  });

  // mata almond + slit pupil + kilau
  [-1, 1].forEach(s => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.17, 28, 28), matEye);
    eye.position.set(s * 0.47, 0.12, 1.1);
    eye.scale.set(1, 1.1, 0.45);
    cat.add(eye);
    eyes.push(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 20), matPupil);
    pupil.position.set(s * 0.47, 0.12, 1.18);
    pupil.scale.set(0.3, 1.55, 0.3);
    cat.add(pupil);
    pupils.push(pupil);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 12), matGlint);
    glint.position.set(s * 0.43, 0.2, 1.22);
    cat.add(glint);
  });

  // moncong tunggal yang rata (bukan dua bola terpisah), hidung, mulut
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 32), matMuzzle);
  muzzle.position.set(0, -0.44, 0.98);
  muzzle.scale.set(1.45, 0.72, 0.55);
  cat.add(muzzle);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.15, 3), matNose);
  nose.rotation.x = Math.PI;
  nose.position.set(0, -0.38, 1.17);
  cat.add(nose);

  const mouthMat = new THREE.LineBasicMaterial({ color: 0xb9c6e6, transparent: true, opacity: 0.6 });
  [-1, 1].forEach(s => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.5, 1.17),
      new THREE.Vector3(s * 0.13, -0.58, 1.15),
      new THREE.Vector3(s * 0.26, -0.55, 1.11)
    ]);
    cat.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(14)), mouthMat));
  });

  // kumis melengkung & halus
  const whiskerMat = new THREE.LineBasicMaterial({ color: mint, transparent: true, opacity: 0.42 });
  [-1, 1].forEach(s => {
    for (let i = -1; i <= 1; i++) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(s * 0.32, -0.43 + i * 0.07, 1.04),
        new THREE.Vector3(s * 0.85, -0.4 + i * 0.14, 0.95),
        new THREE.Vector3(s * 1.42, -0.38 + i * 0.26, 0.72)
      ]);
      cat.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(18)), whiskerMat));
    }
  });

  // badan kecil di belakang + dua kaki depan
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.78, 48, 48), matBody);
  body.position.set(0, -1.34, -0.35);
  body.scale.set(1.06, 0.82, 0.85);
  cat.add(body);

  [-1, 1].forEach(s => {
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.22, 28, 28), matBody);
    paw.position.set(s * 0.38, -1.68, 0.28);
    paw.scale.set(1.15, 0.72, 1.05);
    cat.add(paw);
  });

  // ekor melengkung di samping
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.62, -1.3, -0.5),
    new THREE.Vector3(1.2, -1.05, -0.65),
    new THREE.Vector3(1.62, -0.6, -0.78),
    new THREE.Vector3(1.6, -0.12, -0.9)
  ]);
  cat.add(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 44, 0.085, 10, false), matBody));
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 16), new THREE.MeshBasicMaterial({ color: mint }));
  tailTip.position.copy(tailCurve.getPoint(1));
  cat.add(tailTip);

  // orbit di belakang kepala supaya nggak memotong wajah
  ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.007, 8, 160), new THREE.MeshBasicMaterial({ color: violet, transparent: true, opacity: 0.16 }));
  ring1.rotation.x = 1.15;
  ring1.position.z = -1.7;
  scene.add(ring1);
  ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.005, 8, 160), new THREE.MeshBasicMaterial({ color: mint, transparent: true, opacity: 0.1 }));
  ring2.rotation.x = -0.5;
  ring2.rotation.y = 0.7;
  ring2.position.z = -1.9;
  scene.add(ring2);

  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), i % 3 === 0 ? new THREE.MeshBasicMaterial({ color: gold }) : new THREE.MeshBasicMaterial({ color: mint }));
    node.position.set(Math.cos(a) * 2.5, Math.sin(a) * 2.5 * 0.5, 0);
    ring1.add(node);
  }

  const pts = [];
  for (let i = 0; i < 260; i++) {
    const r = 3.4 + Math.random() * 3.4;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pts.push(r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th) * 0.7, r * Math.cos(ph) - 1);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: violet, size: 0.028, transparent: true, opacity: 0.6 }));
  scene.add(dust);

  function resize() {
    const box = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(1, box.width), h = Math.max(1, box.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas.parentElement);
  addEventListener('resize', resize);
  resize();

  addEventListener('pointermove', e => {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  function tick(t) {
    const s = t * 0.001;
    cat.rotation.y = Math.sin(s * 0.4) * 0.2 + pointer.x * 0.16;
    cat.rotation.x = -0.02 + Math.sin(s * 0.55) * 0.035 + pointer.y * 0.07;
    cat.position.y = Math.sin(s * 1.1) * 0.05;
    ring1.rotation.z = s * 0.1;
    ring2.rotation.z = -s * 0.07;
    dust.rotation.y = s * 0.02;

    const phase = s % 4.2;
    let blink = 1;
    if (phase > 4.0) blink = Math.max(0.08, 1 - Math.abs(phase - 4.1) / 0.1);
    eyes.forEach(e => { e.scale.y = 1.1 * blink; });
    pupils.forEach(p => { p.scale.y = 1.55 * blink; });

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
