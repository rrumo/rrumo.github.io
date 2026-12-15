// 2026 게임발굴단 GOTY — 공용 Three.js 3D Gold G Trophy 렌더러
// 홈페이지 히어로(dust: true)와 투표 GOTY 단계(dust: false)가 단일 모듈을 공유.
(function (W, D) {
  "use strict";

  const THREE_CDN = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
  const G_SHAPE = {
    outer: [
      [0.4712, 1.9458], [0.2475, 2.0], [0.0305, 2.0], [-0.0915, 1.9797], [-0.2136, 1.939],
      [-0.322, 1.878], [-0.4576, 1.7559], [-0.5051, 1.6746], [-0.5458, 1.5322], [-0.5797, 1.3356],
      [-0.6746, 0.5424], [-0.6746, 0.3593], [-0.6475, 0.2644], [-0.6068, 0.1898], [-0.5254, 0.1085],
      [-0.4237, 0.0475], [-0.2881, 0.0068], [-0.1119, 0.0068], [0.0441, 0.061], [0.139, 0.1356],
      [0.1864, 0.1356], [0.2068, 0.0678], [0.2407, 0.0475], [0.5322, 0.0475], [0.5661, 0.0678],
      [0.6407, 0.7119], [0.6678, 0.7186], [0.6678, 0.8814], [0.6, 0.8814], [0.5593, 0.8271],
      [0.5186, 0.8271], [0.4847, 0.8475], [0.478, 0.8949], [0.5458, 0.9627], [0.5322, 1.0034],
      [0.4712, 1.0102], [0.4305, 1.0373], [0.1051, 1.0034], [0.0983, 1.0508], [0.0644, 1.0712],
      [0.0305, 1.0508], [0.0102, 0.8068], [0.0441, 0.7864], [0.1051, 0.7797], [0.1051, 0.6915],
      [0.0712, 0.4542], [0.0508, 0.3864], [-0.0034, 0.3322], [-0.078, 0.3254], [-0.1254, 0.3797],
      [-0.1254, 0.5085], [0.0102, 1.5729], [0.0373, 1.6475], [0.0712, 1.6746], [0.1322, 1.6814],
      [0.1864, 1.6407], [0.1864, 1.5051], [0.1593, 1.2814], [0.1729, 1.2678], [0.4305, 1.261],
      [0.4712, 1.2949], [0.5119, 1.2949], [0.5661, 1.261], [0.6678, 1.261], [0.6678, 1.8237],
      [0.6475, 1.8237], [0.5864, 1.878]
    ],
    w: 1.3492
  };

  let threePromise = null;

  function ensureThree() {
    if (W.THREE) return Promise.resolve(W.THREE);
    if (threePromise) return threePromise;
    threePromise = new Promise((resolve, reject) => {
      const s = D.createElement("script");
      s.src = THREE_CDN;
      s.async = true;
      s.onload = () => (W.THREE ? resolve(W.THREE) : reject(new Error("THREE unavailable")));
      s.onerror = () => {
        threePromise = null;
        reject(new Error("Three.js load failed"));
      };
      D.head.appendChild(s);
    });
    return threePromise;
  }

  function mount(stage, options) {
    const opts = Object.assign({ dust: false, zoom: 1.08, spin: 0.55 }, options || {});
    if (!stage || !W.THREE) {
      if (stage) stage.classList.add("nogl");
      return null;
    }

    const THREE = W.THREE;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      stage.classList.add("nogl");
      return null;
    }

    renderer.setPixelRatio(Math.min(W.devicePixelRatio || 1, 1.5));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    stage.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

    const env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.BoxGeometry(30, 30, 30), new THREE.MeshBasicMaterial({ color: 0x080809, side: THREE.BackSide })));
    [
      [0xffd9a0, 7, 9, 4, [-7, 5, 6]],
      [0xfff5e0, 3.2, 14, 1.4, [0, 10, 0]],
      [0xf4f4f8, 2.4, 3, 10, [9, 1, -4]],
      [0xffb464, 2.5, 8, 1.2, [5, -3, 7]],
      [0xffe6b8, 3, 2, 6, [-9, 0, -6]]
    ].forEach(([c, k, w, h, p]) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })
      );
      m.position.set(p[0], p[1], p[2]);
      m.lookAt(0, 0, 0);
      env.add(m);
    });
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(env, 0.03).texture;
    pmrem.dispose();

    const gold = new THREE.MeshPhysicalMaterial({ color: 0xe2a948, metalness: 1, roughness: 0.2, clearcoat: 0.5, clearcoatRoughness: 0.12 });
    const goldSoft = new THREE.MeshPhysicalMaterial({ color: 0xd9a93c, metalness: 1, roughness: 0.38 });
    const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x030202, metalness: 0, roughness: 0.5, clearcoat: 0.7, clearcoatRoughness: 0.1, envMapIntensity: 0.12 });
    const spark = new THREE.MeshPhysicalMaterial({ color: 0xfff0c8, metalness: 1, roughness: 0.1, emissive: 0x8a5a14, emissiveIntensity: 0.5 });

    const rounded = (w, h, r) => {
      const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
      s.moveTo(x + r, y);
      s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
      s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
      s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
      return s;
    };
    const block = (w, d, h, r, mat) => {
      const g = new THREE.ExtrudeGeometry(rounded(w, d, r), {
        depth: h, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 5
      });
      g.rotateX(-Math.PI / 2);
      return new THREE.Mesh(g, mat);
    };

    const trophy = new THREE.Group();
    trophy.add(block(2.0, 1.3, 0.52, 0.1, lacquer));
    const trim = block(2.06, 1.36, 0.045, 0.12, goldSoft); trim.position.y = 0.52; trophy.add(trim);
    const step = block(1.45, 0.92, 0.24, 0.08, lacquer); step.position.y = 0.6; trophy.add(step);
    const trim2 = block(1.5, 0.97, 0.035, 0.09, goldSoft); trim2.position.y = 0.84; trophy.add(trim2);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.28, 32), gold); neck.position.y = 1.02; trophy.add(neck);

    const plate = D.createElement("canvas"); plate.width = 768; plate.height = 150;
    const tex = new THREE.CanvasTexture(plate); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.29), new THREE.MeshPhysicalMaterial({ map: tex, metalness: 0.9, roughness: 0.3 }));
    plaque.position.set(0, 0.26, 0.675); trophy.add(plaque);
    const letter = () => {
      const c = plate.getContext("2d"), gr = c.createLinearGradient(0, 0, 0, 150);
      gr.addColorStop(0, "#f6dc93"); gr.addColorStop(0.5, "#c99a3e"); gr.addColorStop(1, "#8a6420");
      c.fillStyle = gr; c.fillRect(0, 0, 768, 150); c.fillStyle = "#120e06"; c.textAlign = "center"; c.textBaseline = "middle";
      c.font = '700 63px "Plus Jakarta Sans", -apple-system, sans-serif'; c.fillText("GOTY 2026", 384, 65);
      c.font = '700 22px "Plus Jakarta Sans", -apple-system, sans-serif'; c.fillText("G A M E   B A L G U L D A N", 384, 120);
      tex.needsUpdate = true;
    };
    letter();
    (D.fonts && D.fonts.ready || Promise.resolve()).then(letter);

    const gShape = new THREE.Shape(G_SHAPE.outer.map(([x, y]) => new THREE.Vector2(x, y)));
    const gGeo = new THREE.ExtrudeGeometry(gShape, {
      depth: 0.36, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 4, curveSegments: 3
    });
    gGeo.translate(0, 0, -0.18);
    const gMesh = new THREE.Mesh(gGeo, gold); gMesh.position.y = 1.14; trophy.add(gMesh);

    const star = new THREE.Shape();
    for (let n = 0; n < 8; n++) {
      const a = (n * Math.PI) / 4, r = n % 2 ? 0.055 : 0.26;
      star[n ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r);
    }
    const sparkMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(star, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2 }),
      spark
    );
    sparkMesh.position.set(G_SHAPE.w * 0.42, 1.14 + 1.15, 0.3); trophy.add(sparkMesh);

    const glowTex = (inner, outer) => {
      const c = D.createElement("canvas"); c.width = c.height = 64;
      const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
    };

    const flare = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex("rgba(255,236,190,.9)", "rgba(255,200,120,0)"),
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    flare.scale.set(1.2, 1.2, 1); flare.position.copy(sparkMesh.position); trophy.add(flare);
    scene.add(trophy);

    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 4.2),
      new THREE.MeshBasicMaterial({ map: glowTex("rgba(217,169,60,.48)", "rgba(217,169,60,0)"), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    pool.rotation.x = -Math.PI / 2; pool.position.y = -0.01; scene.add(pool);

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 2.4),
      new THREE.MeshBasicMaterial({ map: glowTex("rgba(0,0,0,.85)", "rgba(0,0,0,0)"), transparent: true, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2; scene.add(shadow);

    let dustGeo = null, dustCount = 0, dustSpd = null;
    if (opts.dust) {
      dustCount = W.innerWidth < 700 ? 64 : 110;
      const pos = new Float32Array(dustCount * 3);
      dustSpd = new Float32Array(dustCount);
      for (let n = 0; n < dustCount; n++) {
        const r = 1 + Math.random() * 3.2, a = Math.random() * 6.283;
        pos.set([Math.cos(a) * r, Math.random() * 5, Math.sin(a) * r - 1], n * 3);
        dustSpd[n] = 0.15 + Math.random() * 0.35;
      }
      dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      scene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({
        size: 0.05, map: glowTex("rgba(255,230,170,1)", "rgba(255,200,120,0)"),
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8
      })));
    }

    const key = new THREE.SpotLight(0xffe2b0, 30, 20, 0.5, 0.6);
    key.position.set(-1.5, 7, 4); key.target.position.set(0, 1.5, 0); scene.add(key, key.target);
    scene.add(new THREE.HemisphereLight(0x3a2a18, 0x000000, 0.6));

    function fit() {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const need = Math.max(3.9 / 2 / t, 2.6 / 2 / (t * camera.aspect));
      camera.position.set(0, 2.2, need * opts.zoom);
      camera.lookAt(0, 1.62, 0);
      camera.updateProjectionMatrix();
    }
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    fit();

    const SPIN = opts.spin;
    let angle = -0.22, vel = SPIN, dragging = false, lastX = 0, lastMoveT = 0;
    let alive = true, visible = true, looping = false, rafId = 0, last = performance.now(), revealed = false;

    const onDown = (e) => {
      dragging = true; lastX = e.clientX; lastMoveT = performance.now(); vel = 0;
      stage.classList.add("is-dragging");
      try { stage.setPointerCapture(e.pointerId); } catch {}
    };
    const onMove = (e) => {
      if (!dragging) return;
      const now = performance.now(), dx = e.clientX - lastX;
      const dt = Math.max(0.008, (now - lastMoveT) / 1000);
      const deltaAngle = dx * 0.011;
      angle += deltaAngle;
      vel = vel * 0.45 + (deltaAngle / dt) * 0.55;
      lastX = e.clientX; lastMoveT = now;
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove("is-dragging");
      vel = Math.max(-9, Math.min(9, vel));
    };

    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerup", onUp);
    stage.addEventListener("pointercancel", onUp);

    const start = () => {
      if (!alive || looping || !visible || D.hidden) return;
      looping = true;
      last = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const io = "IntersectionObserver" in W
      ? new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          if (visible) start();
        })
      : null;
    if (io) io.observe(stage);

    const onVis = () => { if (!D.hidden) start(); };
    D.addEventListener("visibilitychange", onVis);

    function tick(now) {
      if (!alive) { looping = false; return; }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!dragging) {
        vel += (SPIN - vel) * (1 - Math.exp(-3.2 * dt));
        angle += vel * dt;
      }
      trophy.rotation.y = angle;
      trophy.position.y = Math.sin(now / 1400) * 0.04;
      if (dustGeo) {
        const p = dustGeo.attributes.position;
        for (let n = 0; n < dustCount; n++) {
          p.array[n * 3 + 1] += dustSpd[n] * dt;
          if (p.array[n * 3 + 1] > 5) p.array[n * 3 + 1] = 0;
        }
        p.needsUpdate = true;
      }
      sparkMesh.rotation.z = now / 900;
      flare.material.opacity = 0.65 + Math.sin(now / 300) * 0.25;
      renderer.render(scene, camera);
      if (!revealed) {
        revealed = true;
        renderer.domElement.classList.add("is-ready");
      }
      if (visible && !D.hidden && alive) {
        rafId = requestAnimationFrame(tick);
      } else {
        looping = false;
      }
    }
    start();

    return () => {
      alive = false;
      looping = false;
      cancelAnimationFrame(rafId);
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
      D.removeEventListener("visibilitychange", onVis);
      ro.disconnect();
      if (io) io.disconnect();
      renderer.dispose();
    };
  }

  W.BalguldanTrophy = { ensureThree, mount };
})(window, document);
