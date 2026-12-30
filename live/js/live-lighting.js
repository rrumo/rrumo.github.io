/* One shared light rig, below the content of the active (opaque) slide. */
((W) => {
  'use strict';
  const stage = document.getElementById('stage');
  let canvas = document.getElementById('stageCanvas');
  const grain = document.getElementById('stageGrain');
  const reduced = W.RecapKinetic.RM;
  const tau = 2 * Math.PI;
  // Stage pixels: centre, radius, peak opacity. All motion is evaluated in 1920x1080 space.
  const discs = [
    [117, 244, 44, .046], [312, 548, 70, .04], [88, 844, 22, .075],
    [406, 924, 32, .06], [552, 102, 20, .08], [1408, 926, 58, .042],
    [1720, 202, 64, .042], [1553, 482, 30, .065], [1848, 686, 42, .05], [1771, 817, 20, .07],
  ];
  const points = new Float32Array(discs.flat());
  let render, raf = 0, last = 0, slow = 0, frozen = false, grainTick = -1;
  let mood = 'normal', from = 0, to = 0, changed = 0;

  function webgl() {
    const gl = canvas.getContext('webgl', { antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('WebGL unavailable');
    const program = gl.createProgram();
    function shader(type, text) {
      const s = gl.createShader(type);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
      gl.deleteShader(s);
    }
    shader(gl.VERTEX_SHADER, `
      attribute vec2 position;
      varying vec2 point;
      void main() {
        gl_Position = vec4(position, 0., 1.);
        point = (position * vec2(1., -1.) + 1.) * vec2(960., 540.);
      }`);
    shader(gl.FRAGMENT_SHADER, `
      precision highp float;
      varying vec2 point;
      uniform vec3 rig;
      uniform vec2 stageBeam;
      uniform vec4 disc[10];
      void main() {
        float y = point.y;
        float dx = (abs(point.x - stageBeam.x) - stageBeam.y - rig.x * y) / (57. + .24 * y);
        float light = rig.y * exp(-2.7 * dx * dx) * (1. - smoothstep(0., 1150., y));
        for (int i = 0; i < 10; ++i) {
          vec2 d = (point - disc[i].xy) / disc[i].z;
          light += disc[i].w * (1. - smoothstep(0., 1., dot(d, d)));
        }
        // Premultiplied champagne over a neutral ambient dimmer.
        gl_FragColor = vec4(vec3(243.,213.,152.) / 255. * light, rig.z + light * (1. - rig.z));
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const attr = gl.getAttribLocation(program, 'position');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
    const rig = gl.getUniformLocation(program, 'rig');
    const stageBeam = gl.getUniformLocation(program, 'stageBeam');
    const lights = gl.getUniformLocation(program, 'disc[0]');
    canvas.addEventListener('webglcontextlost', fallback, { once: true });
    canvas.dataset.renderer = 'webgl';
    return (slope, peak, dim) => {
      const dock = document.body.classList.contains('studio-dock');
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform3f(rig, slope, peak, dim);
      gl.uniform2f(stageBeam, dock ? 626.0 : 960.0, dock ? 225.0 : 307.2);
      gl.uniform4fv(lights, points);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  function sprite(width, height, alpha) {
    const tile = document.createElement('canvas');
    tile.width = width;
    tile.height = height;
    const pen = tile.getContext('2d');
    const image = pen.createImageData(width, height);
    for (let i = 0; i < width * height; i++) {
      const p = i * 4;
      image.data[p] = 243;
      image.data[p + 1] = 213;
      image.data[p + 2] = 152;
      image.data[p + 3] = 255 * alpha(i % width, Math.floor(i / width));
    }
    pen.putImageData(image, 0, 0);
    return tile;
  }

  function fallback() {
    // A canvas bound to WebGL cannot acquire a 2D context, even after context loss.
    const fresh = canvas.cloneNode(false);
    canvas.replaceWith(fresh);
    canvas = fresh;
    const ctx = canvas.getContext('2d');
    canvas.dataset.renderer = 'canvas2d';
    const smooth = (x) => x >= 1 ? 0 : 1 - x * x * (3 - 2 * x);
    const bokeh = sprite(96, 96, (x, y) => smooth(((x - 48) ** 2 + (y - 48) ** 2) / 2304));
    const beam = sprite(480, 540, (x, y) => smooth(y / 575) * Math.exp(-2.7 * ((x - 240) / (28.5 + .24 * y)) ** 2));
    render = (slope, peak, dim) => {
      const scale = canvas.width / 1920;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, 1920, 1080);
      ctx.globalAlpha = dim;
      ctx.fillRect(0, 0, 1920, 1080);
      const dock = document.body.classList.contains('studio-dock');
      const cx = dock ? 626.0 : 960.0;
      const spread = dock ? 225.0 : 307.2;
      for (const sign of [-1, 1]) {
        ctx.save();
        ctx.globalAlpha = peak;
        ctx.transform(1, 0, slope * sign, 1, cx + sign * spread, 0);
        ctx.drawImage(beam, -480, 0, 960, 1080);
        ctx.restore();
      }
      for (let i = 0; i < points.length; i += 4) {
        const r = points[i + 2];
        ctx.globalAlpha = points[i + 3];
        ctx.drawImage(bokeh, points[i] - r, points[i + 1] - r, 2 * r, 2 * r);
      }
    };
    if (frozen && !paused()) draw(performance.now());
  }

  function convergence(now) {
    const p = Math.min(1, Math.max(0, (now - changed) / (to ? 6000 : 1200)));
    return from + (to - from) * p * p * (3 - 2 * p);
  }
  function draw(now) {
    const blend = frozen ? to : convergence(now);
    const breath = Math.sin(tau * now / 18000);
    const slope = Math.tan((14 + 1.5 * breath) * (1 - blend) * Math.PI / 180);
    discs.forEach(([x, y, , intensity], i) => {
      const t = tau * now / 30000 + i * 2.4;
      points[i * 4] = x + 1.9 * Math.sin(t);
      points[i * 4 + 1] = y + 1.9 * Math.cos(t);
      points[i * 4 + 3] = intensity * (1 - .3 * blend);
    });
    render(slope, .06 * (.9 + .1 * breath), .3 * blend);
    const tick = Math.floor(now / 125);
    if (tick !== grainTick) {
      grainTick = tick;
      grain.style.backgroundPosition = `${(tick * 37) % 128}px ${(tick * 59) % 128}px`;
    }
  }
  function frame(now) {
    raf = 0;
    if (last) slow = now - last > 28 ? slow + 1 : Math.max(0, slow - 1);
    if (slow >= 40) {
      slow = 0;
      if (canvas.width === 960) {
        canvas.width = 640;
        canvas.height = 360;
      } else frozen = true;
    }
    last = now;
    draw(now);
    if (!frozen) raf = requestAnimationFrame(frame);
  }
  function paused() {
    return reduced || document.hidden || stage.classList.contains('is-cutting') ||
      ['gold', 'cream'].includes(stage.dataset.surface) ||
      [...document.querySelectorAll('video')].some((v) => !v.paused && !v.ended);
  }
  function sync() {
    if (paused()) {
      cancelAnimationFrame(raf);
      raf = last = 0;
    } else if (frozen) draw(performance.now());
    else if (!raf) raf = requestAnimationFrame(frame);
  }
  function setStageMood(next, slide = canvas.parentElement) {
    if (slide !== canvas.parentElement) slide.append(canvas, grain);
    stage.dataset.surface = slide.dataset.surface || 'obsidian';
    if (next !== mood) {
      const now = performance.now();
      from = convergence(now);
      changed = now;
      to = next === 'tension' ? 1 : 0;
      mood = next;
    }
    sync();
  }
  if (!reduced) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 128;
    const pen = tile.getContext('2d');
    const noise = pen.createImageData(128, 128);
    for (let i = 0; i < noise.data.length; i += 4) {
      noise.data.fill(Math.random() * 255, i, i + 3);
      noise.data[i + 3] = 255;
    }
    pen.putImageData(noise, 0, 0);
    grain.style.backgroundImage = `url(${tile.toDataURL()})`;
    try { render = webgl(); } catch (_) { fallback(); }
    new MutationObserver(sync).observe(stage, { attributes: true, attributeFilter: ['class', 'data-surface'] });
    document.addEventListener('visibilitychange', sync);
    for (const type of ['play', 'pause', 'ended', 'emptied']) document.addEventListener(type, sync, true);
  }
  W.LiveLighting = { setStageMood };
})(window);
